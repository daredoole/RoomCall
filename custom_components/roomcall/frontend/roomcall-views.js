// The full composer stays mounted while the dial is open. Never infer an app
// contact from a person entity, an area, or the room station directory.
const styles = `
 .view-bar[hidden],.quick[hidden],:host(:not([quick])) .quick-tools,
 :host([quick]) ha-card>.head,:host([quick]) ha-card>.workspace,:host([quick]) ha-card>.history{display:none!important}
 :host([quick]) ha-card{gap:12px!important;padding:16px!important}
 .view-bar,.quick-tools,.kind,.view-switch{display:flex;align-items:center}
 .view-bar{gap:5px;flex-wrap:wrap;justify-content:space-between}
 .quick-tools{margin-inline-start:auto;gap:3px}
 .view-bar button,.quick button{font:inherit;font-weight:600;color:inherit;cursor:pointer;border:0;background:none;
   border-radius:12px;min-height:44px;min-width:44px;padding:0 12px;font-size:.9rem;overflow-wrap:anywhere}
 .view-switch,.kind{background:var(--rc-surface-strong,var(--primary-background-color));border:1px solid var(--divider-color);
   border-radius:15px;padding:3px;gap:3px}
 .view-switch{max-width:100%;box-sizing:border-box}
 .view-switch button{font-size:.835rem}
 .view-switch [aria-pressed=true],.kind [aria-pressed=true]{
   color:var(--rc-on-seg,var(--text-primary-color));background:var(--rc-seg-on,var(--primary-color));box-shadow:0 1px 5px #12264024}
 .quick-tools button{display:grid;place-items:center;padding:0;--mdc-icon-size:21px}
 .quick-tools [aria-pressed=true]{color:var(--rc-on-selected,var(--text-primary-color));background:var(--rc-selected,var(--primary-color))}
 .quick{display:grid;gap:22px}
 .kind button{flex:1}
 .pick-side,.talk-side{min-width:0}
 .targets{position:relative;display:flex;gap:8px;margin-top:10px;overflow:auto;padding:4px;scrollbar-width:thin}
 .quick .target{scroll-snap-align:start;display:grid;flex:1 0 104px;padding:10px 4px;gap:6px;justify-items:center;align-content:start;
   font-size:.94rem;border:1px solid transparent;line-height:1.2}
 .quick .target[aria-pressed=true]{border-color:var(--primary-color);background:color-mix(in srgb,var(--primary-color) 11%, transparent)}
 .quick .avatar{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;
   background:color-mix(in srgb,var(--tint) 21%,var(--card-background-color));font-size:1.07rem;--mdc-icon-size:21px}
 .target small,.direction,.footnote{color:var(--secondary-text-color);font-size:.84rem;font-weight:450;line-height:1.4}
 .target small{font-size:.75rem}
 .talk-side{text-align:center;align-self:center}
 .talk-side h2{font-size:1.85rem;line-height:1.15;margin:0 0 5px;letter-spacing:-.03em;overflow-wrap:anywhere}
 .dial{position:relative;width:min(100%,265px,36dvh);min-width:min(100%,185px);margin:12px auto;aspect-ratio:1;display:grid;place-items:center}
 .dial svg{position:absolute;inset:0;width:100%;height:100%;stroke:var(--secondary-text-color);stroke-width:1.5;stroke-linecap:round;
   opacity:.55;pointer-events:none}
 .quick .quick-talk{width:78%;aspect-ratio:1;display:grid;justify-items:center;align-content:center;gap:9px;
   position:relative;touch-action:none;user-select:none;-webkit-touch-callout:none;font-weight:650;font-size:1rem;
   border-radius:50%;background:var(--rc-orb,var(--primary-color));color:var(--text-primary-color);--mdc-icon-size:44px;
   box-shadow:0 0 0 5px var(--card-background-color),0 0 0 7px var(--divider-color),0 10px 28px var(--rc-orb-glow,#0002),inset 0 -5px 12px #0002}
 .quick .quick-talk[data-live=true]{background:var(--rc-success,#14713f);color:var(--rc-on-success,white)}
 .view-bar button:hover,.quick .target:hover,.kind button:hover{outline:1px solid var(--primary-color)}
 .view-bar button:focus-visible,.quick button:focus-visible{outline:3px solid var(--primary-color);outline-offset:1px}
 @container roomcall (max-width:322px){
  :host([quick]) ha-card{padding:10px!important}
  .view-switch button{padding-inline:7px}
  .quick-tools{gap:0}
  .quick{gap:12px}
  .quick .target{flex-basis:100px;padding:7px 3px}
 }
 @container roomcall (min-width:545px){
  .quick{grid-template-columns:minmax(215px,35%) 1fr;gap:18px}
  .pick-side{border-inline-end:1px solid var(--divider-color);padding-inline-end:16px}
  .targets{display:grid;max-height:375px;overflow:auto}
  .quick .target{grid-template-columns:44px 1fr;grid-template-rows:auto auto;text-align:start;justify-items:start;align-items:center;padding:12px}
  .target .avatar{grid-row:span 2}
  .talk-side{padding:18px 0}
  .talk-side h2{font-size:2.15rem}
 }
 @media(max-height:480px){
  .quick{gap:10px}
  .dial{margin:9px auto;min-width:min(100%,148px);width:min(100%,45dvh)}
  .quick .quick-talk{--mdc-icon-size:31px;font-size:.91rem}
  .talk-side{padding:0}
  .talk-side h2{font-size:1.45rem}
  .targets{max-height:165px}
 }

 .communication nav[data-toolbar].has-call {grid-template-columns:repeat(4,minmax(44px,1fr)) 44px}
 .communication .open-call{font-weight:650}
 .communication .open-call ha-icon{display:none}
 @container roomcall (max-width:311px) {
  .communication nav[data-toolbar].has-call {grid-template-columns:repeat(3,minmax(44px,1fr)) 44px}
  .communication .open-call{grid-row:2;grid-column:1/-1}
  .communication .open-call ha-icon{display:inline-flex}
 }
 @container roomcall (max-width:275px) {
  .communication nav[data-toolbar].has-call {grid-template-columns:repeat(2,minmax(44px,1fr)) 44px}
  .communication .open-call{grid-row:auto;grid-column:auto}
  .communication .open-call ha-icon{display:none}
  .communication nav.has-call button:last-child{grid-column:3;grid-row:1/3}
 }
 .communication .direct{width:min(420px,calc(100vw - 24px));font:inherit}
 .direct .settings-body {display:flex;flex-direction:column;gap:12px}
 .direct .settings-body>*{flex-shrink:0}
 .direct p,.direct h3{margin:0}
 .direct .contact{width:100%;justify-content:flex-start;gap:13px;text-align:start;padding:12px;font-size:1rem;min-height:66px}
 .direct .contact span{flex:1}
 .direct .contact ha-icon{--mdc-icon-size:21px}
 .direct .avatar{background:var(--rc-selected,var(--primary-color));color:var(--rc-on-selected,var(--text-primary-color));border-radius:50%;display:grid;place-content:center;width:38px;height:38px}
 .direct .session{display:grid;text-align:center;gap:15px;justify-items:center;padding-top:6px}
 .direct h3{font-size:1.35rem}
 .direct .btns{display:flex;gap:9px;justify-content:center;flex-wrap:wrap}
 .direct .btns button{justify-content:center;min-width:min(116px,100%)}
 .direct .end{color:var(--error-color);font-weight:600}
 .direct .mic{display:grid;place-content:center;justify-items:center;gap:8px;border-radius:50%;width:min(165px,52vw);aspect-ratio:1;color:var(--text-primary-color);background:var(--rc-orb,var(--primary-color));box-shadow:0 8px 25px var(--rc-orb-glow,transparent);border:0;touch-action:none;user-select:none;-webkit-touch-callout:none;cursor:pointer;font:inherit;font-size:.96rem;font-weight:650}
 .direct .mic ha-icon{--mdc-icon-size:42px}
 .direct .mic[data-live=true]{background:var(--rc-success,#12743b);color:var(--rc-on-success,white)}
 .direct .mic:disabled{opacity:1;background:var(--rc-surface-strong,var(--divider-color));color:var(--primary-text-color)}
 .communication .direct .note{color:var(--secondary-text-color);font-size:.89rem;line-height:1.5}
 .direct .session p{min-height:1.5em}
 .phone-prefs{border-bottom:1px solid var(--divider-color);padding-bottom:12px}
 .phone-prefs label{display:flex;align-items:center;gap:10px;min-height:46px}
 @media (max-width:540px){
  :host([appearance]) .communication dialog.direct{width:100%;max-height:calc(100dvh - 10px);margin:auto 0 0;border-radius:24px 24px 0 0}
  .direct .settings-body{padding-bottom:max(22px,env(safe-area-inset-bottom))}
 }
 @media (max-height:450px) and (min-width:460px){
  .communication .direct{width:min(560px,calc(100vw - 24px))}
  .direct .session:has(.mic:not([hidden])){grid-template-columns:1fr 155px;gap:8px}
  .direct .mic{grid-column:2;grid-row:1/4;width:140px}
  .direct .settings-heading{padding:7px 15px}
 }
 .quick .empty {text-align:center;color:var(--secondary-text-color);margin:12px 0}
 .quick .target span,.direct .contact span,.direct h3{overflow-wrap:anywhere;min-width:0}
 .quick .quick-talk[hidden],.quick [hidden],.view-bar [hidden]{display:none!important}
 .direct audio {max-width:100%}
 .quick .quick-talk:disabled{cursor:default;opacity:.6}
 .quick .target{max-width:100%;box-sizing:border-box}
`;

