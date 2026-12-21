import base64

import pytest
from custom_components.roomcall.errors import Problem
from custom_components.roomcall.stations import Station

FRAME = base64.b64encode(bytes(1280)).decode()


async def test_relay_scope(hass, setup_roomcall):
    st = hass.data["roomcall"].stations
    logs = {name: [] for name in "abc"}
    for name, received in logs.items():
        st.register(
            Station(name, name, "", name, received.append, object(), True, relay_audio=True)
        )
    sid = st.invite("a", "b", "a")

    def command(who, action, turn=None, frame=None):
        return st.action(who, who, sid, action, turn=turn, pcm=frame)

    with pytest.raises(Problem):
        command("a", "relay")
    command("b", "answer")
    with pytest.raises(Problem):
        command("c", "relay")
    with pytest.raises(Problem):
        command("b", "relay_ready")
    st.items["b"].relay_audio = False
    with pytest.raises(Problem):
        command("a", "relay")
    st.items["b"].relay_audio = True
    command("a", "relay")
    command("b", "relay")
    command("b", "relay_ready")
    command("b", "relay_ready")
    with pytest.raises(Problem):
        command("b", "speak")
    command("a", "relay_ready")
    assert st.relay_counts == {"connected": 1, "frames": 0}
    assert command("a", "speak") == 1
    for who, turn, frame in [
        ("a", 2, FRAME),
        ("c", 1, FRAME),
        ("b", 1, FRAME),
        ("a", 1, "!" * 1708),
        ("a", 1, None),
        ("a", 1, "A" * 1708),
        ("a", 1, "A" * 5),
    ]:
        with pytest.raises(Problem):
            command(who, "audio", turn, frame)
    command("a", "audio", 1, FRAME)
    assert logs["b"][-1] == {"type": "audio", "turn": 1, "id": sid, "pcm": FRAME}
    command("a", "release", 1)
    with pytest.raises(Problem):
        command("a", "audio", 1, FRAME)
    assert command("b", "speak") == 2
    command("b", "audio", 2, FRAME)
    assert logs["a"][-1]["pcm"] == FRAME
    assert not any("pcm" in e for e in logs["c"])
    assert "pcm" not in st.sessions[sid]
    with pytest.raises(Problem, match="station_busy"):
        for _ in range(18):
            command("b", "audio", 2, FRAME)
    st.remove("b")
    with pytest.raises(Problem):
        command("a", "audio", 2, FRAME)
    assert sid not in st.sessions


async def test_relay_ws(hass, setup_roomcall, hass_ws_client):
    st = hass.data["roomcall"].stations
    client = await hass_ws_client(hass)
    await client.send_json(
        {"id": 1, "type": "roomcall/app_station", "numbered_turns": True, "relay_audio": True}
    )
    sender = (await client.receive_json(timeout=3))["event"]["station_id"]
    assert (await client.receive_json(timeout=3))["success"]
    events = []
    st.register(Station("other", "bob", "", "Bob", events.append, object(), True, relay_audio=True))
    assert (await client.receive_json(timeout=3))["event"]["type"] == "contacts"
    sid = st.invite(sender, "other", st.items[sender].owner)
    assert (await client.receive_json(timeout=3))["event"]["type"] == "calling"
    st.action("other", "bob", sid, "answer")
    assert (await client.receive_json(timeout=3))["event"]["type"] == "accepted"
    msg = {"type": "roomcall/session", "station_id": sender, "session_id": sid}
    await client.send_json({**msg, "id": 2, "action": "relay"})
    assert (await client.receive_json(timeout=3))["event"]["type"] == "relay"
    assert (await client.receive_json(timeout=3))["success"]
    st.action("other", "bob", sid, "relay_ready")
    await client.send_json({**msg, "id": 3, "action": "relay_ready"})
    assert (await client.receive_json(timeout=3))["event"]["type"] == "relay_ready"
    assert (await client.receive_json(timeout=3))["success"]
    await client.send_json({**msg, "id": 4, "action": "speak"})
    assert (await client.receive_json(timeout=3))["result"]["turn"] == 1
    frame = {**msg, "action": "audio", "turn": 1, "pcm": FRAME}
    twin = await hass_ws_client(hass)
    await twin.send_json({**frame, "id": 1})
    assert (await twin.receive_json(timeout=3))["error"]["code"] == "forbidden"
    await twin.close()
    await client.send_json({**frame, "id": 5})
    assert (await client.receive_json(timeout=3))["success"]
    assert events[-1]["pcm"] == FRAME
    await client.close()
    st.remove("other")
