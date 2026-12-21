from unittest.mock import patch

import pytest
from custom_components.roomcall.errors import Problem
from custom_components.roomcall.stations import Station
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_mock_service


async def test_message(hass, setup_roomcall, hass_ws_client):
    stations = hass.data["roomcall"].stations
    client = await hass_ws_client(hass)
    await client.send_json({"id": 1, "type": "roomcall/app_station", "accepts_text": True})
    sender = (await client.receive_json(timeout=3))["event"]["station_id"]
    assert (await client.receive_json(timeout=3))["success"]
    caller = stations.items[sender]
    bob = await hass.auth.async_create_user("Bob")
    refresh = await hass.auth.async_create_refresh_token(bob, client_id="https://example.test")
    receiver = await hass_ws_client(hass, access_token=hass.auth.async_create_access_token(refresh))
    await receiver.send_json({"id": 1, "type": "roomcall/app_station", "accepts_text": True})
    event = (await receiver.receive_json(timeout=3))["event"]
    peer = event["station_id"]
    assert (await receiver.receive_json(timeout=3))["success"]
    assert (await client.receive_json(timeout=3))["event"]["contacts"][0]["accepts_text"]
    msg = {
        "type": "roomcall/phone",
        "action": "message",
        "station_id": sender,
        "peer": peer,
        "message": " hello ",
    }
    twin = await hass_ws_client(hass)
    await twin.send_json({**msg, "id": 1})
    assert (await twin.receive_json(timeout=3))["error"]["code"] == "forbidden"
    await twin.close()
    for i, override in enumerate(
        [{"peer": sender}, {"message": "  "}, {"message": "x" * 501}, {"peer": "gone"}], 2
    ):
        await client.send_json({**msg, **override, "id": i})
        assert not (await client.receive_json(timeout=3))["success"]
    await client.send_json({**msg, "id": 6})
    assert (await client.receive_json(timeout=3))["success"]
    assert (await receiver.receive_json(timeout=3))["event"] == {
        "type": "message",
        "station_id": peer,
        "name": caller.name,
        "message": "hello",
    }
    await client.send_json({**msg, "id": 7})
    assert (await client.receive_json(timeout=3))["error"]["code"] == "station_busy"
    stations.phones.text_until.clear()
    await receiver.send_json({**msg, "station_id": peer, "peer": sender, "id": 2})
    assert (await receiver.receive_json(timeout=3))["success"]
    assert (await client.receive_json(timeout=3))["event"]["name"] == "Bob"
    assert not stations.sessions
    await client.close()
    await receiver.close()


async def test_phone_text(hass, setup_roomcall):
    stations = hass.data["roomcall"].stations
    caller = Station("a", "alice", "", "Alice", lambda e: None, object())
    stations.register(caller)
    entry = MockConfigEntry(domain="mobile_app", data={"device_name": "Phone", "user_id": "bob"})
    entry.add_to_hass(hass)
    push = async_mock_service(hass, "notify", "mobile_app_phone")
    phones = stations.phones
    await phones.save("bob", "Bob", {"device": entry.entry_id, "allowed": ["a"], "path": "/rc"})
    target = phones.contacts("alice", set())[0]["id"]
    outsider = Station("c", "carol", "", "Carol", lambda e: None, object())
    stations.register(outsider)
    with pytest.raises(Problem):
        await phones.message(outsider, target, "no")
    stations.register(Station("b", "bob", "", "Bob", lambda e: None, object()))
    for stale in [target, "b"]:
        with pytest.raises(Problem):
            await phones.message(caller, stale, "no")
    stations.remove("b")
    assert not push
    await phones.message(caller, target, "command_activity")
    assert len(push) == 1
    assert push[0].data["message"] == "Message · command_activity"
    assert push[0].data["data"]["url"] == "/rc"
    assert not stations.sessions
    phones.text_until.clear()

    with (
        patch.object(phones, "_notify", side_effect=TimeoutError),
        pytest.raises(Problem, match="station_unavailable"),
    ):
        await phones.message(caller, target, "retry")
    phones.text_until.clear()
    await phones.save("bob", "Bob", {})
    with pytest.raises(Problem):
        await phones.message(caller, target, "no")
    assert len(push) == 1
