"""Companion invitations use the recipient's own device, account and consent."""

from datetime import timedelta
from types import SimpleNamespace

import pytest
from custom_components.roomcall.errors import Problem
from custom_components.roomcall.phone import PhoneInvites
from custom_components.roomcall.stations import Station
from custom_components.roomcall.ws import ws_phone
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_fire_time_changed,
    async_mock_service,
)


def phone(hass, owner, name="My Phone"):
    entry = MockConfigEntry(domain="mobile_app", data={"device_name": name, "user_id": owner})
    entry.add_to_hass(hass)
    return entry.entry_id


async def test_offline_invitation(hass, setup_roomcall, hass_ws_client):
    stations = hass.data["roomcall"].stations
    client = await hass_ws_client(hass)
    await client.send_json({"id": 1, "type": "roomcall/app_station", "numbered_turns": True})
    sender = (await client.receive_json(timeout=3))["event"]["station_id"]
    assert (await client.receive_json(timeout=3))["success"]
    owner = stations.items[sender].owner
    bob = await hass.auth.async_create_user("Bob")
    refresh = await hass.auth.async_create_refresh_token(bob, client_id="https://example.test")
    token = hass.auth.async_create_access_token(refresh)
    receiver = await hass_ws_client(hass, access_token=token)
    device = phone(hass, bob.id)
    phone(hass, owner, "Someone Else")
    push = async_mock_service(hass, "notify", "mobile_app_my_phone")
    other = async_mock_service(hass, "notify", "mobile_app_someone_else")
    call = {"type": "roomcall/phone"}
    await receiver.send_json({**call, "id": 1, "action": "settings"})
    assert (await receiver.receive_json(timeout=3))["result"]["devices"] == [
        {"id": device, "name": "My Phone"}
    ]
    await receiver.send_json(
        {
            **call,
            "id": 2,
            "action": "save",
            "device": device,
            "allowed": [sender],
            "path": "/dashboard-demo/intercom",
        }
    )
    saved = (await receiver.receive_json(timeout=3))["result"]
    assert saved["allowed"][0]["id"] not in (sender, owner)
    event = (await client.receive_json(timeout=3))["event"]
    contact = event["contacts"][0]
    assert contact["phone"] and contact["name"] == "Bob" and device not in str(event)
    persisted = PhoneInvites(stations, hass.data["roomcall"].entry_id)
    await persisted.load()
    assert persisted.settings(bob.id) == saved
    ring = {**call, "action": "ring", "station_id": sender, "peer": contact["id"]}
    twin = await hass_ws_client(hass)
    await twin.send_json({**ring, "id": 1})
    assert (await twin.receive_json(timeout=3))["error"]["code"] == "forbidden"
    await twin.close()
    await client.send_json({**ring, "id": 2})
    session = (await client.receive_json(timeout=3))["event"]["id"]
    assert (await client.receive_json(timeout=3))["success"]
    assert len(push) == 1 and not other
    note = push[0].data
    data = note["data"]
    uri = data["url"]
    assert uri == data["clickAction"] != data["actions"][0]["uri"]
    assert [item["title"] for item in data["actions"]] == ["Join", "Reply", "Decline"]
    assert uri.startswith("/dashboard-demo/intercom?roomcall_invite=")
    assert session not in uri and sender not in uri and owner not in str(note)
    assert stations.items[sender].name not in note["message"]
    claim = {**call, "action": "claim", "ref": uri.split("=")[1]}
    await client.send_json({**claim, "id": 3, "station_id": sender})
    assert (await client.receive_json(timeout=3))["error"]["code"] == "not_found"
    await receiver.send_json({"type": "roomcall/app_station", "id": 3, "numbered_turns": True})
    target = (await receiver.receive_json(timeout=3))["event"]["station_id"]
    assert (await receiver.receive_json(timeout=3))["success"]
    assert "phone" not in (await client.receive_json(timeout=3))["event"]["contacts"][0]
    await receiver.send_json({**claim, "id": 4, "station_id": target})
    incoming = (await receiver.receive_json(timeout=3))["event"]
    assert incoming["id"] == session and incoming["type"] == "incoming"
    assert (await receiver.receive_json(timeout=3))["success"]
    assert not stations.sessions[session]["accepted"]
    await receiver.send_json({**claim, "id": 5, "station_id": target})
    assert (await receiver.receive_json(timeout=3))["error"]["code"] == "not_found"
    await receiver.send_json(
        {
            "id": 6,
            "type": "roomcall/session",
            "action": "answer",
            "station_id": target,
            "session_id": session,
        }
    )
    assert (await receiver.receive_json(timeout=3))["success"]
    assert (await client.receive_json(timeout=3))["event"]["type"] == "accepted"
    command = {"type": "roomcall/session", "station_id": sender, "session_id": session}
    await client.send_json({**command, "id": 4, "action": "speak"})
    assert (await client.receive_json(timeout=3))["result"]["turn"] == 1
    event = (await receiver.receive_json(timeout=3))["event"]
    assert event["type"] == "speaking" and event["turn"] == 1
    await client.send_json({**command, "id": 5, "action": "release"})
    assert (await client.receive_json(timeout=3))["error"]["code"] == "invalid_request"
    assert stations.sessions[session]["speaker"] == sender
    await client.send_json({**command, "id": 6, "action": "release", "turn": 1})
    for endpoint in (client, receiver):
        event = (await endpoint.receive_json(timeout=3))["event"]
        assert event["type"] == "muted" and event["turn"] == 1
    assert (await client.receive_json(timeout=3))["success"]
    assert stations.action(sender, owner, session, "speak") == 2
    assert (await receiver.receive_json(timeout=3))["event"]["turn"] == 2
    stations.action(sender, owner, session, "release", turn=1)
    stations._release(session, sender, 1)
    stations.action(target, bob.id, session, "release", turn=2)
    assert stations.sessions[session]["speaker"] == sender
    with pytest.raises(Problem, match="station_busy"):
        stations.action(target, bob.id, session, "speak")
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=31))
    await hass.async_block_till_done()
    for endpoint in (client, receiver):
        assert (await endpoint.receive_json(timeout=3))["event"]["turn"] == 2
    assert stations.action(target, bob.id, session, "speak") == 3
    assert (await client.receive_json(timeout=3))["event"]["turn"] == 3
    await receiver.close()
    assert (await client.receive_json(timeout=3))["event"]["type"] == "ended"
    await client.close()


