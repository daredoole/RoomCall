"""Exercise the shipped card with fake microphones and two authenticated user fixtures."""

from ha_screenshots import ORIGIN, OUT, open_card
from playwright.sync_api import expect


def check_walkie(browser, errors):
    """Two foreground cards. Negotiate once, capture only while held."""
    context = browser.new_context(viewport={"width": 390, "height": 844})
    synthetic = browser.browser_type.name == "webkit"
    if not synthetic:
        context.grant_permissions(["microphone"], origin=ORIGIN)
    page = context.new_page()
    page.set_default_timeout(8000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    # WebKit's test shell has no fake input device. Substitute a tone at
    # the capture boundary and keep the actual peer and sender APIs.
    capture = (
        """Object.defineProperty(navigator,'mediaDevices',{value:{},configurable:true});
      const acquire=async()=>{
        const ctx=new AudioContext(),tone=ctx.createOscillator();
        const dest=ctx.createMediaStreamDestination();
        tone.connect(dest);tone.start();ctx.resume();
        return dest.stream;
      };"""
        if synthetic
        else "const acquire=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);"
    )
    page.add_init_script(
        """{
      window.tracks=[];
      window.peers=[];
      window.RTCPeerConnection=class extends RTCPeerConnection {
        constructor(...args){super(...args);peers.push(this);}
      };
      MOCK_CAPTURE
      navigator.mediaDevices.getUserMedia=async options=>{
        const stream=await acquire(options);
        tracks.push(...stream.getTracks());
        if(window.waitForPermission)await new Promise(resolve=>window.allow=resolve);
        return stream;
      };
    }""".replace("MOCK_CAPTURE", capture)
    )
    open_card(page, "mobile", "dark", "&stations=2")
    cards = page.locator("roomcall-card")
    first, second = cards.first, cards.nth(1)
    for card in (first, second):
        card.locator('[data-view="simple"]').click()
        card.locator('[data-kind="radio"]').click()
        card.locator(".quick-talk").click()
        card.locator(".phone-prefs input").first.check()
        card.get_by_role("button", name="Close", exact=True).click()
    for card in (first, second):
        expect(card.locator(".quick-talk")).to_be_disabled()
    first.locator(".target").click()
    if not synthetic:
        first.screenshot(path=OUT / "ha-walkie-pick.png")
    first.locator(".quick-talk").click()
    expect(first.locator(".direct")).to_contain_text("Waiting for them")
    expect(second.locator(".radio-invite")).to_be_visible()
    assert page.evaluate("!tracks.length && !ROOMCALL_HARNESS.sessions.size")
    first.locator(".direct .end").click()
    expect(second.locator(".radio-invite")).to_be_hidden()
    first.locator(".quick-talk").click()
    # The harness renders both phone dialogs in a single tab.
    second.locator(".radio-invite").dispatch_event("click")
    second.locator(".quick-talk").dispatch_event("click")
    for card in (first, second):
        expect(card.locator(".direct .mic")).to_be_visible(timeout=15000)
        expect(card.locator(".direct .primary-action")).to_be_hidden()
        expect(card.locator(".direct audio")).to_have_count(1)
    assert page.evaluate("tracks.length===0")
    for caller, listener in [(first, second), (second, first)]:
        mic = caller.locator(".direct .mic")
        mic.dispatch_event("keydown", {"key": " "})
        expect(mic).to_have_attribute("data-live", "true")
        expect(listener.locator(".direct .mic")).to_be_disabled()
        assert page.evaluate("tracks.filter(t=>t.readyState==='live'&&t.enabled).length===1")
        page.wait_for_function(
            """async synthetic=>{
            const receiver=peers.find(p=>!p.getSenders()[0].track);
            return receiver && [...(await receiver.getStats()).values()].some(s=>
              s.type==="inbound-rtp" && s.kind==="audio" && s.packetsReceived>0 &&
              (s.totalAudioEnergy>0 || (synthetic && s.totalAudioEnergy==null)));
        }""",
            arg=synthetic,
        )
        mic.dispatch_event("keyup", {"key": " "})
        expect(listener.locator(".direct .mic")).to_be_enabled()
        assert page.evaluate("tracks.every(t=>t.readyState==='ended')")
    page.evaluate("window.waitForPermission=true")
    mic.dispatch_event("keydown", {"key": " "})
    page.wait_for_function("window.allow!==undefined")
    mic.dispatch_event("keyup", {"key": " "})
    page.evaluate("allow()")
    page.wait_for_function("tracks.every(t=>t.readyState==='ended')")
    assert page.evaluate("![...ROOMCALL_HARNESS.sessions.values()][0].speaker")
    first.locator(".direct .end").dispatch_event("click")
    expect(cards.locator("audio")).to_have_count(0)
    assert page.evaluate("!ROOMCALL_HARNESS.sessions.size")
    context.close()


def check_views_and_calls(browser, errors):
    context = browser.new_context(viewport={"width": 390, "height": 844})
    context.grant_permissions(["microphone"], origin=ORIGIN)
    page = context.new_page()
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(8000)
    page.add_init_script("""{
        window.appTracks = [];
        const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
        navigator.mediaDevices.getUserMedia = async constraints => {
            const stream = await open(constraints);
            window.appTracks.push(...stream.getAudioTracks());
            return stream;
        };
    }""")
    open_card(page, "mobile", "dark", "&stations=2")
    cards = page.locator("roomcall-card")
    first, second = cards.first, cards.nth(1)
    simple = '[data-view="simple"]'
    advanced = '[data-view="advanced"]'
    first.locator('[data-mode="type"]').click()
    first.get_by_role("textbox", name="Message", exact=True, include_hidden=True).fill("Keep me")
    first.locator(simple).click()
    for width in (240, 320, 390, 600):
        page.set_viewport_size({"width": width, "height": 844})
        assert first.evaluate(
            """c=>{const el=c.shadowRoot.querySelector('ha-card');
            return el.scrollWidth <= el.clientWidth+1}"""
        )
    first.locator(advanced).click()
    expect(
        first.get_by_role("textbox", name="Message", exact=True, include_hidden=True)
    ).to_have_value("Keep me")
    first.locator(simple).click()
    page.reload()
    expect(first.locator(".quick")).to_be_visible()
    expect(second.locator(".quick")).to_be_hidden()
    first.locator(".target").filter(has_text="Office").click()
    first.locator(".quick-talk").hover()
    page.mouse.down()
    page.wait_for_function("ROOMCALL_HARNESS.requests.some(m=>m.type==='roomcall/live')")
    page.mouse.up()
    assert (
        page.evaluate("ROOMCALL_HARNESS.requests.find(m=>m.type==='roomcall/live').target")
        == "office"
    )
    page.wait_for_timeout(800)
    first.locator(advanced).click()
    page.reload()
    expect(first.locator(".quick")).to_be_hidden()
    assert page.evaluate("ROOMCALL_HARNESS.stations.size") == 0
    for card in (first, second):
        card.locator(".open-call").click()
        card.locator(".phone-prefs input").first.check()
        card.get_by_role("button", name="Close", exact=True).click()
    first.locator(simple).click()
    first.locator("[data-kind=people]").click()
    expect(first.locator(".target span")).to_have_text("Bob")
    page.evaluate("""() => {
        const [a,b]=ROOMCALL_HARNESS.stations.values();
        a.cb({type:"contacts", contacts:[{id:"other",name:"Carol"}]});
    }""")
    expect(first.locator(".quick-talk")).to_be_disabled()
    expect(first.locator(".direction")).to_contain_text("Choose who to call")
    page.evaluate("""() => {
        const [a,b]=ROOMCALL_HARNESS.stations.values();
        a.cb({type:"contacts", contacts:[{id:b.id,name:b.name}]});
    }""")
    expect(first.locator(".quick-talk")).to_be_disabled()
    first.locator(".target").filter(has_text="Bob").click()
    first.locator(".quick-talk").click()
    expect(second.locator(".direct .primary-action")).to_be_visible()
    assert page.evaluate(
        "[...document.querySelectorAll('roomcall-card')].every(c=>!c.shadowRoot.querySelector('audio'))"
    )
    assert page.evaluate("appTracks.length") == 0
    second.locator(".direct .primary-action").click()
    for card in (first, second):
        expect(card.locator(".direct .mic")).to_be_visible(timeout=20000)
        expect(card.locator(".direct audio")).to_have_count(1)
    assert page.evaluate("appTracks.length === 2 && appTracks.every(t=>t.enabled)")
    for caller, receiver in ((first, second), (second, first)):
        mic = caller.locator(".direct .mic")
        expect(mic).to_have_text("Mute")
        # The two test dialogs share a page, so the first is behind the second.
        mic.dispatch_event("click")
        expect(mic).to_have_text("Unmute")
        expect(receiver.locator(".direct .mic")).to_have_text("Mute")
        assert page.evaluate("appTracks.filter(t=>t.enabled).length") == 1
        mic.dispatch_event("click")
        assert page.evaluate("appTracks.every(t=>t.enabled)")
    second.locator(".direct .end").click()
    expect(cards.locator("audio")).to_have_count(0)
    assert page.evaluate("appTracks.every(t=>t.readyState==='ended')")
    assert page.evaluate("ROOMCALL_HARNESS.sessions.size") == 0
    # Recipient opts into phone invitations, closes their card, and follows a simulated push.
    second.get_by_role("button", name="Settings", exact=True).click()
    dialog = second.get_by_role("dialog", name="Settings", exact=True)
    dialog.get_by_role("tab", name="App calls", exact=True).click()
    prefs = second.locator(".phone-prefs")
    prefs.get_by_role("button", name="Add phone").click()
    prefs.get_by_role("radio", name="Bob\u2019s phone").check()
    expect(prefs.locator(".save-phone")).to_be_enabled()
    prefs.get_by_label("Alice").check()
    for width in (240, 320, 390):
        page.set_viewport_size({"width": width, "height": 844})
        assert prefs.evaluate("x => x.scrollWidth <= x.clientWidth + 1")
        assert prefs.locator(".invite-body").evaluate("x => x.scrollWidth <= x.clientWidth + 1")
    prefs.locator(".save-phone").scroll_into_view_if_needed()
    page.screenshot(path=OUT / "ha-phone-settings.png")
    prefs.locator(".save-phone").click()
    expect(prefs).to_contain_text("Invitation settings saved")
    expect(prefs.locator(".invite-summary")).to_contain_text("Bob\u2019s phone")
    second.get_by_role("button", name="Close", exact=True).click()
    second.evaluate("card=>{window.oldCard=card;card.remove()}")
    # Offline invitations use a different endpoint. Require explicit selection.
    expect(first.locator(".quick-talk")).to_be_disabled()
    first.locator(".target").filter(has_text="Bob").click()
    expect(first.locator(".quick-talk")).to_contain_text("Invite")
    first.scroll_into_view_if_needed()
    page.screenshot(path=OUT / "ha-phone-invite.png")
    first.locator(".quick-talk").click()
    expect(first.locator(".direct")).to_contain_text("Waiting for")
    page.evaluate("""() => {
        history.pushState({}, "", window.inviteLink);
        const fresh=document.createElement("roomcall-card");
        fresh.setConfig({title:"Basement",room:"basement",default_room:"basement"});
        fresh.hass=oldCard._hass;
        document.querySelector("main").append(fresh);
    }""")
    expect(second.locator(".direct")).to_contain_text("Incoming call")
    expect(second.locator(".direct h3")).to_have_text("Alice")
    expect(second.locator(".direct .end")).to_contain_text("Decline")
    page.screenshot(path=OUT / "ha-phone-answer.png")
    assert page.evaluate("appTracks.length===2 && appTracks.every(t=>t.readyState==='ended')")
    second.locator(".direct .primary-action").click()
    for card in (first, second):
        expect(card.locator(".direct .mic")).to_be_visible(timeout=20000)
    expect(second.locator(".quality")).to_contain_text("OPUS", timeout=10000)
    print("Negotiated", second.locator(".quality").inner_text())
    page.screenshot(path=OUT / "ha-phone-ready.png")
    assert page.evaluate("appTracks.filter(t=>t.readyState==='live'&&t.enabled).length===2")
    second.locator(".direct .mic").click()
    expect(second.locator(".direct .mic")).to_have_text("Unmute")
    assert page.evaluate("appTracks.filter(t=>t.readyState==='live'&&t.enabled).length===1")
    second.locator(".direct .mic").press("Enter")
    expect(second.locator(".direct .mic")).to_have_text("Mute")
    second.locator(".direct .end").click()
    assert page.evaluate("appTracks.every(t=>t.readyState==='ended')")
    page.evaluate("""() => {
        history.pushState({}, "", "?roomcall_invite=abcdefghijklmnopqrstuvwx");
        window.dispatchEvent(new Event("location-changed"));
    }""")
    expect(second.locator(".direct")).to_contain_text("no longer available")
    assert page.evaluate("appTracks.length===4")
    second.locator(".direct .end").click()
    first.locator(".direct .end").click()
    second.evaluate("card=>card.remove()")
    for reason in ("declined", "replied"):
        first.locator(".target").click()
        first.locator(".quick-talk").click()
        page.evaluate(
            """reason=>{
          const [[id,s]]=ROOMCALL_HARNESS.sessions;
          if(reason==='replied')s.caller.cb({type:'reply',id,text:'<i>On my way</i>'});
          ROOMCALL_HARNESS.sessions.delete(id);
          s.caller.cb({type:'ended',id,reason});
        }""",
            reason,
        )
        expected = "Invitation declined." if reason == "declined" else "<i>On my way</i>"
        expect(first.locator(".direct [role=status]")).to_have_text(expected)
        first.locator(".direct .end").click()
    first.locator(".target").click()
    first.locator(".quick-talk").click()
    page.evaluate("""()=>{
        history.pushState({}, "", window.joinLink);
        document.querySelector("main").append(oldCard);
    }""")
    for card in (first, second):
        expect(card.locator(".direct .mic")).to_be_visible(timeout=15000)
        expect(card.locator(".direct h2")).to_have_text("Walkie-Talkie")
    assert page.evaluate("appTracks.length===4")
    second.locator(".direct .end").dispatch_event("click")
    first.locator(".quiet").click()
    expect(first.locator(".target")).to_have_count(0)
    assert page.evaluate("ROOMCALL_HARNESS.stations.size") == 1
    context.close()
