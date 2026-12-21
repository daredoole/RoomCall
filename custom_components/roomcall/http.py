"""HTTP views: push-to-talk upload, rooms, clips for speakers, chimes and call history."""

from __future__ import annotations

from typing import TYPE_CHECKING
from urllib.parse import quote

from aiohttp import web
from homeassistant.auth.permissions.const import POLICY_READ
from homeassistant.components.ffmpeg import get_ffmpeg_manager
from homeassistant.components.http import KEY_HASS, HomeAssistantView
from homeassistant.core import Context, HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.network import get_url
from homeassistant.util import dt as dt_util

from . import chimes
from .calls import CallError, place_recorded_call
from .communication import execute
from .const import (
    ALL_ROOMS,
    API_CHIME,
    API_CLIP,
    API_HISTORY,
    API_HISTORY_CLIP,
    API_LIVE,
    API_ROOMS,
    API_TALK,
    DOMAIN,
    MAX_UPLOAD_BYTES,
    PRIORITIES,
    PRIORITY_NORMAL,
)
from .core import CallRecord, floor_groups, friendly, mp3_seconds, render_chime, rooms
from .doorbell import info as doorbell_info
from .errors import Problem
from .localization import catalog

if TYPE_CHECKING:
    from . import RoomCallData


def _data(request: web.Request) -> RoomCallData:
    return request.app[KEY_HASS].data[DOMAIN]


def base_url(hass: HomeAssistant) -> str:
    """Address speakers use to fetch clips (Home Assistant's internal URL)."""
    return get_url(hass, allow_internal=True, allow_external=True, prefer_external=False)


def _fetch_token(request: web.Request, media: str) -> str | None:
    """New signed filenames carry evidence IDs; accept the earlier signed query form too."""
    parts = media.split(".")
    return parts[1] if len(parts) == 3 else request.query.get("roomcall_token")


async def _read_body(request: web.Request, limit: int = MAX_UPLOAD_BYTES) -> bytes:
    """Read the whole upload, stopping just past the size limit.

    ``StreamReader.read(n)`` returns as soon as any data is buffered, so behind a reverse
    proxy (which forwards the body in pieces) a single read only gets the first chunk.
    """
    body = bytearray()
    while len(body) <= limit:
        chunk = await request.content.read(limit + 1 - len(body))
        if not chunk:
            break
        body += chunk
    return bytes(body)


class RoomsView(HomeAssistantView):
    url = API_ROOMS
    name = "api:roomcall:rooms"

    async def get(self, request: web.Request) -> web.Response:
        hass = request.app[KEY_HASS]
        data = hass.data.get(DOMAIN)
        if data is None:
            return self.json({"rooms": [], "people": [], "speakers": 0, "configured": False})
        return self.json(
            {
                "rooms": rooms(hass, data.speakers),
                "floors": floor_groups(hass, data.speakers),
                "speakers": len(data.speakers),
                "people": [
                    {"entity_id": p, "name": friendly(hass, p)}
                    for p in sorted(hass.states.async_entity_ids("person"))
                ],
                "dnd": data.dnd,
                "dnd_entity": er.async_get(hass).async_get_entity_id(
                    "switch", DOMAIN, f"{data.entry_id}_dnd"
                ),
                "chimes": [*chimes.STYLES],
                "doorbell": doorbell_info(hass, data),
                "quiet": data.quiet.active(dt_util.now()),
            }
        )


class IOSClientView(HomeAssistantView):
    """Public IndieAuth metadata only; authorization remains with HA's login UI."""

    url = "/roomcall/ios"
    name = "api:roomcall:ios_client"
    requires_auth = False

    async def get(self, request: web.Request) -> web.Response:
        return web.Response(
            text="<!doctype html><html><head><title>RoomCall</title>"
            '<link rel="redirect_uri" href="roomcall://auth-callback">'
            "</head><body></body></html>",
            content_type="text/html",
            headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
        )


