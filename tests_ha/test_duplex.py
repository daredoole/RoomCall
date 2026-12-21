"""Private calls, explicit phone answers, radio and mixed-version consent."""

import base64

import pytest
from custom_components.roomcall.errors import Problem
from custom_components.roomcall.stations import Station

FRAME = base64.b64encode(bytes(1280)).decode()


@pytest.mark.parametrize("radio, modern", [(True, True), (False, False), (False, True)])
async def test_call_modes(hass, setup_roomcall, radio, modern):
    st = hass.data["roomcall"].stations
    events = {k: [] for k in "abc"}
    for k, log in events.items():
        st.register(
            Station(
                k, k, "", k, log.append, object(), True, relay_audio=True, duplex=k != "b" or modern
            )
        )
    sid = st.invite("a", "b", "a", radio=radio)

    def act(who, action, **kw):
        return st.action(who, who, sid, action, **kw)

    duplex = modern and not radio
    assert bool(events["b"][-1].get("duplex")) == duplex
    with pytest.raises(Problem):
        act("a", "audio", pcm=FRAME)
    act("b", "answer")
    assert bool(events["a"][-1].get("duplex")) == duplex
    act("a", "relay")
    assert act("a", "signal", signal={"candidate": {}}) is None
    act("a", "relay_ready")
    with pytest.raises(Problem):
        act("a", "audio", pcm=FRAME)
    act("b", "relay_ready")
    if not duplex:
        with pytest.raises(Problem):
            act("a", "audio", pcm=FRAME)
        assert act("a", "speak") == 1
        act("a", "audio", turn=1, pcm=FRAME)
    else:
        with pytest.raises(Problem):
            act("a", "speak")
        with pytest.raises(Problem):
            act("c", "audio", pcm=FRAME)
        with pytest.raises(Problem):
            act("a", "audio", pcm=FRAME, turn=1)
        with pytest.raises(Problem):
            act("a", "audio", pcm="!" * 1708)
        for _ in range(8):
            act("a", "audio", pcm=FRAME)
            act("b", "audio", pcm=FRAME)
        assert all(events[k][-1]["pcm"] == FRAME for k in "ab")
        assert not any("pcm" in e for e in events["c"])
        with pytest.raises(Problem, match="station_busy"):
            for _ in range(16):
                act("a", "audio", pcm=FRAME)
        act("b", "audio", pcm=FRAME)
    act("a", "hangup")
    with pytest.raises(Problem):
        act("b", "audio", pcm=FRAME)


@pytest.mark.parametrize("ref", ["open", "join"])
async def test_phone_answer_vs_radio_shortcut(hass, setup_roomcall, ref):
    st = hass.data["roomcall"].stations
    log = []
    for k in "ab":
        st.register(Station(k, k, "", k, log.append, object(), True, relay_audio=True, duplex=True))
    sid = st.invite("a", "b", "a")
    st.sessions[sid].update(
        members=("a", ""), recipient="b", ref="open", join="join", response="reply"
    )
    st.phones.claim(st.items["b"], ref)
    assert bool(log[-1].get("duplex")) == (ref == "open")
    st.action("b", "b", sid, "answer")
    assert bool(log[-1].get("duplex")) == (ref == "open")
    assert bool(log[-1].get("radio")) == (ref == "join")
    st.action("a", "a", sid, "hangup")


async def test_no_transport_switch_after_turn(hass, setup_roomcall):
    st = hass.data["roomcall"].stations
    for k in "ab":
        st.register(Station(k, k, "", k, lambda _: None, object(), True, relay_audio=True))
    sid = st.invite("a", "b", "a")
    st.action("b", "b", sid, "answer")
    st.action("a", "a", sid, "speak")
    with pytest.raises(Problem, match="station_busy"):
        st.action("a", "a", sid, "relay")
    st.close()
    assert not st.sessions and not st.items