async def test_revoke_and_expire(hass, setup_roomcall):
    stations = hass.data["roomcall"].stations
    calls = stations.phones
    sender = Station("s", "one", "", "Alice", lambda _: None, object())
    stranger = Station("t", "third", "", "Mallory", lambda _: None, object())
    stations.register(sender)
    stations.register(stranger)
    device = phone(hass, "two")
    push = async_mock_service(hass, "notify", "mobile_app_my_phone")
    prefs = {"device": device, "allowed": ["s"], "path": "/lovelace/0"}
    for overrides in (
        {"path": "//bad.site"},
        {"path": "/bad/%2e%2e"},
        {"device": "other"},
    ):
        with pytest.raises(Problem, match="invalid_request"):
            await calls.save("two", "Bob", prefs | overrides)
    with pytest.raises(Problem, match="station_unavailable"):
        await calls.save("two", "Bob", prefs | {"allowed": ["unknown"]})
    await calls.save("two", "Bob", prefs)
    saved = calls.settings("two")["allowed"][0]["id"]
    assert calls.people("two", {"one": sender}) == [{"name": "Alice", "id": saved}]
    with pytest.raises(Problem, match="configuration_conflict"):
        await calls.save("two", "Bob", {"device": "", "revision": ""})
    other = Station("other", "four", "", " Alice ", lambda _: None, object())
    stations.register(other)
    with pytest.raises(Problem, match="configuration_conflict"):
        await calls.save("two", "Bob", prefs | {"allowed": [other.id]})
    stations.remove(other.id)
    await calls.save("two", "Bob", prefs | {"allowed": [saved]})
    route = calls.routes["two"]["id"]
    assert not calls.contacts("third", set())
    with pytest.raises(Problem, match="station_unavailable"):
        await calls.ring(stranger, route)
    await calls.ring(sender, route)
    with pytest.raises(Problem, match="station_busy"):
        await calls.ring(sender, route)
    async_fire_time_changed(hass, dt_util.utcnow() + timedelta(seconds=61))
    await hass.async_block_till_done()
    assert not stations.sessions
    with pytest.raises(Problem, match="station_busy"):
        await calls.ring(sender, route)
    calls.cooldown.clear()
    await calls.ring(sender, route)
    await calls.save("two", "Bob", {})
    assert not stations.sessions and len(push) == 2
    assert not calls.contacts("one", set())
    await calls.save("two", "Bob", prefs)
    phone(hass, "other", "my_phone")
    assert not calls.devices("two")
    with pytest.raises(Problem, match="station_unavailable"):
        await calls.ring(sender, calls.routes["two"]["id"])


async def test_notify_failure(hass, setup_roomcall):
    stations = hass.data["roomcall"].stations
    sender = Station("s", "one", "", "Alice", lambda _: None, object())
    stations.register(sender)
    calls = stations.phones
    device = phone(hass, "two")

    async def broken(call):
        raise RuntimeError("unavailable")

    hass.services.async_register("notify", "mobile_app_my_phone", broken)
    await calls.save("two", "Bob", {"device": device, "allowed": ["s"], "path": "/dashboard"})
    with pytest.raises(Problem, match="station_unavailable"):
        await calls.ring(sender, calls.routes["two"]["id"])
    assert not stations.sessions
    errors = []
    connection = SimpleNamespace(user=None, send_error=lambda *values: errors.append(values))
    await ws_phone.__wrapped__(hass, connection, {"id": 9})
    assert errors[0][1] == "not_ready"


async def test_save_alone_and_exact_device(hass, setup_roomcall):
    from unittest.mock import AsyncMock

    phones = hass.data["roomcall"].stations.phones
    service = SimpleNamespace(async_send_message=AsyncMock())
    entries = {}
    for key, owner, model in [("a", "alice", "old"), ("b", "alice", "new"), ("c", "bob", "other")]:
        entry = MockConfigEntry(
            domain="mobile_app",
            data={
                "device_name": "Same",
                "user_id": owner,
                "model": model,
                "app_data": {"push_websocket_channel": True},
            },
        )
        entry.add_to_hass(hass)
        entries[key] = entry
    hass.data["mobile_app"] = {"config_entries": entries, "notify": service}
    device = entries["b"].entry_id
    assert list(phones.devices("alice")) == [entries["a"].entry_id, device]
    assert phones.devices("alice")[device] == ("Same · new", "")
    assert not phones._exact_push(device, "bob")
    await phones.save(
        "alice", "Alice", {"device": device, "path": "/dashboard-demo/roomcall", "allowed": []}
    )
    assert phones.settings("alice")["device"] == device
    assert not phones.settings("alice")["allowed"]
    assert not phones.contacts("bob", set())
    await phones._notify("alice", device, "", {"message": "fixture"})
    service.async_send_message.assert_awaited_once_with(message="fixture", target=["b"])
    del entries["b"]
    with pytest.raises(Problem, match="station_unavailable"):
        await phones._notify("alice", device, "", {"message": "fixture"})
    assert service.async_send_message.await_count == 1
