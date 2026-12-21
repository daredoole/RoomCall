from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest
from custom_components.roomcall.errors import Problem
from custom_components.roomcall.phone import _screen
from custom_components.roomcall.stations import Station
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_mock_service


@pytest.mark.parametrize(
    "field,value",
    [
        ("model", "onn. Streaming Device 4K pro"),
        ("model", "onn. 4K Plus Streaming"),
        ("device_name", "Living Room TV"),
        ("app_id", "io.homeassistant.companion.androidtv"),
        ("os_name", "Google TV"),
        ("model", "Chromecast"),
    ],
)
def test_recognize_screen(field, value):
    assert _screen({field: value})


async def test_stale_tv_and_phone(hass, setup_roomcall):
    stations = hass.data["roomcall"].stations
    phones = stations.phones
    caller = Station("one", "alice", "", "Alice", lambda _: None, object())
    stations.register(caller)
    devices = {}
    for name, model in [
        ("Living Room TV", "onn. Streaming Device 4K pro"),
        ("Example Phone", "Example handset"),
        ("SM-T123", "SM-T123"),
    ]:
        entry = MockConfigEntry(
            domain="mobile_app",
            data={
                "device_name": name,
                "model": model,
                "user_id": "bob",
                "app_data": {"push_websocket_channel": True},
            },
        )
        entry.add_to_hass(hass)
        devices[name] = entry
    tv = devices["Living Room TV"].entry_id
    tablet = devices["SM-T123"].entry_id
    phone = devices["Example Phone"].entry_id
    tv_push = async_mock_service(hass, "notify", "mobile_app_living_room_tv")
    phone_push = async_mock_service(hass, "notify", "mobile_app_example_phone")
    async_mock_service(hass, "notify", "mobile_app_sm_t123")
    choices = phones.devices("bob")
    assert set(choices) == {tablet, phone}
    assert "Tablet" in choices[tablet][0]
    assert choices[phone][0] == "Example Phone"
    prefs = {"path": "/dashboard-demo/roomcall", "allowed": [caller.id]}
    with pytest.raises(Problem):
        await phones.save("bob", "Bob", {**prefs, "device": tv})
    await phones.save("bob", "Bob", {**prefs, "device": phone})
    route = phones.routes["bob"]
    assert phones.contacts("alice", set())
    route["device"] = tv
    assert not phones.contacts("alice", set())
    assert phones.route_counts()["screens_blocked"] == 1
    for send in (
        phones.ring(caller, route["id"]),
        phones.message(caller, route["id"], "hello"),
        phones._notify("bob", tv, "mobile_app_living_room_tv", {"message": "hi"}),
    ):
        with pytest.raises(Problem, match="station_unavailable"):
            await send
    assert not tv_push and not phone_push
    route["device"] = "missing"
    assert phones.route_counts()["unavailable"] == 1
    route["device"] = tablet
    assert phones.route_counts()["tablets"] == 1
    route["device"] = phone
    assert phones.route_counts()["available"] == 1
    await phones.message(caller, route["id"], "ok")
    assert len(phone_push) == 1 and not tv_push


async def test_renamed_tv_cannot_hijack_duplicate(hass, setup_roomcall):
    phones = hass.data["roomcall"].stations.phones
    items = {}
    for key, model in [("box", "onn. Streaming Device 4K pro"), ("handset", "Example handset")]:
        entry = MockConfigEntry(
            domain="mobile_app",
            data={
                "device_name": "Same",
                "model": model,
                "user_id": "alice",
                "app_data": {"push_websocket_channel": True},
            },
        )
        entry.add_to_hass(hass)
        items[key] = entry
    service = SimpleNamespace(async_send_message=AsyncMock())
    hass.data["mobile_app"] = {"config_entries": items, "notify": service}
    generic = async_mock_service(hass, "notify", "mobile_app_same")
    handset = items["handset"].entry_id
    assert set(phones.devices("alice")) == {handset}
    assert not phones._exact_push(items["box"].entry_id, "alice")
    await phones._notify("alice", handset, "", {"message": "hello"})
    service.async_send_message.assert_awaited_once_with(message="hello", target=["handset"])
    assert not generic


async def test_duplicate_tablet_requires_live_destination(hass, setup_roomcall, monkeypatch):
    phones = hass.data["roomcall"].stations.phones
    entries = {}
    for key in ("tablet", "offline"):
        entry = MockConfigEntry(
            domain="mobile_app",
            data={
                "device_name": "Shared name",
                "model": "iPad",
                "user_id": "alice",
                "app_data": {"push_websocket_channel": True} if key == "tablet" else {},
            },
        )
        entry.add_to_hass(hass)
        entries[key] = entry
    service = SimpleNamespace(async_send_message=AsyncMock())
    hass.data["mobile_app"] = {"config_entries": entries, "notify": service}
    device = entries["tablet"].entry_id
    choices = phones.devices("alice")
    assert list(choices) == [device]
    assert "Tablet" in choices[device][0]
    # The provider may disappear between listing the device and sending.
    monkeypatch.setattr(phones, "devices", lambda owner: choices)
    entries.clear()
    with pytest.raises(Problem, match="station_unavailable"):
        await phones._notify("alice", device, "", {"message": "hello"})
    service.async_send_message.assert_not_awaited()
