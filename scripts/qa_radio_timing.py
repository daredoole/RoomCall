"""Measure local press-to-decoded-tone time. Excludes real devices, HA and Wi-Fi.

Both endpoints run in the same Chromium tab. A generated tone replaces the mic,
and an analyser reads the far-end WebRTC audio stream before speaker playback.
Never treat this diagnostic as acoustic mouth-to-ear or push delivery latency.
"""

from statistics import median

from ha_screenshots import open_card
from playwright.sync_api import expect, sync_playwright

SOURCE = """{
  window.ctx = new AudioContext({latencyHint:"interactive"});
  navigator.mediaDevices.getUserMedia = async () => {
    await ctx.resume();
    const out = ctx.createMediaStreamDestination(), tone = ctx.createOscillator();
    tone.frequency.value = 820;
    tone.connect(out);
    tone.start();
    return out.stream;
  };
}"""

TIMING = """async () => {
  const [a,b] = [...document.querySelectorAll("roomcall-card")].map(el=>el.shadowRoot);
  const sleep = ms=>new Promise(r=>setTimeout(r,ms));
  const analyser = ctx.createAnalyser();
  analyser.fftSize=256;
  const src=ctx.createMediaStreamSource(b.querySelector(".direct audio").srcObject);
  const mute=ctx.createGain();
  mute.gain.value=0;
  src.connect(analyser).connect(mute).connect(ctx.destination);
  const mic = a.querySelector(".direct .mic"), samples = new Float32Array(analyser.fftSize);
  function audible(){
    analyser.getFloatTimeDomainData(samples);
    return samples.some(x=>Math.abs(x)>0.08);
  }
  const times=[];
  for(let i=0;i<20;i++){
    await sleep(300);
    if(audible()) throw Error("Signal detected before press");
    const start=performance.now();
    mic.dispatchEvent(new KeyboardEvent("keydown",{key:" "}));
    while(!audible()){
      if(performance.now()-start>2000) throw Error("No decoded tone");
      await sleep(3);
    }
    times.push(Math.round(performance.now()-start));
    await sleep(90);
    mic.dispatchEvent(new KeyboardEvent("keyup",{key:" "}));
  }
  await sleep(350);
  if(audible()) throw Error("Signal did not stop after release");
  return times;
}"""


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.add_init_script(SOURCE)
        open_card(page, "mobile", "dark", "&stations=2&legacy")
        first, second = page.locator("roomcall-card").all()
        for card in (first, second):
            card.locator(".open-call").click()
            card.locator(".phone-prefs input").first.check()
            card.get_by_role("button", name="Close", exact=True).click()
        first.locator(".open-call").click()
        first.locator(".direct .contact").click()
        second.locator(".direct .primary-action").click()
        expect(first.locator(".direct .mic")).to_be_visible(timeout=20000)
        times = page.evaluate(TIMING)
        second.locator(".direct .end").click()
        browser.close()
    print("Local synthetic press to decoded audio, ms", times)
    print("median", median(times), "p95", sorted(times)[18], "max", max(times))


if __name__ == "__main__":
    main()