function preferences(card) {
  const user = card._hass.user?.id;
  const { title, room } = card._config;
  const key = JSON.stringify(["roomcall", user, location.pathname, title, room]);
  return {
    read(name) {
      try { return user && localStorage.getItem(key + name); }
      catch { return null; }
    },
    save(name, value) {
      try { if (user) localStorage.setItem(key + name, value); }
      catch { /* Private browsing may allow only in-memory changes. */ }
    },
  };
}

export function mountViews(c, StationClient) {
  const card = c.card, root = card.shadowRoot, host = root.querySelector("ha-card");
  const t = (key, args) => c.t(key, args);
  const pref = preferences(card), style = document.createElement("style");
  style.textContent = styles;
  root.append(style);
  const header = document.createElement("div"), simple = document.createElement("div");
  header.className = "view-bar";
  header.innerHTML = `<div class="view-switch" role="group">
    <button data-view="simple"></button><button data-view="advanced"></button>
    </div><div class="quick-tools">
    <button class="quiet" hidden><ha-icon icon="mdi:moon-waning-crescent"></ha-icon></button>
    <button class="settings-link" aria-haspopup="dialog"><ha-icon icon="mdi:tune-variant"></ha-icon></button>
    </div>`;
  header.firstChild.setAttribute("aria-label", t("view_picker"));
  const quiet = header.querySelector(".quiet"), settings = header.querySelector(".settings-link");
  quiet.setAttribute("aria-label", t("app_quiet"));
  quiet.title = t("app_quiet");
  settings.setAttribute("aria-label", t("settings"));
  settings.onclick = () => c.openSettings();
  simple.className = "quick";
  simple.innerHTML = `<div class="pick-side">
      <div class="kind" role="group"><button data-kind="people"></button><button data-kind="rooms"></button></div>
      <div class="targets" role="group"></div>
    </div><div class="talk-side">
      <h2></h2><div class="direction" role="status"></div>
      <div class="dial"><svg viewBox="0 0 280 280" aria-hidden="true"></svg>
      <button class="quick-talk"><ha-icon></ha-icon><span></span></button></div>
      <div class="footnote"></div>
    </div>`;
  host.prepend(header);
  host.querySelector(".workspace").before(simple);
  const q = selector => simple.querySelector(selector), dial = q(".quick-talk");
  const targets = q(".targets"), rooms = card._rooms || [];
  const tap = card._config.tap_to_talk;
  const supported = !!(window.isSecureContext && navigator.mediaDevices?.getUserMedia &&
    window.RTCPeerConnection && card._hass.user?.id && card._config.people !== false &&
    card._configured && !card.closest("hui-card-preview"));
  const peopleButton = q("[data-kind=people]");
  peopleButton.textContent = t("app_people");
  peopleButton.hidden = !supported;
  q("[data-kind=rooms]").textContent = t("ios_widget_rooms");
  q(".kind").setAttribute("aria-label", t("recipients"));
  targets.setAttribute("aria-label", t("recipients"));
  q("svg").innerHTML = Array.from({length:72}, (_, i) =>
    `<path transform="rotate(${i*5} 140 140)" d="M140 ${i%6 ? 9 : 4} V16"/>`).join("");
  let view, kind = "rooms", contacts = [], selectedContact;
  let room = rooms.find(r => r.area_id === card._target) || rooms[0];
  let app, generation = 0;
  const enabled = document.createElement("input"), paused = document.createElement("input");
  enabled.type = paused.type = "checkbox";
  enabled.checked = supported && pref.read("calls") === "yes";
  paused.checked = pref.read("paused") === "yes";
  const person = () => contacts.find(item => item.id === selectedContact);
  const roomTalk = root.querySelector("button.talk");
  function labelDial() {
    const direct = kind === "people", active = direct ? person() : room;
    const live = roomTalk.classList.contains("live");
    const ready = direct || !!room;
    q("h2").textContent = active?.name || (direct ? t("app_calls") : t("app_no_rooms"));
    q(".direction").textContent = direct ? active ? t("app_private") :
      t(!enabled.checked || paused.checked ? "app_off" : "app_empty") : room ? t("app_room") : "";
    q(".dial").hidden = !ready;
    dial.disabled = !ready || (!direct && roomTalk.disabled);
    dial.dataset.live = !direct && live;
    dial.querySelector("ha-icon").setAttribute("icon", direct ? active ? "mdi:phone" : "mdi:tune-variant" : card._icons.talk);
    dial.querySelector("span").textContent = direct ? t(active ? "app_call" : "settings") :
      live ? root.querySelector(".talk .label").textContent : card._idleLabel();
    q(".footnote").textContent = direct && active ? t("app_hint") : "";
    quiet.hidden = !enabled.checked;
    quiet.setAttribute("aria-pressed", String(paused.checked));
  }
  function choices() {
    const direct = kind === "people";
    simple.querySelectorAll("[data-kind]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.kind === kind)));
    const rows = direct ? contacts : rooms;
    targets.replaceChildren(...rows.map((item, i) => {
      const b = document.createElement("button");
      b.className = "target";
      b.innerHTML = '<b class="avatar" aria-hidden="true"></b><span></span>';
      const avatar = b.firstChild;
      avatar.style.setProperty("--tint", i%2 ? "#ec9154" : "var(--primary-color)");
      if (direct) avatar.textContent = Array.from(item.name)[0];
      else {
        const icon = document.createElement("ha-icon");
        icon.setAttribute("icon", item.icon || "mdi:speaker");
        avatar.append(icon);
      }
      b.querySelector("span").textContent = item.name;
      b.setAttribute("aria-pressed", String(item === (direct ? person() : room)));
      b.onclick = () => {
        stopRoom();
        if (direct) selectedContact = item.id;
        else room = item;
        for (const button of targets.children) button.setAttribute("aria-pressed", String(button === b));
        labelDial();
      };
      return b;
    }));
    const active = targets.querySelector('[aria-pressed=true]');
    if (active) {
      targets.scrollLeft = active.offsetLeft;
      targets.scrollTop = active.offsetTop;
    }
    labelDial();
  }
  function change(next) {
    if (view !== next) stopRoom();
    view = next;
    simple.hidden = view !== "simple";
    card.toggleAttribute("quick", !simple.hidden);
    header.querySelectorAll("[data-view]").forEach(b => b.setAttribute("aria-pressed", String(view === b.dataset.view)));
    if (!simple.hidden) choices();
  }
  header.querySelectorAll("[data-view]").forEach(b => {
    b.textContent = t("view_" + b.dataset.view);
    b.onclick = () => { change(b.dataset.view); pref.save("view", view); };
  });
  simple.querySelectorAll("[data-kind]").forEach(b => b.onclick = () => {
    stopRoom();
    kind = b.dataset.kind;
    choices();
  });
  function stopRoom() { card._stop({preventDefault() {}}); }
  const watch = new MutationObserver(() => {
    if (view === "simple" && kind === "rooms") {
      const text = q(".footnote").textContent;
      labelDial();
      q(".footnote").textContent = text;
    }
  });
  watch.observe(roomTalk, {attributes:true, attributeFilter:["class","disabled"], childList:true, subtree:true});
  const busy = () => card._starting || card._live || card._recorder;
  const roomButton = () => kind === "rooms" && room && view === "simple";
  dial.oncontextmenu = e => e.preventDefault();
  dial.onpointerdown = e => {
    if (!tap && roomButton() && e.isPrimary && e.button === 0) {
      dial.setPointerCapture(e.pointerId);
      card._start(e, room);
    }
  };
  dial.onpointerup = dial.onpointercancel = dial.onlostpointercapture = () => {
    if (!tap && roomButton() && busy()) stopRoom();
  };
  dial.onblur = () => { if (roomButton() && busy()) stopRoom(); };
  dial.onkeydown = e => {
    if (!["Enter", " "].includes(e.key)) return;
    if (e.repeat) { e.preventDefault(); return; }
    if (!tap && roomButton()) card._start(e, room);
  };
  dial.onkeyup = e => {
    if (!tap && roomButton() && ["Enter"," "].includes(e.key)) card._stop(e);
  };
  dial.onclick = e => {
    if (kind === "people") {
      if (person()) app.call(person());
      else openPreferences();
    } else if (tap && roomButton()) {
      if (busy()) card._stop(e);
      else card._start(e, room);
    }
  };

  // Reuse the settings dialog, including its keyboard navigation.
  const tab = c.button("app_calls", () => c.settingsTab("app_calls"));
  const panel = document.createElement("section");
  panel.className = "phone-prefs";
  panel.id = c.panels.phone.id + "-calls";
  tab.id = panel.id + "-tab";
  tab.dataset.panel = "app_calls";
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", panel.id);
  tab.setAttribute("aria-selected", "false");
  tab.tabIndex = -1;
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", tab.id);
  panel.hidden = true;
  const help = c.note(t("app_consent")), error = c.note("");
  error.setAttribute("role", "status");
  panel.append(help, c.field("app_enable", enabled), c.field("app_quiet", paused), error);
  function openPreferences() {
    c.settingsTab("app_calls");
    c.openSettings();
  }
  const entry = c.button("app_call", () => {
    if (busy() || c.station?.session) return;
    if (!contacts.length) openPreferences();
    else {
      drawPicker();
      show("pick");
    }
  });
  entry.classList.add("open-call");
  entry.setAttribute("aria-haspopup", "dialog");
  const box = document.createElement("dialog");
  box.className = "direct";
  box.setAttribute("aria-label", t("app_private"));
  box.innerHTML = `<header class="settings-heading"><h2></h2>
    <button class="chip"><ha-icon icon="mdi:close"></ha-icon></button></header>
    <div class="settings-body"><div class="picker"></div>
    <div class="session"><h3></h3><p role="status"></p>
    <button class="mic"><ha-icon></ha-icon><span></span></button>
    <div class="btns"><button class="chip primary-action"></button><button class="chip end"></button></div>
    <p class="note"></p></div></div>`;
  const get = selector => box.querySelector(selector);
  const picker = get(".picker"), mic = get(".mic"), answer = get(".primary-action"), end = get(".end");
  get("header button").setAttribute("aria-label", t("close"));
  get("h2").textContent = t("app_private");
  get(".note").textContent = t("app_hint");
  answer.textContent = t("answer");
  function drawPicker() {
    picker.replaceChildren(...contacts.map(item => {
      const button = c.button("app_call", () => app.call(item));
      button.classList.add("contact");
      button.style.marginTop = "10px";
      const name = document.createElement("span");
      name.textContent = item.name;
      button.prepend(name);
      return button;
    }));
    if (!contacts.length) picker.append(c.note(t("app_empty")));
  }
  function directory(rows) {
    contacts = rows;
    if (!person()) selectedContact = rows[0]?.id;
    if (kind === "people") choices();
    if (box.open && state === "pick") drawPicker();
    error.textContent = enabled.checked && !paused.checked && !rows.length ? t("app_empty") : "";
  }
  let state = "off", peerName, timeout, connectTimer, press = 0, pointer, key;
  function show(next) {
    clearTimeout(connectTimer);
    state = next;
    if (state === "connecting") connectTimer = setTimeout(() => app?.fail(), 25000);
    const live = next === "send", remote = next === "listen";
    picker.hidden = next !== "pick";
    get(".session").hidden = !picker.hidden;
    get("h3").textContent = peerName || "";
    get("[role=status]").textContent = ({
      ring:t("calling"), incoming:t("incoming",{name:peerName}), connecting:t("ios_connecting_audio"),
      ready:t("app_muted"), send:t("app_speaking"), listen:t("app_listen"), failed:t("app_error"),
    })[next] || "";
    mic.hidden = !["ready", "send", "listen"].includes(next);
    mic.disabled = remote;
    mic.dataset.live = String(live);
    mic.querySelector("span").textContent = remote ? t("app_listen") :
      live ? t("app_stop") : t(tap ? "tap_to_talk" : "ios_hold_to_talk");
    mic.querySelector("ha-icon").setAttribute("icon", remote ? "mdi:volume-high" : card._icons.talk);
    answer.hidden = next !== "incoming";
    end.textContent = t(next === "failed" ? "close" : next === "ring" || next === "incoming" ? "cancel" : "hangup");
    if (!box.open) {
      c.dialog.close();
      c.settingsRoot.append(box);
      box.showModal();
    }
  }
  function reset() {
    clearTimeout(connectTimer);
    clearTimeout(timeout);
    press++;
    pointer = key = null;
    state = "off";
    box.close();
    box.remove();
  }
  class AppClient extends StationClient {
    constructor() {
      super(c);
      this.panel.remove();
      this.id = null;
    }
    async subscribe() {
      const unsubscribe = await card._hass.connection.subscribeMessage(event => {
        if (this !== app) return;
        if (event.type === "contacts") {
          if (this.id && this.id !== event.station_id) this.cleanup();
          this.id = event.station_id;
          directory(event.contacts);
          return;
        }
        if (event.station_id === this.id) this.event(event).catch(() => this.fail());
      }, {type:"roomcall/app_station"});
      if (this !== app) unsubscribe();
      else this.unsubscribe = unsubscribe;
    }
    fail() {
      if (this !== app) return;
      this.hangup();
      show("failed");
    }
    async call(contact) {
      if (!this.id || this.session || busy() || c.station?.session || document.hidden) return;
      peerName = contact.name;
      show("ring");
      try {
        await this.command("call", {peer:contact.id});
      } catch { if (state === "ring") this.fail(); }
    }
    async media() {
      const session = this.session;
      const stream = await navigator.mediaDevices.getUserMedia({audio:{
        echoCancellation:true, noiseSuppression:true, autoGainControl:true
      }});
      if (!session || this.session !== session || this !== app || document.hidden) {
        stream.getTracks().forEach(track => track.stop());
        return false;
      }
      this.stream = stream;
      const peer = this.peer = new RTCPeerConnection({iceServers:[]});
      for (const track of stream.getAudioTracks()) {
        track.enabled = false;
        track.onended = () => { if (this.peer === peer) this.hangup(); };
        peer.addTrack(track, stream);
      }
      peer.onicecandidate = event => {
        if (event.candidate && peer === this.peer) {
          this.command("signal", {signal:{candidate:event.candidate.toJSON()}})
            .catch(() => { if (peer === this.peer) this.fail(); });
        }
      };
      peer.ontrack = event => {
        if (peer !== this.peer) return;
        const audio = this.audio = document.createElement("audio");
        audio.srcObject = event.streams[0];
        audio.autoplay = true;
        get(".session").append(audio);
        audio.play().catch(() => { audio.controls = true; });
      };
      peer.onconnectionstatechange = () => {
        if (peer !== this.peer) return;
        if (peer.connectionState === "connected" && state === "connecting") show("ready");
        if (["failed", "disconnected"].includes(peer.connectionState)) this.fail();
      };
      return true;
    }
    async accept() {
      if (state !== "incoming") return;
      show("connecting");
      try { if (await this.media()) await this.command("answer"); }
      catch { if (this.session) this.fail(); }
    }
    async event(event) {
      if (event.type === "incoming" || event.type === "calling") {
        this.session = event.id;
        if (document.hidden || busy() || c.station?.session || (event.type === "calling" && state !== "ring")) {
          await this.hangup();
        } else if (event.type === "incoming") {
          peerName = event.from;
          show("incoming");
        }
      } else if (event.id === this.session) {
        if (event.type === "accepted") {
          show("connecting");
          if (await this.media()) await super.event(event);
        } else if (event.type === "speaking") {
          this.mute();
          show("listen");
        } else if (event.type === "muted") {
          this.mute();
          show(this.peer?.connectionState === "connected" ? "ready" : "connecting");
        } else if (event.type === "signal") {
          await super.event(event);
        } else if (event.type === "ended") this.cleanup();
      }
    }
    mute() {
      clearTimeout(timeout);
      press++;
      pointer = key = null;
      this.stream?.getAudioTracks().forEach(track => { track.enabled = false; });
    }
    async speak() {
      if (state !== "ready" || !this.stream || this.waiting) return;
      const seq = ++press, session = this.session;
      this.waiting = true;
      try {
        await this.command("speak");
        if (this.session !== session) return;
        if (seq !== press || document.hidden || !box.open) {
          await this.command("release");
          return;
        }
        this.stream.getAudioTracks().forEach(track => { track.enabled = true; });
        show("send");
        timeout = setTimeout(() => this.release(), 30000);
      } catch { if (this.session === session && state !== "listen") this.fail(); }
      finally { this.waiting = false; }
    }
    release() {
      this.mute();
      if (state === "send") {
        show("ready");
        this.command("release").catch(() => { if (this.session) this.fail(); });
      }
    }
    cleanup() {
      this.mute();
      this.waiting = false;
      if (this.audio) {
        this.audio.srcObject = null;
        this.audio.remove();
        this.audio = null;
      }
      super.cleanup();
      if (this === app) reset();
    }
  }
  function hangup() {
    if (app?.session) app.hangup();
    else reset();
  }
  answer.onclick = () => app?.accept();
  get("header button").onclick = end.onclick = hangup;
  box.oncancel = hangup;
  mic.oncontextmenu = e => e.preventDefault();
  mic.onpointerdown = e => {
    if (tap || !e.isPrimary || e.button !== 0 || state !== "ready") return;
    mic.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    app.speak();
  };
  mic.onpointerup = mic.onlostpointercapture = mic.onpointercancel = e => {
    if (e.pointerId === pointer) app?.release();
  };
  mic.onkeydown = e => {
    if (!["Enter"," "].includes(e.key)) return;
    if (e.repeat || !tap) e.preventDefault();
    if (!e.repeat && !tap && state === "ready") { key = e.key; app.speak(); }
  };
  mic.onkeyup = e => { if (key === e.key) app?.release(); };
  mic.onblur = () => app?.release();
  mic.onclick = () => {
    if (!tap) return;
    if (state === "send" || app.waiting) app.release();
    else app.speak();
  };
  function disconnect() {
    const previous = app;
    app = null;
    previous?.close();
    reset();
    directory([]);
  }
  function sync() {
    generation++;
    disconnect();
    paused.disabled = !enabled.checked;
    labelDial();
    if (!enabled.checked || paused.checked || document.hidden) return;
    const current = generation;
    app = new AppClient();
    app.subscribe().catch(() => {
      if (generation !== current) return;
      disconnect();
      enabled.checked = false;
      pref.save("calls", "no");
      error.textContent = t("app_error");
      labelDial();
    });
  }
  const connection = card._hass.connection;
  function offline() {
    // HA resubscribes on reconnect. Stop the peer immediately and discard
    // the old station address before accepting the next directory event.
    if (app) {
      app.cleanup();
      app.id = null;
      directory([]);
    }
  }
  function visibility() {
    if (document.hidden) stopRoom();
    sync();
  }
  function blur() {
    if (box.open) hangup();
    if (roomButton()) stopRoom();
  }
  if (supported) {
    c.panels.app_calls = panel;
    c.settingsTabs.append(tab);
    c.panels.phone.after(panel);
    c.nav.classList.add("has-call");
    c.nav.lastElementChild.before(entry);
    enabled.onchange = () => { pref.save("calls", enabled.checked ? "yes" : "no"); sync(); };
    paused.onchange = () => { pref.save("paused", paused.checked ? "yes" : "no"); sync(); };
    quiet.onclick = () => paused.click();
    connection.addEventListener?.("disconnected", offline);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", blur);
    sync();
  }
  // Preserve saved dashboard layouts. A reply link always opens its existing composer.
  const initial = pref.read("view") || card._config.initial_view;
  change(initial === "simple" && !card._replyTo && card._configured ? "simple" : "advanced");
  return {
    status(text) { if (roomButton()) q(".footnote").textContent = text; },
    theme() { if (view === "simple") labelDial(); },
    dispose() {
      generation++;
      watch.disconnect();
      window.removeEventListener("blur", blur);
      connection.removeEventListener?.("disconnected", offline);
      document.removeEventListener("visibilitychange", visibility);
      disconnect();
      header.remove();
      simple.remove();
      style.remove();
    }
  };
}
