"""Opt-in Companion invitations. Only preferences survive a restart."""

from __future__ import annotations

import asyncio
import re
import secrets
from collections import Counter
from collections.abc import Mapping
from typing import TYPE_CHECKING, Any

from homeassistant.core import callback
from homeassistant.helpers.event import async_call_later
from homeassistant.helpers.storage import Store
from homeassistant.util import slugify

from .errors import Problem
from .localization import text

if TYPE_CHECKING:
    from .stations import Station, Stations


def _screen(data: Mapping[str, Any]) -> bool:
    """Companion also registers shared TV devices, sometimes under a custom name."""
    for key in ("model", "os_name", "device_name", "app_name", "app_id"):
        value = re.sub(r"[^a-z0-9]+", " ", str(data.get(key, "")).lower()).strip()
        if re.search(
            r"\b(tv|television|androidtv|googletv|firetv|appletv|tvos|shieldtv|chromecast|"
            r"streaming (device|box|stick)|fire stick|smart display)\b",
            value,
        ) or (value.startswith("onn ") and "streaming" in value):
            return True
    return False


def _tablet(data: Mapping[str, Any]) -> bool:
    """Recognize common tablet models for labeling, without disabling them."""
    return bool(
        re.match(r"(?i)^(ipad|sm-[tx][0-9]|pixel tablet|galaxy tab)", data.get("model") or "")
    )


