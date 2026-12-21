"""A device picker must not confuse an endpoint, a person and a display name."""

from unittest.mock import Mock

from custom_components.roomcall.stations import Station


async def test_invitation_choices_by_account(hass, setup_roomcall):
    stations = hass.data["roomcall"].stations
    listener = Station("mine", "me", "", "Me", Mock(), object())
    stations.register(listener)
    for identity, account in [("mobile", "a"), ("tablet", "a"), ("another", "b")]:
        stations.register(Station(identity, account, "", "Alex", Mock(), object()))
    update = listener.emit.call_args.args[0]
    assert len(update["contacts"]) == 3
    assert {p["id"] for p in update["invitable"]} == {"mobile", "another"}
    stations.remove("mobile")
    assert {p["id"] for p in listener.emit.call_args.args[0]["invitable"]} == {"tablet", "another"}
