"""Authenticated browser station directory and consent-based WebRTC signaling."""

from __future__ import annotations

import base64
import binascii
import json
import secrets
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers.event import async_call_later

from .errors import Problem
from .phone import PhoneInvites


@dataclass
class Station:
    id: str
    owner: str
    room: str
    name: str
    emit: Callable[[dict[str, Any]], None]
    # App stations are opt-in and bound to the subscribing connection.
    connection: object | None = None
    numbered_turns: bool = False
    radio_peer: str = ""
    accepts_text: bool = False
    relay_audio: bool = False
    duplex: bool = False


class Stations:
    def __init__(self, hass: HomeAssistant, entry_id: str = "default") -> None:
        self.hass = hass
        self.phones = PhoneInvites(self, entry_id)
        self.items: dict[str, Station] = {}
        self.sessions: dict[str, dict[str, Any]] = {}
        self.relay_counts = {"connected": 0, "frames": 0}

    def list(self) -> list[dict[str, str]]:
        return [
            {
                "id": s.id,
                "room": s.room,
                "name": s.name,
                "capability": "webrtc_audio",
                "consent": "required",
            }
            for s in self.items.values()
            if s.connection is None
        ]

    def refresh_contacts(self) -> None:
        active = [s for s in self.items.values() if s.connection is not None]
        # Keep the first open card as the invitation choice as more cards open.
        people = {station.owner: station for station in reversed(active)}
        online = set(people)
        for station in active:
            station.emit(
                {
                    "type": "contacts",
                    "invitable": self.phones.people(station.owner, people),
                    "contacts": [
                        {
                            "id": peer.id,
                            "name": peer.name,
                            **({"accepts_text": True} if peer.accepts_text else {}),
                            **({"waiting": True} if peer.radio_peer == station.id else {}),
                        }
                        for peer in active
                        if peer.owner != station.owner
                    ]
                    + self.phones.contacts(station.owner, online),
                }
            )

    def register(self, station: Station) -> None:
        if len(self.items) >= 64:
            raise Problem("queue_full")
        if station.id in self.items:
            raise Problem("station_in_use")
        if (
            station.connection is None
            and ar.async_get(self.hass).async_get_area(station.room) is None
        ):
            raise Problem("no_targets")
        self.items[station.id] = station
        if station.connection is not None:
            self.refresh_contacts()

    def owned(self, station_id: str, owner: str) -> Station:
        station = self.items.get(station_id)
        if station is None:
            raise Problem("station_unavailable")
        if station.owner != owner:
            raise Problem("forbidden")
        return station

    def tune(self, station_id: str, peer: str, owner: str) -> str:
        """Pair only reciprocal foreground selections. Never persist a station ID."""
        source = self.owned(station_id, owner)
        target = self.items.get(peer)
        if source.connection is None or (
            peer and (not target or target.connection is None or target.owner == owner)
        ):
            raise Problem("station_unavailable")
        if any(station_id in s["members"] or peer in s["members"] for s in self.sessions.values()):
            raise Problem("station_busy")
        source.radio_peer = peer
        if target and target.radio_peer == station_id:
            source.radio_peer = target.radio_peer = ""
            sid = self.invite(station_id, peer, owner, radio=True)
            self.refresh_contacts()
            return sid
        self.refresh_contacts()
        return ""

    def invite(self, station_id: str, peer: str, owner: str, *, radio: bool = False) -> str:
        caller = self.owned(station_id, owner)
        if peer not in self.items or peer == station_id:
            raise Problem("station_unavailable")
        target = self.items[peer]
        if (caller.connection is None) != (target.connection is None) or (
            caller.connection is not None and caller.owner == target.owner
        ):
            raise Problem("station_unavailable")
        if (
            caller.radio_peer
            or target.radio_peer
            or any(
                station_id in s["members"] or peer in s["members"] for s in self.sessions.values()
            )
        ):
            raise Problem("station_busy")
        session_id = secrets.token_urlsafe(24)
        duplex = not radio and caller.duplex and target.duplex
        self.sessions[session_id] = {
            "duplex": duplex,
            "members": (station_id, peer),
            "accepted": False,
            "cancel_timer": async_call_later(
                self.hass, 60, callback(lambda _: self.end(session_id, "timeout"))
            ),
        }
        self.items[peer].emit(
            {
                "type": "incoming",
                "id": session_id,
                "from": caller.name,
                "room": caller.room,
                **({"duplex": True} if duplex else {}),
                **({"radio_peer": caller.id} if radio else {}),
            }
        )
        caller.emit(
            {"type": "calling", "id": session_id, **({"radio_peer": peer} if radio else {})}
        )
        return session_id

    def action(
        self,
        station_id: str,
        owner: str,
        session_id: str,
        action: str,
        signal: dict[str, Any] | None = None,
        turn: int | None = None,
        pcm: str | None = None,
    ) -> int | None:
        self.owned(station_id, owner)
        session = self.sessions.get(session_id)
        if session is None:
            raise Problem("not_found")
        if station_id not in session["members"]:
            raise Problem("forbidden")
        caller, callee = session["members"]
        peer = callee if station_id == caller else caller
        if action == "hangup":
            self.end(session_id, "ended")
        elif action == "answer":
            if station_id != callee or session["accepted"]:
                raise Problem("forbidden")
            session["accepted"] = True
            # Bind the protocol to this pair, including recipients who joined via a push.
            session["numbered"] = all(self.items[m].numbered_turns for m in session["members"])
            session["cancel_timer"]()
            session["cancel_timer"] = async_call_later(
                self.hass, 900, callback(lambda _: self.end(session_id, "timeout"))
            )
            self.items[caller].emit(
                {
                    "type": "accepted",
                    "id": session_id,
                    **({"duplex": True} if session.get("duplex") else {}),
                    **({"radio": True} if session.get("phone_join") else {}),
                }
            )
        elif action in ("relay", "relay_ready", "audio"):
            if (
                not session["accepted"]
                or not session.get("numbered")
                or not all(
                    self.items[m].connection is not None and self.items[m].relay_audio
                    for m in session["members"]
                )
            ):
                raise Problem("consent_required")
            if action == "relay":
                if "relay" in session:
                    return None
                # Never change transport during or after a direct talk turn.
                if "turn" in session:
                    raise Problem("station_busy")
                session["relay"] = set()
                for member in session["members"]:
                    self.items[member].emit({"type": "relay", "id": session_id})
            elif action == "relay_ready":
                if "relay" not in session:
                    raise Problem("invalid_request")
                ready = session["relay"]
                if station_id not in ready:
                    ready.add(station_id)
                    if len(ready) == 2:
                        self.relay_counts["connected"] += 1
                        for member in session["members"]:
                            self.items[member].emit({"type": "relay_ready", "id": session_id})
            else:
                if len(session.get("relay", ())) != 2:
                    raise Problem("forbidden")
                if session.get("duplex"):
                    # Each direction is continuous for the answered session.
                    if turn is not None:
                        raise Problem("forbidden")
                elif (
                    not turn or session.get("speaker") != station_id or turn != session.get("turn")
                ):
                    raise Problem("forbidden")
                # 40 ms mono, signed 16-bit little-endian PCM at 16 kHz.
                if not pcm or len(pcm) != 1708:
                    raise Problem("invalid_request")
                try:
                    if len(base64.b64decode(pcm, validate=True)) != 1280:
                        raise Problem("invalid_request")
                except (ValueError, binascii.Error) as exc:
                    raise Problem("invalid_request") from exc
                now = self.hass.loop.time()
                deadlines = session.setdefault("relay_deadlines", {})
                due = max(now, deadlines.get(station_id, now))
                if due - now > 0.4:
                    raise Problem("station_busy")
                deadlines[station_id] = due + 0.04
                self.items[peer].emit({"type": "audio", "id": session_id, "turn": turn, "pcm": pcm})
                self.relay_counts["frames"] += 1
        elif action in ("speak", "release"):
            if session.get("duplex"):
                raise Problem("forbidden")
            if "relay" in session and len(session["relay"]) != 2:
                raise Problem("station_busy")
            if not session["accepted"] or self.items[station_id].connection is None:
                raise Problem("forbidden")
            if action == "speak":
                if session.get("speaker"):
                    raise Problem("station_busy")
                number = session.get("turn", 0) + 1
                session["turn"] = number
                session["speaker"] = station_id
                session["cancel_floor"] = async_call_later(
                    self.hass, 30, callback(lambda _: self._release(session_id, station_id, number))
                )
                extra = {"turn": number} if session["numbered"] else {}
                self.items[peer].emit({"type": "speaking", "id": session_id, **extra})
                return extra.get("turn")
            if session["numbered"] and turn is None:
                raise Problem("invalid_request")
            self._release(
                session_id, station_id, turn if session["numbered"] else session.get("turn")
            )
        elif action == "signal":
            if "relay" in session:
                return None
            if not session["accepted"]:
                raise Problem("consent_required")
            if not isinstance(signal, dict) or len(json.dumps(signal)) > 65536:
                raise Problem("invalid_request")
            if set(signal) not in ({"description"}, {"candidate"}):
                raise Problem("invalid_request")
            self.items[peer].emit({"type": "signal", "id": session_id, "signal": signal})
        else:
            raise Problem("invalid_request")

        return None

    def _release(self, session_id: str, station_id: str, turn: int | None) -> None:
        session = self.sessions.get(session_id)
        if session and session.get("speaker") == station_id and session["turn"] == turn:
            session.pop("cancel_floor")()
            session.pop("speaker")
            extra = {"turn": turn} if session["numbered"] else {}
            for member in session["members"]:
                self.items[member].emit({"type": "muted", "id": session_id, **extra})

    def end(self, session_id: str, reason: str) -> None:
        session = self.sessions.pop(session_id, None)
        if session:
            session["cancel_timer"]()
            if "cancel_floor" in session:
                session["cancel_floor"]()
            for member in session["members"]:
                if member in self.items:
                    self.items[member].emit({"type": "ended", "id": session_id, "reason": reason})

    def remove(self, station_id: str) -> None:
        for key, session in list(self.sessions.items()):
            if station_id in session["members"]:
                self.end(key, "disconnected")
        removed = self.items.pop(station_id, None)
        if removed and removed.connection is not None:
            for item in self.items.values():
                if item.radio_peer == station_id:
                    item.radio_peer = ""
            self.refresh_contacts()

    def close(self) -> None:
        for key in list(self.sessions):
            self.end(key, "disconnected")
        self.items.clear()
