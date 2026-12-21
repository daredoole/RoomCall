"""Exercise settings with simulated Home Assistant users, phones and presence."""

from ha_screenshots import open_card
from playwright.sync_api import expect


def check_settings(browser, errors) -> None:
    for width, height, appearance, scheme in (
        (240, 520, "home-assistant", "light"),
        (390, 844, "glass", "dark"),
        (600, 480, "material", "light"),
        (1080, 740, "glass", "light"),
    ):
        page = browser.new_page(viewport={"width": width, "height": height})
        page.set_default_timeout(6000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        open_card(page, "mobile", scheme, f"&appearance={appearance}&voicemail=on&discovery=tv")
        card = page.locator("roomcall-card")
        card.get_by_role("button", name="Settings", exact=True).click()
        dialog = card.locator("dialog.rc-settings")
        nav = dialog.get_by_role("tablist")
        expect(nav.get_by_role("tab")).to_have_count(6)
        nav.get_by_role("tab").first.focus()
        page.keyboard.press("ArrowDown")
        expect(nav.locator('[data-panel="app_calls"]')).to_be_focused()
        for key in ("setup", "phone", "stations", "voicemail", "shortcuts", "app_calls"):
            tab = nav.locator(f'[data-panel="{key}"]')
            tab.click()
            expect(dialog.get_by_role("tabpanel")).to_have_count(1)
            if key == "setup":
                search = dialog.get_by_role("searchbox")
                search.fill("kitchen")
                expect(dialog.locator(".speaker-choice:visible")).to_have_count(1)
                expect(dialog.locator(".speaker-choice:visible")).to_contain_text("Kitchen")
                search.fill("no such room")
                expect(dialog.locator(".speaker-choice:visible")).to_have_count(0)
                search.fill("")
                expect(dialog.locator(".speaker-choice:visible")).to_have_count(7)
            assert dialog.locator(".settings-body").evaluate("""el => {
                el.scrollTop = el.scrollHeight;
                const box = el.getBoundingClientRect();
                return el.clientWidth >= el.scrollWidth - 1 && box.bottom <= innerHeight + 1 &&
                    el.clientHeight > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
            }"""), (width, key)
            if width < 701 and key != "app_calls":
                dialog.locator(".settings-back").click()
                expect(tab).to_be_focused()
        if width == 390:
            check_invitations(page, dialog)
        page.keyboard.press("Escape")
        expect(dialog).to_be_hidden()
        page.close()


def check_invitations(page, dialog) -> None:
    """Never grant a newly offline, ambiguous or stale caller entry."""
    page.evaluate("""() => {
        const h = ROOMCALL_HARNESS, call = h.hass.callWS.bind(h.hass);
        window.saved = [];
        h.hass.callWS = async msg => {
            if (msg.type !== 'roomcall/phone') return call(msg);
            if (msg.action === 'save') {
                if (window.conflict) throw {code:'configuration_conflict'};
                saved.push(msg);
            }
            const response = await call(msg);
            if (window.empty) response.devices = [];
            return response;
        };
        window.present = names => {
            const list = names.map((name, index) => ({name,id:'contact'+index}));
            [...h.stations.values()][0].cb({type:'contacts',contacts:list,invitable:list});
        };
    }""")
    manage = dialog.locator(".manage-phone")
    manage.click()
    sheet = dialog.locator(".invite-sheet")
    save = sheet.locator(".save-phone")
    sheet.locator(".invite-enable").click()
    page.wait_for_function("ROOMCALL_HARNESS.stations.size > 0")
    sheet.get_by_role("radio", name="Work phone").check()
    page.evaluate("present(['Alex', 'Alex'])")
    expect(sheet.get_by_role("checkbox").first).to_be_disabled()
    page.evaluate("present(['Alex'])")
    person = sheet.get_by_role("checkbox", name="Alex")
    person.check()
    expect(save).to_be_enabled()
    page.evaluate("present([])")
    expect(person).to_be_checked()
    expect(save).to_be_disabled()
    page.evaluate("present(['Alex'])")
    expect(save).to_be_enabled()
    expect(sheet.locator(".invite-footer [role=status]")).to_be_empty()
    page.evaluate("window.conflict=true")
    save.click()
    expect(sheet.locator(".invite-footer [role=status]")).to_contain_text("Settings changed")
    expect(save).to_be_disabled()
    page.evaluate("window.conflict=false; window.empty=true")
    sheet.locator(".invite-refresh").click()
    expect(sheet).to_contain_text("No phone found")
    expect(save).to_be_disabled()
    page.evaluate("window.empty=false")
    sheet.locator(".invite-refresh").click()
    sheet.get_by_role("radio", name="Work phone").check()
    person.check()
    page.evaluate("""ROOMCALL_HARNESS.stations.set('contact0',{name:'Alex',id:'contact0',
        cb:()=>{}}); void 0""")
    save.click()
    expect(sheet).to_be_hidden()
    expect(manage).to_have_text("Manage invitations")
    manage.click()
    sheet.locator(".invite-remove").click()
    sheet.locator(".invite-back").click()
    assert page.evaluate("saved.length") == 1
    sheet.locator(".invite-remove").click()
    sheet.locator(".confirm-remove").click()
    expect(manage).to_have_text("Add phone")
    assert page.evaluate("saved.map(msg=>[msg.device,msg.allowed])") == [
        ["other-phone", ["contact0"]],
        ["", []],
    ]
