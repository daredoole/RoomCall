"""Local control delay, crossed requests, packet preference and invite loading checks."""

from statistics import median

from ha_screenshots import open_card
from playwright.sync_api import expect, sync_playwright
from qa_radio_timing import SOURCE

async_turns = """async count => {
  const sleep = ms => new Promise(f => setTimeout(f,ms));
  const cards = [...document.querySelectorAll("roomcall-card")];
  const keys = cards.map(c=>c.shadowRoot.querySelector(".direct .mic"));
  const key = (i,down) => keys[i].dispatchEvent(
    new KeyboardEvent(down?"keydown":"keyup",{key:" "}));
  const tracks = () => window.peers.flatMap(p=>p.getSenders().map(s=>s.track));
  const assert = (ok,why) => { if(!ok) throw Error(why); };
  const wait = async fn => {
    for(let j=0;j<120;j++){ if(fn())return; await sleep(5); }
    throw Error("Expected turn state missing");
  };
  const sending = i => keys[i].dataset.live==="true";
  let grants=0, requestDelay=40;
  for(const card of cards) {
    const base=card._hass.callWS;
    card._hass.callWS=async function(msg) {
      if(["speak","release"].includes(msg.action)) await sleep(requestDelay);
      const result=await base.call(this,msg);
      if(msg.action==="speak") grants++;
      return result;
    };
  }
  const wins=[0,0];
  for(let i=0;i<2;i++){
    for(let j=0;j<count;j++){
      key(i,true);
      assert(!tracks().some(t=>t.enabled),"open before grant");
      await wait(()=>sending(i));
      assert(tracks().filter(t=>t.enabled).length===1 && keys[1-i].disabled,"overlap");
      if(!i) assert(!cards[1].shadowRoot.querySelector(".direct audio").muted,"playback blocked");
      key(i,false);
      assert(!tracks().some(t=>t.enabled),"still sending after release");
      await sleep([10,40,80,200][j%4]);
      wins[i]++;
    }
    await wait(()=>!keys[1-i].disabled);
  }
  assert(cards[1].shadowRoot.querySelector(".direct audio").muted,"playback gate");
  assert(cards[1].shadowRoot.querySelector(".turn-times").textContent.includes("ms"),"timings");
  key(0,true);
  key(0,false);
  await sleep(110);
  assert(!tracks().some(t=>t.enabled),"cancelled hold transmitted");
  key(0,true);
  key(1,true);
  await wait(()=>sending(0)||sending(1));
  assert(tracks().filter(t=>t.enabled).length===1,"simultaneous transmission");
  key(0,false);
  key(1,false);
  await sleep(110);
  assert(ROOMCALL_HARNESS.sessions.size===1 && !tracks().some(t=>t.enabled),"contention failed");
  // A new hold withdrawn while queued behind an old release cannot start later.
  key(1,true);
  await wait(()=>sending(1));
  key(1,false);
  const before=grants;
  key(1,true);
  key(1,false);
  await sleep(110);
  assert(grants===before && !tracks().some(t=>t.enabled),"replayed hold");
  return wins;
}"""


def check_turns(browser, count=4):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script(SOURCE)
    page.add_init_script("""{
      window.peers=[];
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){
        if(!this.attempted){
          this.attempted=true;
          return Promise.reject(new Error("Test autoplay block"));
        }
        return play.call(this);
      };
      window.RTCPeerConnection=class extends RTCPeerConnection {
        constructor(opts){super(opts);peers.push(this)}
      };
    }""")
    open_card(page, "mobile", "dark", "&stations=2&legacy")
    a, b = page.locator("roomcall-card").all()
    for card in (a, b):
        card.locator(".open-call").click()
        card.locator(".phone-prefs input").first.check()
        opts = card.locator(".phone-prefs details")
        opts.locator("summary").click()
        for control in opts.locator("input").all():
            control.check()
        card.get_by_role("button", name="Close", exact=True).click()
    a.locator(".open-call").click()
    a.locator(".direct .contact").click()
    b.locator(".direct .primary-action").click()
    for card in (a, b):
        expect(card.locator(".direct .mic")).to_be_visible(timeout=20000)
    play = b.locator(".direct .play-audio")
    expect(play).to_be_visible()
    play.click()
    expect(play).to_be_hidden()
    assert page.evaluate("peers.every(p=>p.remoteDescription.sdp.includes('a=ptime:10'))")
    print("Successful holds per direction", page.evaluate(async_turns, count), flush=True)
    # Hide the app during a delayed grant. No further track may become live.
    page.evaluate("""async () => {
      const mic=document.querySelector("roomcall-card").shadowRoot.querySelector(".direct .mic");
      mic.dispatchEvent(new KeyboardEvent("keydown",{key:" "}));
      Object.defineProperty(document,"hidden",{value:true,configurable:true});
      document.dispatchEvent(new Event("visibilitychange"));
      await new Promise(f=>setTimeout(f,120));
    }""")
    assert page.evaluate("ROOMCALL_HARNESS.stations.size===0 && ROOMCALL_HARNESS.sessions.size===0")
    assert page.evaluate("peers.every(p=>p.connectionState==='closed')")
    assert not errors, errors
    page.close()


# Cold card mount inside an existing dashboard, with controlled delays on
# the two independent API reads. The notification transport is simulated.
def check_invite_load(browser, repeats=2):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    open_card(page, "mobile", "dark")
    times = {True: [], False: []}
    for trial in range(repeats):
        for fast in (bool(trial % 2), not bool(trial % 2)):
            result = page.evaluate(
                """async fast=>{
              const ha=ROOMCALL_HARNESS.hass, starts={};
              const id="sample-a", title="Intercom", room="kitchen";
              history.replaceState({}, "", "?roomcall_invite=abcdefghijklmnopqrstuvwx");
              localStorage.setItem(JSON.stringify(["roomcall",id,location.pathname,title,room])+"calls","yes");
              document.querySelector("roomcall-card").remove();
              const fresh=document.createElement("roomcall-card");
              fresh.setConfig({title,room,fast_invites:fast});
              const start=performance.now();
              fresh.hass={...ha,callApi:async function(method,path,body){
                const k=path.split("?")[0].split("/")[1];
                if(["locale","rooms"].includes(k)){
                  starts[k]=performance.now()-start;
                  await new Promise(r=>setTimeout(r,75));
                }
                return ha.callApi(method,path,body);
              },callWS:async function(msg){
                if(msg.action==="claim"){
                  const s=ROOMCALL_HARNESS.stations.get(msg.station_id);
                  s.cb({type:"incoming",id:"fixture",from:"Alice"});
                  return {};
                }
                return ha.callWS(msg);
              }};
              document.querySelector("main").append(fresh);
              const selector = "dialog.direct[open] .primary-action:not([hidden])";
              while(!fresh.shadowRoot.querySelector(selector)){
                if(performance.now()-start>2500)throw Error("Invite unavailable");
                await new Promise(r=>setTimeout(r,3));
              }
              return {elapsed:Math.round(performance.now()-start),starts};
            }""",
                fast,
            )
            starts = result["starts"]
            assert (abs(starts["locale"] - starts["rooms"]) < 65) == fast, result
            times[fast].append(result["elapsed"])
    page.close()
    for mode, values in times.items():
        print("Parallel" if mode else "Sequential", values, "median", median(values), flush=True)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        check_invite_load(browser, 20)
        check_turns(browser, 100)
        browser.close()
