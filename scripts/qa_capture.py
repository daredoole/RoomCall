"""Check the production audio processor and capture lifecycle without physical devices."""

from ha_screenshots import ROOT, open_card
from playwright.sync_api import expect, sync_playwright
from qa_app_calls import check_walkie


def check_capture(browser):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    open_card(page, "mobile", "dark")
    card = page.locator("roomcall-card")
    expect(card.locator(".open-call")).to_have_count(1)
    source = (ROOT / "custom_components/roomcall/frontend/roomcall-card.js").read_text()
    worklet = source.split("const PCM_WORKLET = " + chr(96), 1)[1].split(chr(96), 1)[0]
    result = page.evaluate(
        """worklet => {
          const results = [];
          for(const rate of [44100,48000]) {
            const chunks = [];
            class Processor {
              constructor() { this.port = {postMessage: part => chunks.push(part)}; }
            }
            let Pcm;
            new Function("sampleRate","AudioWorkletProcessor","registerProcessor",worklet)(
              rate, Processor, (_, cls) => {Pcm=cls;}
            );
            for(const ms of [1,39,40,41,79,80,112,159]) {
              const pcm=new Pcm();
              chunks.length=0;
              for(let n=Math.round(rate*ms/1000);n>0;n-=128)
                pcm.process([[new Float32Array(Math.min(128,n)).fill(.25)]]);
              const before=chunks.length*640;
              pcm.port.onmessage({data:"finish"});
              pcm.port.onmessage({data:"finish"});
              if (pcm.process([[new Float32Array(128)]]) || chunks.pop()!==null)
                throw Error("Processor kept recording after release");
              const total=chunks.reduce((n,b)=>n+b.byteLength/2,0);
              if(Math.abs(total-ms*16)>1) throw Error([rate,ms,total]);
              results.push([rate,ms,before,total]);
            }
          }
          return results;
        }""",
        worklet.replace("$" + "{16000}", "16000"),
    )
    assert [48000, 112, 1280, 1792] in result
    print("PCM frame boundary cases", len(result), flush=True)
    card.evaluate("""async card => {
      const verify = (ok,message) => { if (!ok) throw Error(message); };
      const connection = card._hass.connection;
      const frames = [];
      let receive, release, stopped=0, unsubscribed=0, closed=0;
      const stream = () => ({ getTracks:()=>[{stop:()=>stopped++}] });
      navigator.mediaDevices.getUserMedia=async()=>stream();
      connection.socket = {send:frame=>frames.push(frame.length)};
      connection.subscribeMessage=async cb=>{receive=cb;return ()=>unsubscribed++};
      class Node {
        constructor(){
          this.gain={};
          this.port={close(){},postMessage(kind){
            verify(kind==="finish","unknown request");
            release=()=>{this.onmessage({data:new ArrayBuffer(1024)});this.onmessage({data:null})};
          }};
        }
        connect(other){ return other; }
      }
      window.AudioWorkletNode=Node;
      window.AudioContext=class {
        constructor(){this.audioWorklet={addModule:async()=>{}}}
        createMediaStreamSource(){return new Node()}
        createGain(){return new Node()}
        createAnalyser(){return {getByteTimeDomainData:b=>b.fill(200)}}
        close(){closed++}
      };
      const press = {preventDefault(){}};
      const start=async()=>{await card._start(press);await Promise.resolve()};
      for(const type of ["done","error"]) {
        await start();
        const old=receive;
        old({type});
        old({type});
        verify(!card._live && !card._stream && !card._ctx, type);
        await start();
        old({type:"error"});
        verify(card._stream && card._live,"stale callback stopped a new capture");
        card._stop({type:"pointercancel",preventDefault(){}});
        card._discardCapture();
      }
      verify(stopped===4 && closed===4 && unsubscribed===4,"resource leak");
      for(const late of [true,false]){
        frames.length=0;
        await start();
        const ready=()=>receive({type:"ready",handler_id:7});
        if(!late) ready();
        card._live.node.port.onmessage({data:new ArrayBuffer(1280)});
        card._stop(press);
        verify(!card._stream && card._ctx,"mic should be off before flush");
        release();
        if(late) ready();
        ready();
        verify(frames.join()==="1281,1025,1","truncated or duplicate end frame");
        receive({type:"done"});
      }
      await start();
      Object.defineProperty(document,"hidden",{value:true,configurable:true});
      document.dispatchEvent(new Event("visibilitychange"));
      verify(!card._stream && !card._ctx && !card._live,"hidden page retained capture");
      delete document.hidden;
      let allow;
      navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>allow=resolve);
      const pending=card._start(press);
      card._stop(press);
      allow(stream());
      await pending;
      verify(stopped===8 && closed===7,"late stream retained");
      navigator.mediaDevices.getUserMedia=async()=>stream();
      let offline;
      connection.addEventListener=(_,fn)=>{offline=fn};
      connection.removeEventListener=()=>{offline=null};
      await start();
      offline();
      verify(!card._live && !offline && stopped===9 && closed===8,"offline leak");
      await start();
      connection.socket.send=()=>{throw Error("socket closed")};
      receive({type:"ready",handler_id:2});
      card._live.node.port.onmessage({data:new ArrayBuffer(1280)});
      verify(!card._live && stopped===10 && closed===9,"send failure leak");
      card._history=[{id:"old"}];
      let resolve;
      card._hass.callApi=()=>new Promise(done=>resolve=done);
      const reading=card._loadHistory();
      card._clearHistory();
      resolve({calls:[{id:"late"}]});
      await reading;
      verify(!card._history.length,"stale history response");
    }""")
    # Restore the normal subscription harness before testing a wall station.
    page.reload()
    card.get_by_role("button", name="Settings", exact=True).click()
    card.get_by_role("tab", name="Room stations", exact=True).click()
    card.get_by_role("button", name="Enable this station", exact=True).click()
    page.wait_for_function("ROOMCALL_HARNESS.stations.size===1")
    card.get_by_role("button", name="Close", exact=True).click()
    card.evaluate("""async card => {
      const client=card._communication.station;
      let allow, stopped=0;
      const calls=[];
      client.command=async action=>calls.push(action);
      navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>allow=resolve);
      await client.event({type:"incoming", id:"first", from:"Test"});
      client.panel.firstChild.click();
      await Promise.resolve();
      await client.hangup();
      await client.event({type:"incoming", id:"second", from:"Other"});
      allow({getTracks:()=>[{stop:()=>stopped++}]});
      await new Promise(resolve=>setTimeout(resolve,10));
      await client.event({type:"ended",id:"first"});
      if(stopped!==1 || calls.includes("answer") || client.stream ||
         client.peer || client.session!=="second") throw Error("Late station capture");
      await client.hangup();
      await client.hangup();
    }""")
    assert not errors, errors
    page.close()
    print(
        "Live cleanup, late station permission, ordered flush and stale history checks passed.",
        flush=True,
    )


if __name__ == "__main__":
    with sync_playwright() as playwright:
        for engine in (playwright.chromium, playwright.webkit):
            browser = engine.launch()
            print(engine.name, browser.version)
            check_capture(browser)
            if engine.name == "webkit":
                errors = []
                check_walkie(browser, errors)
                assert not errors, errors
                print("WebKit walkie-talkie with synthetic microphone passed.")
            browser.close()
