"""Exercise the shipped card with fake microphones and two authenticated user fixtures."""

from ha_screenshots import ORIGIN, open_card
from playwright.sync_api import expect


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
    first.locator("textarea").fill("Keep me")
    first.locator(simple).click()
    for width in (240, 320, 390, 600):
        page.set_viewport_size({"width": width, "height": 844})
        assert first.evaluate(
            """c=>{const el=c.shadowRoot.querySelector('ha-card');
            return el.scrollWidth <= el.clientWidth+1}"""
        )
    first.locator(advanced).click()
    expect(first.locator("textarea")).to_have_value("Keep me")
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
    assert page.evaluate("appTracks.length === 2 && appTracks.every(t=>!t.enabled)")
    for caller, receiver in ((first, second), (second, first)):
        mic = caller.locator(".direct .mic")
        # Both simulated phones share a document. The first dialog is
        # underneath the second modal, so exercise its keyboard handler.
        if caller is first:
            mic.dispatch_event("keydown", {"key": " "})
        else:
            mic.hover()
            page.mouse.down()
        expect(mic).to_have_attribute("data-live", "true")
        expect(receiver.locator(".direct .mic")).to_be_disabled()
        assert page.evaluate("appTracks.filter(t=>t.enabled).length") == 1
        if caller is first:
            mic.dispatch_event("keyup", {"key": " "})
        else:
            page.mouse.up()
        expect(mic).to_have_attribute("data-live", "false")
        expect(receiver.locator(".direct .mic")).to_be_enabled()
        assert page.evaluate("appTracks.every(t=>!t.enabled)")
    second.locator(".direct .end").click()
    expect(cards.locator("audio")).to_have_count(0)
    assert page.evaluate("appTracks.every(t=>t.readyState==='ended')")
    assert page.evaluate("ROOMCALL_HARNESS.sessions.size") == 0
    first.locator(".quiet").click()
    expect(first.locator(".target")).to_have_count(0)
    assert page.evaluate("ROOMCALL_HARNESS.stations.size") == 1
    context.close()