class TalkView(HomeAssistantView):
    """Receive a browser recording and broadcast it."""

    url = API_TALK
    name = "api:roomcall:talk"

    async def post(self, request: web.Request) -> web.Response:
        hass = request.app[KEY_HASS]
        data = _data(request)
        query = request.query
        target = query.get("target", ALL_ROOMS)
        priority = query.get("priority", PRIORITY_NORMAL)
        if priority not in PRIORITIES:
            return self.json_message(f"Unknown priority {priority!r}", 400)
        body = await _read_body(request)
        if not body:
            return self.json_message("Empty recording", 400)
        if len(body) > MAX_UPLOAD_BYTES:
            return self.json_message("Recording too large", 413)
        volume_q = query.get("volume")
        user = request.get("hass_user")
        person = query.get("person")
        try:
            record, audio, content_type = await place_recorded_call(
                hass,
                data,
                body,
                request.content_type or "application/octet-stream",
                targets=[] if person else [target],
                people=[person] if person else None,
                priority=priority,
                from_label=query.get("from") or None,
                volume=float(volume_q) if volume_q else None,
                caller_user_id=user.id if user else None,
            )
        except CallError as err:
            return self.json_message(str(err), err.status)
        return self.json(
            {
                "id": record.call_id,
                "target": record.target,
                "ok": record.ok,
                "seconds": mp3_seconds(audio) if content_type == "audio/mpeg" else None,
                "results": [r.as_dict() for r in record.results],
                "skipped": record.skipped,
                "transcript": record.transcript,
                "evidence": record.evidence,
                "audible": None,
                "delivery_semantics": "request_accepted",
            },
            status_code=200 if record.ok else 207,
        )


class ClipView(HomeAssistantView):
    """A recorded or prepared clip. Speakers fetch it through a short-lived signed path."""

    url = API_CLIP
    name = "api:roomcall:clip"

    async def get(self, request: web.Request, clip: str) -> web.Response:
        found = _data(request).clips.get(clip.split(".", 1)[0])
        if found is None:
            return web.Response(status=404)
        _data(request).evidence.fetched(_fetch_token(request, clip), request.path)
        return web.Response(
            body=found.data,
            content_type=found.content_type,
            headers={"Cache-Control": "no-store"},
        )


class LiveView(HomeAssistantView):
    """A live call's MP3, served while it is still being recorded, through a signed path."""

    url = API_LIVE
    name = "api:roomcall:live"

    async def head(self, request: web.Request, stream: str) -> web.Response:
        if _data(request).live.get(stream.split(".", 1)[0]) is None:
            return web.Response(status=404)
        return web.Response(content_type="audio/mpeg", headers={"Cache-Control": "no-store"})

    async def get(self, request: web.Request, stream: str) -> web.StreamResponse:
        live = _data(request).live.get(stream.split(".", 1)[0])
        if live is None:
            return web.Response(status=404)
        _data(request).evidence.fetched(_fetch_token(request, stream), request.path)
        response = web.StreamResponse(
            headers={"Content-Type": "audio/mpeg", "Cache-Control": "no-store"}
        )
        response.enable_chunked_encoding()
        await response.prepare(request)
        async for chunk in live.chunks():
            await response.write(chunk)
        await response.write_eof()
        return response


class ChimeView(HomeAssistantView):
    """Built-in chime tones as MP3 (public: they are just tones, used by Chime TTS)."""

    url = API_CHIME
    name = "api:roomcall:chime"
    requires_auth = False

    async def get(self, request: web.Request, style: str) -> web.Response:
        hass = request.app[KEY_HASS]
        style = style.removesuffix(".mp3")
        if style not in chimes.STYLES:
            return web.Response(status=404)
        cache = _data(request).chime_cache
        if style not in cache:
            cache[style] = await render_chime(get_ffmpeg_manager(hass).binary, style)
        return web.Response(
            body=cache[style],
            content_type="audio/mpeg",
            headers={"Cache-Control": "public, max-age=86400"},
        )