class PhoneInvites:
    def __init__(self, stations: Stations, entry_id: str) -> None:
        self.stations = stations
        self.hass = stations.hass
        self.store = Store[dict[str, Any]](self.hass, 1, f"roomcall.{entry_id}.phones")
        self.routes: dict[str, Any] = {}
        self.lock = asyncio.Lock()
        self.cooldown: dict[str, float] = {}
        self.text_until: dict[str, float] = {}

    async def load(self) -> None:
        self.routes = await self.store.async_load() or {}

    def devices(self, owner: str) -> dict[str, tuple[str, str]]:
        """Resolve on every send. Ambiguous notify names must fail closed."""
        entries = self.hass.config_entries.async_entries("mobile_app")
        names = {e.entry_id: slugify(e.data.get("device_name") or "") for e in entries}
        counts = Counter(names.values())
        # Count all name collisions, even excluded screens. A shared slug can
        # route to a different registration, so it still requires exact push.
        result = {
            e.entry_id: (
                e.data["device_name"] + (" · Tablet" if _tablet(e.data) else ""),
                "mobile_app_" + names[e.entry_id],
            )
            for e in entries
            if e.data.get("user_id") == owner
            and not e.disabled_by
            and not _screen(e.data)
            and names[e.entry_id]
            and counts[names[e.entry_id]] == 1
            and self.hass.services.has_service("notify", "mobile_app_" + names[e.entry_id])
        }

        # A shared notify slug is not a safe destination. Use only the
        # authenticated user's exact loaded, push-capable entry instead.
        for entry in entries:
            if (
                entry.data.get("user_id") != owner
                or entry.disabled_by
                or _screen(entry.data)
                or counts[names[entry.entry_id]] < 2
                or not names[entry.entry_id]
            ):
                continue
            if self._exact_push(entry.entry_id, owner):
                model = entry.data.get("model") or entry.title
                label = f"{entry.data['device_name']} · {model}"
                if _tablet(entry.data):
                    label += " · Tablet"
                result[entry.entry_id] = (label, "")
        return result

    def _exact_push(self, device: str, owner: str) -> tuple[Any, str] | None:
        # Use the loaded provider registry, never a guessed slug. Keep
        # routing identifiers in memory and out of saved preferences.
        app = self.hass.data.get("mobile_app", {})
        service = app.get("notify")
        if service is None:
            return None
        for target, entry in app.get("config_entries", {}).items():
            if (
                entry.entry_id == device
                and entry.data.get("user_id") == owner
                and not entry.disabled_by
                and not _screen(entry.data)
                and target
            ):
                capabilities = entry.data.get("app_data", {}).keys()
                if not (
                    {"push_token", "push_url"} <= capabilities
                    or "push_websocket_channel" in capabilities
                ):
                    continue
                return service, target
        return None

    async def _notify(self, owner: str, device: str, service: str, payload: dict[str, Any]) -> None:
        current = self.devices(owner).get(device)
        if current is None or current[1] != service:
            raise Problem("station_unavailable")
        if service:
            await self.hass.services.async_call("notify", service, payload, blocking=True)
            return
        resolved = self._exact_push(device, owner)
        if not resolved:
            raise Problem("station_unavailable")
        provider, destination = resolved
        # Never pass an empty target list (which would broadcast).
        await provider.async_send_message(**payload, target=[destination])

    def settings(self, owner: str) -> dict[str, Any]:
        route = self.routes.get(owner, {})
        return {
            "revision": route.get("id", ""),
            "devices": [
                {"id": key, "name": value[0]} for key, value in self.devices(owner).items()
            ],
            "device": route.get("device", ""),
            "allowed": list(route.get("allowed", {}).values()),
        }

    def people(self, owner: str, online: dict[str, Station]) -> list[dict[str, str]]:
        """One choice per active account. Never expose HA user IDs or merge names."""
        saved = self.routes.get(owner, {}).get("allowed", {})
        return [
            {"id": saved.get(uid, {}).get("id", peer.id), "name": peer.name}
            for uid, peer in online.items()
            if uid != owner
        ]

    async def save(self, owner: str, name: str, msg: dict[str, Any]) -> None:
        async with self.lock:
            updated = self.routes.copy()
            previous = updated.pop(owner, {})
            if "revision" in msg and msg["revision"] != previous.get("id", ""):
                raise Problem("configuration_conflict")
            device = msg.get("device")
            if device:
                path = msg.get("path", "")
                if device not in self.devices(owner) or not re.fullmatch(
                    r"/[a-zA-Z0-9_-]+(?:/[a-zA-Z0-9_-]+)?/?", path
                ):
                    raise Problem("invalid_request")
                selected = set(msg.get("allowed", []))
                allowed = {
                    uid: item
                    for uid, item in previous.get("allowed", {}).items()
                    if item["id"] in selected
                }
                # A second open card is the same person. Two accounts with
                # identical names require distinct names before a new grant.
                people = {
                    s.owner: s.name
                    for s in self.stations.items.values()
                    if s.connection is not None and s.owner != owner
                }
                people = {
                    **{uid: item["name"] for uid, item in previous.get("allowed", {}).items()},
                    **people,
                }
                for peer in selected - {item["id"] for item in allowed.values()}:
                    contact = self.stations.items.get(peer)
                    if not contact or contact.connection is None or contact.owner == owner:
                        raise Problem("station_unavailable")
                    if any(
                        uid != contact.owner
                        and label.strip().casefold() == contact.name.strip().casefold()
                        for uid, label in people.items()
                    ):
                        raise Problem("configuration_conflict")
                    allowed[contact.owner] = {"id": secrets.token_urlsafe(18), "name": contact.name}
                updated[owner] = {
                    "name": name,
                    "device": device,
                    "path": path,
                    "allowed": allowed,
                    "id": secrets.token_urlsafe(24),
                }
            await self.store.async_save(updated)
            self.routes = updated
            for sid, session in list(self.stations.sessions.items()):
                if session.get("recipient") == owner and not session["accepted"]:
                    self.stations.end(sid, "ended")
            self.stations.refresh_contacts()

    def route_counts(self) -> dict[str, int]:
        """Anonymous health counts for admin diagnostics. No names or routing identifiers."""
        entries = {e.entry_id: e for e in self.hass.config_entries.async_entries("mobile_app")}
        counts = {"available": 0, "tablets": 0, "screens_blocked": 0, "unavailable": 0}
        for owner, route in self.routes.items():
            device = route["device"]
            entry = entries.get(device)
            if entry and _screen(entry.data):
                counts["screens_blocked"] += 1
            elif not entry or device not in self.devices(owner):
                counts["unavailable"] += 1
            elif _tablet(entry.data):
                counts["tablets"] += 1
            else:
                counts["available"] += 1
        return counts

    def contacts(self, owner: str, online: set[str]) -> list[dict[str, Any]]:
        return [
            {"name": route["name"], "id": route["id"], "phone": True}
            for uid, route in self.routes.items()
            if uid not in online
            and owner in route["allowed"]
            and route["device"] in self.devices(uid)
        ]

    async def message(self, caller: Station, peer: str, body: str) -> None:
        """Deliver only to the selected app station or an explicit trusted phone route."""
        body = body.strip()
        if not body or len(body) > 500 or caller.connection is None or not peer:
            raise Problem("invalid_request")
        now = self.hass.loop.time()
        if self.text_until.get(caller.owner, 0) > now:
            raise Problem("station_busy")
        recipient = self.stations.items.get(peer)
        if recipient is not None:
            if (
                recipient.connection is None
                or not recipient.accepts_text
                or recipient.owner == caller.owner
            ):
                raise Problem("station_unavailable")
            self.text_until[caller.owner] = now + 1
            recipient.emit({"type": "message", "name": caller.name, "message": body})
            return

        for owner, route in self.routes.items():
            if route["id"] != peer or caller.owner not in route["allowed"] or owner == caller.owner:
                continue
            if any(
                s.owner == owner and s.connection is not None for s in self.stations.items.values()
            ):
                break
            device = self.devices(owner).get(route["device"])
            if not device:
                break
            self.text_until[caller.owner] = now + 4
            path = route["path"]
            try:
                async with asyncio.timeout(10):
                    await self._notify(
                        owner,
                        route["device"],
                        device[1],
                        {
                            "title": "RoomCall · " + caller.name[:60],
                            # Keep user text out of the Companion command namespace.
                            "message": text(self.hass, "message") + " · " + body,
                            "data": {"url": path, "clickAction": path, "ttl": 3600},
                        },
                    )
            except Exception as exc:
                raise Problem("station_unavailable") from exc
            return
        raise Problem("station_unavailable")

    async def ring(self, caller: Station, peer: str) -> None:
        target = next(
            (
                uid
                for uid, route in self.routes.items()
                if route["id"] == peer and caller.owner in route["allowed"]
            ),
            None,
        )
        if not target or caller.radio_peer:
            raise Problem("station_unavailable")
        route = self.routes[target]
        device = self.devices(target).get(route["device"])
        if not device:
            raise Problem("station_unavailable")
        sessions = self.stations.sessions
        now = self.hass.loop.time()
        if (
            any(
                caller.id in s["members"] or s.get("recipient") == target for s in sessions.values()
            )
            or any(
                s.owner == target for s in self.stations.items.values() if s.connection is not None
            )
            or max(self.cooldown.get(caller.owner, 0), self.cooldown.get(target, 0)) > now
        ):
            raise Problem("station_busy")
        self.cooldown[caller.owner] = self.cooldown[target] = now + 30
        sid = secrets.token_urlsafe(24)
        # A link locates a pending call. It grants neither membership nor microphone consent.
        ref = secrets.token_urlsafe(18)
        join = secrets.token_urlsafe(18)
        response = secrets.token_urlsafe(18)
        sessions[sid] = {
            "members": (caller.id, None),
            "accepted": False,
            "recipient": target,
            "ref": ref,
            "join": join,
            "response": response,
            "cancel_timer": async_call_later(
                self.hass, 60, callback(lambda _: self.stations.end(sid, "timeout"))
            ),
        }
        caller.emit({"type": "calling", "id": sid})
        uri = f"{route['path']}?roomcall_invite={ref}"
        try:
            async with asyncio.timeout(10):
                await self._notify(
                    target,
                    route["device"],
                    device[1],
                    {
                        "title": "RoomCall",
                        "message": text(self.hass, "phone_alert"),
                        "data": {
                            "url": uri,
                            "clickAction": uri,
                            "tag": "roomcall-invite",
                            "ttl": 60,
                            "push": {"sound": "default"},
                            "actions": [
                                {
                                    "action": "URI",
                                    "title": text(self.hass, "radio_join"),
                                    "uri": f"{route['path']}?roomcall_invite={join}",
                                    "authenticationRequired": True,
                                },
                                {
                                    "action": "ROOMCALL_REPLY_" + response,
                                    "title": text(self.hass, "radio_reply"),
                                    "behavior": "textInput",
                                    "authenticationRequired": True,
                                },
                                {
                                    "action": "ROOMCALL_DECLINE_" + response,
                                    "title": text(self.hass, "phone_decline"),
                                    "authenticationRequired": True,
                                },
                            ],
                        },
                    },
                )
        except Exception as exc:
            if sid in sessions and sessions[sid].get("ref"):
                self.stations.end(sid, "failed")
            raise Problem("station_unavailable") from exc

    def respond(self, owner: str | None, action: str, reply: object) -> None:
        """Consume a one-time response only from the invited Companion account."""
        _, kind, key = action.split("_", 2)
        for sid, session in self.stations.sessions.items():
            if not owner or session.get("recipient") != owner or session.get("response") != key:
                continue
            if kind == "REPLY":
                if not isinstance(reply, str) or not reply.strip():
                    return
                caller = self.stations.items[session["members"][0]]
                caller.emit({"type": "reply", "id": sid, "text": reply.strip()[:500]})
            self.stations.end(sid, "replied" if kind == "REPLY" else "declined")
            return

    def claim(self, receiver: Station, ref: str) -> None:
        for sid, session in self.stations.sessions.items():
            if (
                ref
                and not receiver.radio_peer
                and ref in (session.get("ref"), session.get("join"))
                and session["recipient"] == receiver.owner
                and not any(
                    receiver.id in other["members"] for other in self.stations.sessions.values()
                )
            ):
                caller = self.stations.items[session["members"][0]]
                del session["ref"]
                del session["response"]
                session["phone_join"] = session.pop("join") == ref
                session["members"] = (caller.id, receiver.id)
                # The notification's radio shortcut must never open a live mic.
                session["duplex"] = caller.duplex and receiver.duplex and not session["phone_join"]
                receiver.emit(
                    {
                        "type": "incoming",
                        "id": sid,
                        "from": caller.name,
                        "room": "",
                        **({"duplex": True} if session["duplex"] else {}),
                        **({"joined": True} if session["phone_join"] else {}),
                    }
                )
                return
        raise Problem("not_found")
