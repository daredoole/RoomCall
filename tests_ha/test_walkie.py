"""Opt-in walkie-talkie and Companion invitation response boundaries."""

from unittest.mock import Mock

import pytest
from custom_components.roomcall.errors import Problem
from custom_components.roomcall.stations import Station
from homeassistant.core import Context
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_mock_service


async def test_mutual_foreground_channel(hass, setup_roomcall, hass_ws_client):
    stations = hass.data["roomcall"].stations
    a = await hass_ws_client(hass)
    await a.send_json({"id": 1, "type": "roomcall/app_station", "numbered_turns": True})
    aid = (await a.receive_json())["event"]["station_id"]
    assert (await a.receive_json())["success"]
    b = Station("bob", "two", "", "Bob", Mock(), object(), True)
    stations.register(b)
    await a.receive_json()
    tune = {"type": "roomcall/session", "station_id": aid, "action": "tune", "peer": b.id}
    twin = await hass_ws_client(hass)
    await twin.send_json({**tune, "id": 1})
    assert (await twin.receive_json())["error"]["code"] == "forbidden"
    await twin.close()
    await a.send_json({**tune, "id": 2})
    await a.receive_json()
    assert (await a.receive_json())["success"]
    assert b.emit.call_args.args[0]["contacts"][0]["waiting"]
    assert not stations.sessions
    with pytest.raises(Problem, match="station_unavailable"):
        stations.tune(b.id, b.id, b.owner)
    with pytest.raises(Problem, match="station_busy"):
        stations.invite(b.id, aid, b.owner)
    sid = stations.tune(b.id, aid, b.owner)
    incoming = (await a.receive_json())["event"]
    assert incoming["radio_peer"] == b.id and incoming["id"] == sid
    assert not stations.sessions[sid]["accepted"]
    with pytest.raises(Problem, match="station_busy"):
        stations.tune(b.id, aid, b.owner)
    owner = stations.items[aid].owner
    with pytest.raises(Problem, match="forbidden"):
        stations.action(b.id, b.owner, sid, "speak")
    stations.action(aid, owner, sid, "answer")
    turn = stations.action(b.id, b.owner, sid, "speak")
    assert turn == 1
    stations.action(b.id, b.owner, sid, "release", turn=turn)
    stations.end(sid, "ended")
    stations.tune(b.id, aid, b.owner)
    stations.tune(b.id, "", b.owner)
    assert not b.radio_peer
    stations.tune(b.id, aid, b.owner)
    stations.remove(aid)
    assert not b.radio_peer and not stations.sessions
    await a.close()


async def test_join_decline_and_private_reply(hass, setup_roomcall):
    stations = hass.data["roomcall"].stations
    calls = stations.phones
    a = Station("alice", "one", "", "Alice", Mock(), object(), True)
    b = Station("bob", "two", "", "Bob", Mock(), object(), True)
    stations.register(a)
    device = MockConfigEntry(domain="mobile_app", data={"device_name": "Phone", "user_id": b.owner})
    device.add_to_hass(hass)
    push = async_mock_service(hass, "notify", "mobile_app_phone")
    await calls.save(
        b.owner, b.name, {"device": device.entry_id, "path": "/home/rooms", "allowed": [a.id]}
    )

    async def ring():
        calls.cooldown.clear()
        await calls.ring(a, calls.routes[b.owner]["id"])
        actions = push[-1].data["data"]["actions"]
        assert all(action["authenticationRequired"] for action in actions)
        return actions[0]["uri"].split("=")[1], actions[1]["action"], actions[2]["action"]

    async def act(action, owner=b.owner, text=""):
        hass.bus.async_fire(
            "mobile_app_notification_action",
            {"action": action, "reply_text": text},
            context=Context(user_id=owner),
        )
        await hass.async_block_till_done()

    ref, reply, decline = await ring()
    await act(decline, a.owner)
    await act(decline, None)
    await act(reply, text=" ")
    assert stations.sessions
    await act(reply, text=" On my way ")
    assert not stations.sessions
    assert a.emit.call_args_list[-2].args[0]["text"] == "On my way"
    assert a.emit.call_args.args[0]["reason"] == "replied"
    _, _, next_decline = await ring()
    await act(decline)
    assert stations.sessions
    await act(next_decline)
    assert not stations.sessions and a.emit.call_args.args[0]["reason"] == "declined"
    join, _, decline = await ring()
    stations.register(b)
    for user, link in [(a, join), (b, ref)]:
        with pytest.raises(Problem, match="not_found"):
            calls.claim(user, link)
    calls.claim(b, join)
    assert b.emit.call_args.args[0]["joined"]
    await act(decline)
    sid = next(iter(stations.sessions))
    assert not stations.sessions[sid]["accepted"]
    stations.action(b.id, b.owner, sid, "answer")
    assert a.emit.call_args.args[0]["radio"]
    stations.end(sid, "ended")