def _visible_history(request: web.Request, data: RoomCallData) -> list[CallRecord]:
    """Both metadata and audio require the same current and per-call grants."""
    user = request["hass_user"]
    hass = request.app[KEY_HASS]
    if not user.is_active or user.system_generated:
        return []
    return [
        record
        for record in data.history.records()
        if (user.id == record.owner or user.id in record.history_listeners)
        and all(
            user.permissions.check_entity(result.entity_id, POLICY_READ)
            and data.agent_policies.entity(hass, user.id, result.entity_id)
            for result in record.results
        )
    ]


class HistoryView(HomeAssistantView):
    url = API_HISTORY
    name = "api:roomcall:history"

    async def get(self, request: web.Request) -> web.Response:
        data = request.app[KEY_HASS].data.get(DOMAIN)
        calls = [r.summary() for r in _visible_history(request, data)] if data else []
        response = self.json({"calls": calls})
        response.headers["Cache-Control"] = "no-store"
        return response


class HistoryClipView(HomeAssistantView):
    """Replay a recent call's audio (signed-in users only)."""

    url = API_HISTORY_CLIP
    name = "api:roomcall:history_clip"

    async def get(self, request: web.Request, call_id: str) -> web.Response:
        data = _data(request)
        key = call_id.removesuffix(".mp3")
        if not any(r.call_id == key for r in _visible_history(request, data)):
            return web.Response(status=404, headers={"Cache-Control": "no-store"})
        found = data.history.audio(key)
        if found is None:
            return web.Response(status=404, headers={"Cache-Control": "no-store"})
        return web.Response(
            body=found.data,
            content_type=found.content_type,
            headers={"Cache-Control": "no-store"},
        )


class CommandView(HomeAssistantView):
    url = "/api/roomcall/command"
    name = "api:roomcall:command"

    async def post(self, request: web.Request) -> web.Response:
        from .errors import Problem

        hass = request.app[KEY_HASS]
        try:
            import json

            raw = await _read_body(request, 65536)
            if len(raw) > 65536:
                raise ValueError("too large")
            body = json.loads(raw)
            if (
                not isinstance(body, dict)
                or not isinstance(body.get("request", {}), dict)
                or not isinstance(body.get("operation"), str)
            ):
                raise ValueError("invalid request")
        except (ValueError, TypeError):
            return self.json(Problem("invalid_request").as_dict(hass), status_code=400)
        user = request.get("hass_user")
        result = await execute(
            hass,
            body.get("operation", ""),
            body.get("request", {}),
            Context(user_id=user.id if user else None),
        )
        return self.json(result)


class LocaleView(HomeAssistantView):
    url = "/api/roomcall/locale"
    name = "api:roomcall:locale"

    async def get(self, request: web.Request) -> web.Response:
        return self.json(
            catalog(request.query.get("language", request.app[KEY_HASS].config.language))
        )


class ShortcutView(HomeAssistantView):
    """Authenticated export; no HA URL, token or message leaves the instance."""

    url = "/api/roomcall/shortcut"
    name = "api:roomcall:shortcut"

    async def post(self, request: web.Request) -> web.Response:
        from .shortcuts import generate

        hass = request.app[KEY_HASS]
        try:
            import json

            raw = await _read_body(request, 65536)
            if len(raw) > 65536:
                raise ValueError("too large")
            values = json.loads(raw)
            user = request["hass_user"]
            payload, filename = await generate(hass, values, Context(user_id=user.id))
        except (ValueError, UnicodeDecodeError):
            return self.json(Problem("invalid_request").as_dict(hass), status_code=400)
        except Problem as err:
            return self.json(err.as_dict(hass), status_code=400)
        return web.Response(
            body=payload,
            content_type="application/octet-stream",
            headers={
                "Content-Disposition": "attachment; filename*=UTF-8''" + quote(filename),
                "Cache-Control": "no-store",
                "X-Content-Type-Options": "nosniff",
            },
        )
