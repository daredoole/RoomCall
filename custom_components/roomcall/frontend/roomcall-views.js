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
 .quick .kind button{min-width:0;padding-inline:4px;font-size:.84rem;line-height:1.15}
 .quick .kind [data-kind=radio]{flex:1.45}
 .quick .radio-invite{width:100%;margin-top:8px;background:var(--rc-selected,var(--primary-color));
   color:var(--rc-on-selected,var(--text-primary-color))}
 .direct [role=status]{overflow-wrap:anywhere;white-space:pre-wrap}
 .pick-side,.talk-side{min-width:0}
 .targets{position:relative;display:flex;gap:8px;margin-top:10px;overflow:auto;padding:4px;scrollbar-width:thin}
 .quick .target{scroll-snap-align:start;display:grid;flex:1 0 104px;padding:10px 4px;gap:6px;justify-items:center;align-content:start;
   font-size:.94rem;border:1px solid transparent;line-height:1.2}
 .quick .target[aria-pressed=true]{border-color:var(--primary-color);background:color-mix(in srgb,var(--primary-color) 11%, transparent)}
 .quick .avatar{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;
   background:color-mix(in srgb,var(--tint) 21%,var(--card-background-color));font-size:1.07rem;--mdc-icon-size:21px}
 .target small,.direction,.footnote{color:var(--secondary-text-color);font-size:.84rem;font-weight:450;line-height:1.4}
 .target small{font-size:.75rem}
 .person-text{max-width:440px;margin:14px auto 0;text-align:start;overflow-wrap:anywhere}
 .person-text label{display:block;font-size:.9rem;font-weight:600;margin-bottom:6px}
 .person-text div,.person-note{display:flex;align-items:center;gap:8px;padding:6px;
   background:var(--rc-surface-strong,var(--primary-background-color));border:1px solid var(--divider-color);border-radius:16px}
 .person-text div:focus-within{border-color:var(--primary-color)}
 .person-text textarea{flex:1;min-width:0;font:inherit;font-size:16px;background:transparent;color:inherit;
   border:none;outline:none;padding:6px;resize:vertical}
 .quick .person-text button{background:var(--rc-selected,var(--primary-color));color:var(--rc-on-selected,var(--text-primary-color));padding:0 16px;min-height:44px}
 .person-text button:disabled{opacity:.5;cursor:default}
 .person-text output{display:block;color:var(--secondary-text-color);font-size:.87rem;margin-top:6px}
 .person-note{margin:8px 0;padding:12px;overflow-wrap:anywhere;white-space:pre-wrap;justify-content:space-between}
 .person-note span{min-width:0}
 .person-note button{background:none;border:0;color:var(--primary-color);cursor:pointer;min-height:44px}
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
 .direct .btns{display:flex;width:100%;gap:9px;justify-content:center;flex-wrap:wrap}
 .direct .btns button{justify-content:center;min-width:min(116px,100%)}
 .direct .end{color:var(--error-color);font-weight:600}
 .communication .direct[data-stage=incoming] .btns button{flex:1;min-height:52px;font-size:1rem;gap:7px;border-radius:18px}
 .communication .direct[data-stage=incoming] .btns button.primary-action{background:#137749;color:white;border-color:transparent}
 .communication .direct[data-stage=incoming] .btns button.end{background:#aa3040;color:white;border-color:transparent}
 .communication .direct[data-stage=incoming] h3{font-size:1.75rem;line-height:1.2}
 .communication .direct[data-stage=incoming] .session{padding:12px 0;gap:12px}
 .communication .direct[data-stage=incoming] [role=status]{color:var(--secondary-text-color)}
 .direct .mic{display:grid;place-content:center;justify-items:center;gap:8px;border-radius:50%;width:min(165px,52vw);aspect-ratio:1;color:var(--text-primary-color);background:var(--rc-orb,var(--primary-color));box-shadow:0 8px 25px var(--rc-orb-glow,transparent);border:0;touch-action:none;user-select:none;-webkit-touch-callout:none;cursor:pointer;font:inherit;font-size:.96rem;font-weight:650}
 .direct .mic ha-icon{--mdc-icon-size:42px}
 .direct .mic[aria-busy=true]{outline:3px dashed var(--primary-color);outline-offset:4px}
 .direct .mic[data-live=true]{background:var(--rc-success,#12743b);color:var(--rc-on-success,white)}
 .direct .mic:disabled{opacity:1;background:var(--rc-surface-strong,var(--divider-color));color:var(--primary-text-color)}
 .communication .direct .note{color:var(--secondary-text-color);font-size:.89rem;line-height:1.5}
 .direct .session p{min-height:1.5em}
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
 .phone-prefs{display:grid;gap:18px;min-width:0;overflow-wrap:anywhere}
 .phone-prefs :is(h2,h3,p){margin:0}
 .phone-prefs h3{font-size:1rem;font-weight:650;line-height:1.25}
 .phone-prefs .panel-note,.phone-prefs small{font-size:.86rem;line-height:1.42;color:var(--secondary-text-color)}
 .phone-prefs .panel-note:empty,.phone-prefs [hidden]{display:none!important}
 .phone-prefs .invite-action{font:inherit;font-size:.93rem;font-weight:620;cursor:pointer;
   min-height:44px;color:var(--primary-text-color);border:0;background:none;padding:8px 12px;
   border-radius:12px;display:inline-flex;justify-content:center;gap:6px;align-items:center;overflow-wrap:anywhere}
 .phone-prefs .invite-action:hover{background:var(--rc-surface,var(--secondary-background-color))}
 .phone-prefs :is(input,button,summary):focus-visible{outline:3px solid var(--primary-color);outline-offset:2px}
 .phone-prefs .invite-summary{display:grid;grid-template-columns:48px minmax(0,1fr);align-items:center;
   gap:14px;padding:16px;background:color-mix(in srgb,var(--primary-color) 9%,var(--card-background-color));
   border-radius:20px;border:1px solid color-mix(in srgb,var(--primary-color) 24%,transparent)}
 .phone-prefs :is(.invite-emblem,.invite-avatar){display:grid;place-items:center;aspect-ratio:1;
   border-radius:50%;background:color-mix(in srgb,var(--primary-color) 15%,transparent);color:var(--primary-text-color)}
 .phone-prefs .invite-emblem{--mdc-icon-size:28px;background:var(--rc-selected,var(--primary-color));
   color:var(--rc-on-selected,var(--text-primary-color));border-radius:16px}
 .invite-copy{display:grid;min-width:0;gap:4px}
 .invite-copy strong{font-size:1rem;font-weight:590}
 .phone-prefs :is(.manage-phone,.save-phone){background:var(--rc-selected,var(--primary-color));
   color:var(--rc-on-selected,var(--text-primary-color));grid-column:1/-1}
 .phone-prefs :is(.manage-phone,.save-phone,.confirm-remove):enabled:hover{background:var(--primary-color);color:var(--text-primary-color)}
 .phone-prefs .call-local{display:grid;gap:10px}
 .phone-prefs .call-toggles,.phone-prefs .invite-list:not(:empty){background:var(--rc-surface,var(--secondary-background-color));
   border:1px solid var(--divider-color);border-radius:16px;padding:0 13px}
 .phone-prefs :is(.panel-field,.invite-row){display:flex;align-items:center;gap:12px;min-height:50px;
   cursor:pointer;box-sizing:border-box;justify-content:space-between;font-size:.95rem;
   color:var(--primary-text-color);padding:8px 0;line-height:1.32}
 .phone-prefs :is(.call-toggles,.invite-list)>label+label{border-top:1px solid var(--divider-color)}
 .phone-prefs input{margin:0;flex:none;cursor:pointer;accent-color:var(--primary-color)}
 .phone-prefs input.call-switch{appearance:none;width:44px;height:26px;border-radius:32px;
   background:color-mix(in srgb,var(--secondary-text-color) 45%,transparent);padding:3px}
 .phone-prefs input.call-switch:checked{background:var(--primary-color)}
 .call-switch:before{content:"";display:block;border-radius:100%;width:20px;height:20px;background:white;box-shadow:0 1px 4px #0004}
 .call-switch:checked:before{margin-inline-start:auto}
 .phone-prefs .panel-field:has(:disabled){opacity:.55;cursor:default}
 .phone-prefs summary{min-height:44px;box-sizing:border-box;font-weight:600;font-size:.95rem;padding:12px 0;cursor:pointer}
 .phone-prefs details{border-top:1px solid var(--divider-color)}
 .phone-prefs .invite-sheet{width:min(480px,calc(100vw - 24px));font:inherit;overflow:hidden;
   background:var(--card-background-color);backdrop-filter:var(--rc-blur,none);color:var(--primary-text-color);
   max-height:calc(100dvh - 36px);border-radius:24px}
 .phone-prefs .invite-sheet[open]{grid-template-rows:auto minmax(0,1fr) auto}
 .invite-sheet::backdrop{background:#090f1c99;backdrop-filter:blur(6px)}
 .invite-sheet .invite-head,.invite-sheet .invite-line{display:flex;align-items:center;gap:10px;justify-content:space-between}
 .invite-sheet .invite-head{padding:12px 20px;border-bottom:1px solid var(--divider-color)}
 .invite-sheet h2{font-weight:670;font-size:1.14rem;letter-spacing:-.015em}
 .invite-sheet .invite-close{padding:0;border-radius:50%;background:var(--rc-surface,var(--secondary-background-color));--mdc-icon-size:20px}
 .invite-body{overflow:auto;min-height:0;overscroll-behavior:contain;padding:10px 20px 18px}
 .invite-body :is(.invite-choices,.invite-people,.invite-warning){display:grid;min-width:0;gap:10px}
 .invite-body .invite-people{margin-top:10px}
 .invite-body .invite-row{display:grid;grid-template-columns:36px minmax(0,1fr) 22px;min-height:60px}
 .invite-body .invite-row:has(input:checked) .invite-avatar{background:var(--rc-selected,var(--primary-color));color:var(--rc-on-selected,var(--text-primary-color))}
 .invite-avatar{font-size:1rem;font-weight:650;--mdc-icon-size:21px}
 .invite-body .invite-row input{width:22px;height:22px}
 .invite-body .invite-refresh{font-size:.85rem;--mdc-icon-size:17px;padding-inline:4px}
 .invite-body .invite-count{font-size:.84rem;font-weight:660;padding:4px 10px;border-radius:14px;background:var(--rc-surface,var(--secondary-background-color))}
 .invite-body .invite-enable{background:var(--rc-surface,var(--secondary-background-color))}
 .invite-footer{display:grid;gap:8px;background:var(--card-background-color);border-top:1px solid var(--divider-color);
    padding:12px 20px max(14px,env(safe-area-inset-bottom))}
 .invite-footer .invite-action{min-height:48px}
 .invite-footer .confirm-remove{color:white;background:#b32736}
 .invite-body .invite-remove{color:var(--error-color);justify-self:start;padding-inline:0}
 .invite-warning{padding:16px 0}
 @media(max-width:540px){
   .phone-prefs .invite-sheet{width:100%;max-height:calc(100dvh - max(8px,env(safe-area-inset-top)));
     margin:auto 0 0;border-radius:24px 24px 0 0}
 }
 @media(max-width:320px){
   .invite-sheet :is(.invite-head,.invite-footer,.invite-body){padding-inline:12px}
   .invite-sheet .invite-line{flex-wrap:wrap;gap:4px}
   .invite-body .invite-row{gap:8px;grid-template-columns:28px minmax(0,1fr) 22px}
   .phone-prefs .invite-summary{grid-template-columns:32px minmax(0,1fr);padding:12px;gap:10px}
 }
 @media(max-height:420px){
   .invite-sheet .invite-head,.invite-sheet .invite-footer{padding-block:4px}
   .invite-footer:has(.confirm-remove:not([hidden])){grid-template-columns:1fr 1fr}
 }
 @media(forced-colors:active){.phone-prefs input.call-switch{appearance:auto}}
 .direct .turn-times,.direct .quality{overflow-wrap:anywhere;font-size:.8rem;font-variant-numeric:tabular-nums;
   color:var(--secondary-text-color);line-height:1.45}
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

// Use only the current audio receiver's counters. A missing statistic stays
// absent, and transport RTT remains separate from playout buffering.
export function inboundAudioStats(rows, t) {
  const audio = rows.find(r => r.type === "inbound-rtp" && r.kind === "audio");
  if (!audio) return "";
  const valid = value => Number.isFinite(value) && value >= 0;
  const items = [];
  if (valid(audio.packetsLost)) items.push(t("radio_lost", {value:audio.packetsLost}));
  if (valid(audio.jitter)) items.push(t("radio_jitter", {value:Math.round(audio.jitter * 1000)}));
  if (valid(audio.jitterBufferDelay) && valid(audio.jitterBufferEmittedCount) && audio.jitterBufferEmittedCount > 0) {
    items.push(t("radio_buffer", {value:Math.round(1000 * audio.jitterBufferDelay / audio.jitterBufferEmittedCount)}));
  }
  if (valid(audio.concealedSamples)) items.push(t("radio_concealed", {value:audio.concealedSamples}));
  return items.join(" · ");
}

// A private call has independent send and receive paths. Only local mute
// changes transmission. No floor requests or speaking timers are involved.
class DuplexCall {
  constructor({available, transmit, show, fail}) {
    Object.assign(this, {available, transmit, show, fail});
    this.listening = true;
  }
  start() {
    if (this.active || !this.available()) return;
    this.active = true;
    try { this.transmit(true); this.show("send"); }
    catch { this.fail(); }
  }
  release() {
    this.close();
    if (this.available()) this.show("ready");
  }
  close() {
    this.active = false;
    this.transmit(false);
  }
}

// Each object belongs to one answered session. A pending hold is intent only:
// no sound is recorded or sent while waiting for the server.
export class TalkTurns {
  constructor(io) {
    this.io = io;
    this.latest = 0;
    this.durations = {grant:[], release:[]};
  }
  measure(kind, since) {
    if (!this.io.diagnostics) return;
    const values = this.durations[kind];
    values.push(Math.round(performance.now() - since));
    if (values.length > 100) values.shift();
    this.io.stats(this.durations);
  }
  press() {
    if (this.closed || this.held || this.listening || !this.io.available()) return;
    this.held = {};
    this.io.show("waiting");
    this.request();
  }
  async request() {
    if (this.closed || this.requesting || this.releasing || !this.held || this.listening) return;
    const hold = this.held;
    this.requesting = true;
    if (this.io.prepare) {
      try {
        await this.io.prepare(() => !this.closed && this.held === hold && this.io.available());
      } catch {
        if (!this.closed && this.held === hold) { this.io.fail(); return; }
      }
      if (this.closed || this.held !== hold || !this.io.available()) {
        this.requesting = false;
        if (!this.closed && this.held !== hold) this.request();
        return;
      }
    }
    const start = performance.now();
    this.watch = setTimeout(() => this.io.fail(), 4000);
    try {
      const grant = await this.io.command("speak");
      if (this.closed) return;
      clearTimeout(this.watch);
      this.requesting = false;
      if (performance.now() - start >= 4000) { this.io.fail(); return; }
      this.measure("grant", start);
      const turn = grant?.turn ?? 0;
      if (turn && turn <= this.latest) {
        this.cancel();
        return;
      }
      if (turn) this.latest = turn;
      if (this.held !== hold || this.listening || !this.io.available()) {
        this.finish(turn);
        return;
      }
      this.active = turn;
      this.io.transmit(true);
      this.io.show("send");
      this.limit = setTimeout(() => this.release(), 30000);
    } catch (error) {
      if (this.closed) return;
      clearTimeout(this.watch);
      this.requesting = false;
      if (error?.code === "station_busy") this.cancel();
      else this.io.fail();
    }
  }
  cancel() {
    clearTimeout(this.limit);
    this.held = null;
    this.active = null;
    this.io.transmit(false);
    this.io.show(this.listening ? "listen" : "ready");
  }
  release() {
    if (this.closed || !this.held) return;
    const turn = this.active;
    this.cancel();
    if (turn != null) this.finish(turn);
  }
  async finish(turn) {
    this.releasing = true;
    const start = performance.now();
    this.watch = setTimeout(() => this.io.fail(), 4000);
    try {
      await this.io.command("release", turn ? {turn} : {});
      if (this.closed) return;
      clearTimeout(this.watch);
      if (performance.now() - start >= 4000) { this.io.fail(); return; }
      this.measure("release", start);
      this.releasing = false;
      // A second press can arrive before the old muted event. Only service
      // the most recent hold if it is still down after acknowledgement.
      this.request();
    } catch {
      if (!this.closed) this.io.fail();
    }
  }
  remote(event) {
    if (this.closed) return;
    const turn = event.turn || 0;
    if (turn && turn < this.latest) return;
    if (event.type === "speaking") {
      if (turn && turn === this.latest) return;
      this.latest = turn;
      this.listening = true;
      this.io.receive(true);
      this.cancel();
    } else {
      if (turn) this.latest = turn;
      // Acknowledgement for a release already handled locally cannot
      // invalidate a new press. Legacy connections serialize requests too.
      if (!this.listening && this.active == null) return;
      this.listening = false;
      this.io.receive(false);
      this.cancel();
    }
  }
  close() {
    this.closed = true;
    clearTimeout(this.limit);
    clearTimeout(this.watch);
    this.io.transmit(false);
    this.io.receive(false);
    this.durations.grant.length = this.durations.release.length = 0;
  }
}

// Invitations belong to the HA account. App calls, pause and chirps belong
// to this card. Only the editor's Save or confirmed removal writes a route.
function invitationSettings(c, panel, phone, enabled, paused, chirp, error) {
  const t = key => c.t(key);
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const icon = name => {
    const el = node("ha-icon", "");
    el.setAttribute("icon", "mdi:" + name);
    el.setAttribute("aria-hidden", "true");
    return el;
  };
  const action = (key, cls, handler) => {
    const button = node("button", "invite-action " + cls, t(key));
    button.type = "button";
    button.onclick = handler;
    return button;
  };
  const switchRow = (key, input) => {
    input.className = "call-switch";
    input.setAttribute("role", "switch");
    return c.field(key, input);
  };
  const summary = node("section", "invite-summary");
  const badge = node("div", "invite-emblem");
  badge.append(icon("cellphone-sound"));
  const heading = node("h3", "", t("phone_title"));
  const description = c.note("");
  const manage = action("invite_add", "manage-phone", edit);
  const info = node("div", "invite-copy");
  info.append(heading, description);
  summary.append(badge, info, manage);
  const feedback = c.note("");
  feedback.setAttribute("role", "status");
  const local = node("section", "call-local");
  const toggles = node("div", "call-toggles");
  toggles.append(switchRow("app_enable", enabled), switchRow("app_quiet", paused),
    switchRow("radio_chirp", chirp));
  local.append(node("h3", "", t("invite_here")), toggles, c.note(t("app_consent")), error);
  panel.append(summary, feedback, local);

  const sheet = node("dialog", "invite-sheet");
  sheet.setAttribute("aria-label", t("phone_title"));
  const close = action("cancel", "invite-close", () => sheet.close());
  close.setAttribute("aria-label", t("cancel"));
  close.replaceChildren(icon("close"));
  const head = node("header", "invite-head");
  head.append(node("h2", "", t("phone_title")), close);
  const body = node("div", "invite-body");
  const reload = action("refresh", "invite-refresh", () => load(true));
  reload.prepend(icon("refresh"));
  const deviceTitle = node("div", "invite-line");
  deviceTitle.append(node("h3", "", t("invite_choose")), reload);
  const devices = node("div", "invite-list devices");
  devices.setAttribute("role", "radiogroup");
  devices.setAttribute("aria-label", t("invite_choose"));
  const deviceNote = c.note("");
  const peopleTitle = node("div", "invite-line");
  const count = node("span", "invite-count");
  peopleTitle.append(node("h3", "", t("invite_trust")), count);
  const people = node("div", "invite-list trust");
  people.setAttribute("role", "group");
  people.setAttribute("aria-label", t("invite_trust"));
  const empty = c.note("");
  const share = action("app_enable", "invite-enable", () => {
    if (!enabled.checked) enabled.click();
    else if (paused.checked) paused.click();
    drawPeople();
  });
  const privacy = c.note(t("phone_help"));
  const remove = action("invite_remove", "invite-remove", () => confirmRemoval(true));
  const warning = node("div", "invite-warning");
  warning.append(node("h3", "", t("invite_remove")), c.note(t("invite_warning")));
  const peopleSection = node("section", "invite-people");
  peopleSection.append(peopleTitle, privacy, people, empty, share);
  const choices = node("section", "invite-choices");
  choices.append(deviceTitle, devices, deviceNote, peopleSection, remove);
  body.append(choices, warning);
  const footer = node("footer", "invite-footer");
  const notice = c.note("");
  notice.setAttribute("role", "status");
  const save = action("phone_save", "save-phone", () => commit(false));
  const confirm = action("invite_remove", "confirm-remove", () => commit(true));
  const back = action("cancel", "invite-back", () => confirmRemoval(false));
  footer.append(notice, save, back, confirm);
  sheet.append(head, body, footer);
  panel.append(sheet);

  let snapshot, draft, online = [], busy = false, conflict = false, visible = false;
  function describe() {
    manage.disabled = busy;
    if (!snapshot) {
      manage.textContent = t("refresh");
      description.textContent = t(busy ? "invite_loading" : "phone_unavailable");
      return;
    }
    const current = snapshot.devices.find(d => d.id === snapshot.device);
    manage.textContent = t(snapshot.device ? "invite_manage" : "invite_add");
    badge.replaceChildren(icon(current ? "cellphone-check" : "cellphone-sound"));
    heading.textContent = current?.name || t("phone_title");
    description.textContent = current ?
      (snapshot.allowed.length ? t("invite_trust") + " · " + snapshot.allowed.map(p => p.name).join(", ") : t("invite_pick")) :
      t(snapshot.device ? "invite_missing" : "invite_intro");
  }
  function edit() {
    if (busy) return;
    if (!snapshot) { load(); return; }
    draft = {device:snapshot.device || (snapshot.devices.length === 1 ? snapshot.devices[0].id : ""),
      allowed:new Map(snapshot.allowed.map(p => [p.id, p])), revision:snapshot.revision};
    conflict = false;
    feedback.textContent = notice.textContent = "";
    confirmRemoval(false);
    drawDevices();
    drawPeople();
    sheet.showModal();
    body.scrollTop = 0;
  }
  function confirmRemoval(value) {
    choices.hidden = save.hidden = value;
    warning.hidden = confirm.hidden = back.hidden = !value;
    notice.textContent = "";
    body.scrollTop = 0;
    if (sheet.open) (value ? back : remove).focus();
  }
  function choice(item, isPhone, detail) {
    const input = document.createElement("input");
    input.type = isPhone ? "radio" : "checkbox";
    if (isPhone) input.name = "invite-phone";
    input.value = item.id;
    input.checked = isPhone ? item.id === draft.device : draft.allowed.has(item.id);
    input.setAttribute("aria-label", item.name);
    const label = node("label", "invite-row");
    const avatar = node("span", "invite-avatar");
    avatar.setAttribute("aria-hidden", "true");
    if (isPhone) avatar.append(icon("cellphone"));
    else avatar.textContent = Array.from(item.name.trim())[0]?.toUpperCase() || "?";
    const copy = node("span", "invite-copy");
    copy.append(node("strong", "", item.name));
    if (detail) copy.append(node("small", "", detail));
    label.append(avatar, copy, input);
    input.onchange = () => {
      if (isPhone) draft.device = item.id;
      else if (input.checked) draft.allowed.set(item.id, item);
      else draft.allowed.delete(item.id);
      notice.textContent = "";
      update();
    };
    return label;
  }
  function drawDevices() {
    const current = snapshot.devices.some(item => item.id === snapshot.device);
    devices.replaceChildren(...snapshot.devices.map(item =>
      choice(item, true, item.id === snapshot.device ? t("invite_current") : "")));
    const missing = snapshot.device && !current;
    deviceNote.textContent = t(missing ? "invite_missing" :
      snapshot.devices.length ? "invite_one" : "phone_empty");
    peopleSection.hidden = !snapshot.devices.length && !snapshot.device;
    remove.hidden = !snapshot.device;
    update();
  }
  function drawPeople() {
    if (!draft || !snapshot) return;
    // A saved offline person remains editable. Keep a new selection visible
    // if the person's card closes, but never send a stale grant.
    const accounts = new Map([...snapshot.allowed, ...draft.allowed.values(), ...online].map(p => [p.id,p]));
    const names = new Map();
    for (const p of accounts.values()) {
      const key = p.name.trim().toLowerCase();
      names.set(key, (names.get(key) || 0) + 1);
    }
    const focused = people.getRootNode().activeElement;
    const restore = people.contains(focused) && focused.value;
    people.replaceChildren(...Array.from(accounts.values(), item => {
      const saved = snapshot.allowed.some(p => p.id === item.id);
      const active = online.some(p => p.id === item.id);
      const ambiguous = names.get(item.name.trim().toLowerCase()) > 1;
      const row = choice(item, false, t(ambiguous ? "invite_duplicate" :
        active ? "radio_online" : saved ? "invite_saved" : "invite_gone"));
      if (ambiguous && !saved) row.dataset.ambiguous = "true";
      return row;
    }));
    if (restore) [...people.querySelectorAll("input")].find(i => i.value === restore)?.focus({preventScroll:true});
    share.hidden = enabled.checked && !paused.checked;
    share.textContent = t(!enabled.checked ? "app_enable" : "invite_resume");
    empty.textContent = !share.hidden ? t("invite_enable_help") : !accounts.size ? t("phone_select") : "";
    update();
  }
  function update() {
    if (!draft) return;
    const inputs = [...people.querySelectorAll("input")];
    const stale = inputs.some(i => i.checked && (i.closest("[data-ambiguous]") ||
      !snapshot.allowed.some(p => p.id === i.value) && !online.some(p => p.id === i.value)));
    const changed = draft.device !== snapshot.device || draft.allowed.size !== snapshot.allowed.length ||
      snapshot.allowed.some(p => !draft.allowed.has(p.id));
    count.textContent = String(draft.allowed.size);
    reload.disabled = close.disabled = back.disabled = share.disabled = busy;
    confirm.disabled = remove.disabled = busy || conflict;
    for (const el of devices.querySelectorAll("input")) el.disabled = busy || conflict;
    for (const input of inputs) input.disabled = busy || conflict ||
      !input.checked && (!!input.closest("[data-ambiguous]") || draft.allowed.size >= 32);
    save.disabled = busy || conflict || !changed || stale ||
      !snapshot.devices.some(p => p.id === draft.device);
    save.textContent = t(busy ? "invite_loading" : draft.allowed.size ? "phone_save" : "save_phone_only");
    if (["invite_gone","invite_pick","invite_duplicate"].some(key => notice.textContent === t(key))) {
      notice.textContent = "";
    }
    if (!busy && !conflict && !notice.textContent && warning.hidden && !peopleSection.hidden) {
      if (inputs.some(i => i.checked && i.closest("[data-ambiguous]"))) notice.textContent = t("invite_duplicate");
      else if (stale) notice.textContent = t("invite_gone");
      else if (!draft.allowed.size && draft.device) notice.textContent = t("invite_pick");
    }
  }
  function lock(value) {
    busy = value;
    sheet.setAttribute("aria-busy", String(busy));
    describe();
    update();
  }
  async function load(refresh = false) {
    if (busy || c.closed) return;
    lock(true);
    try {
      const result = await phone("settings");
      if (c.closed) return;
      snapshot = result;
      if (refresh && sheet.open) {
        if (conflict || draft.revision !== result.revision) {
          draft.device = result.device;
          draft.allowed = new Map(result.allowed.map(item => [item.id,item]));
          draft.revision = result.revision;
        }
        conflict = false;
        notice.textContent = "";
        drawDevices();
        drawPeople();
      }
    } catch {
      if (refresh) notice.textContent = t("phone_unavailable");
      else snapshot = null;
    } finally { lock(false); if (sheet.open) drawPeople(); }
  }
  async function commit(removing) {
    if (busy || !sheet.open || (removing ? confirm : save).disabled) return;
    lock(true);
    try {
      snapshot = await phone("save", {device:removing ? "" : draft.device,
        allowed:removing ? [] : [...draft.allowed.keys()], path:location.pathname,
        revision:draft.revision});
      if (c.closed) return;
      feedback.textContent = t(removing ? "invite_removed" : "phone_saved");
      sheet.close();
    } catch (err) {
      conflict = err?.code === "configuration_conflict";
      if (conflict) confirmRemoval(false);
      notice.textContent = t(conflict ? "invite_changed" : "phone_unavailable");
    } finally { lock(false); if (sheet.open) drawPeople(); }
  }
  sheet.oncancel = event => { if (busy) event.preventDefault(); };
  sheet.onclose = () => { if (!sheet.open) { draft = null; manage.focus({preventScroll:true}); } };
  const observer = new MutationObserver(() => {
    const open = !panel.hidden && c.dialog.open;
    if (open && !visible) { feedback.textContent = ""; load(); }
    if (!open) sheet.close();
    visible = open;
  });
  observer.observe(c.dialog, {attributes:true, attributeFilter:["open"]});
  observer.observe(panel, {attributes:true, attributeFilter:["hidden"]});
  describe();
  return {
    directory(rows) {
      online = rows;
      if (sheet.open && !busy) drawPeople();
    },
    dispose() { observer.disconnect(); sheet.close(); },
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
      <div class="kind" role="group"><button data-kind="people"></button><button data-kind="radio"></button><button data-kind="rooms"></button></div>
      <button class="radio-invite" hidden></button>
      <div class="targets" role="group"></div>
    </div><div class="talk-side">
      <h2></h2><div class="direction" role="status"></div>
      <div class="dial"><svg viewBox="0 0 280 280" aria-hidden="true"></svg>
      <button class="quick-talk"><ha-icon></ha-icon><span></span></button></div>
      <div class="footnote"></div>
      <form class="person-text" hidden>
        <label for="person-message"></label>
        <div><textarea id="person-message" rows="2"
          maxlength="500" autocomplete="off" required></textarea>
          <button type="submit" disabled></button></div>
        <output role="status"></output>
      </form>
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
  const radioButton = q("[data-kind=radio]"), invite = q(".radio-invite");
  radioButton.hidden = !supported;
  radioButton.textContent = t("radio_title");
  q("[data-kind=rooms]").textContent = t("ios_widget_rooms");
  q(".kind").setAttribute("aria-label", t("recipients"));
  targets.setAttribute("aria-label", t("recipients"));
  q("svg").innerHTML = Array.from({length:72}, (_, i) =>
    `<path transform="rotate(${i*5} 140 140)" d="M140 ${i%6 ? 9 : 4} V16"/>`).join("");
  let view, kind = "rooms", contacts = [], selectedContact, selectedRadio;
  let room = rooms.find(r => r.area_id === card._target) || rooms[0];
  let app, generation = 0;
  const enabled = document.createElement("input"), paused = document.createElement("input");
  enabled.type = paused.type = "checkbox";
  enabled.checked = supported && pref.read("calls") === "yes";
  paused.checked = pref.read("paused") === "yes";
  const person = () => contacts.find(item => item.id === (kind === "radio" ? selectedRadio : selectedContact));
  const roomTalk = root.querySelector("button.talk");
  const composer = q(".person-text"), draft = composer.querySelector("textarea");
  const sendText = composer.querySelector("button"), feedback = composer.querySelector("output");
  draft.placeholder = t("text_hint");
  sendText.textContent = t("send");
  const inbox = document.createElement("div");
  inbox.setAttribute("aria-live", "polite");
  header.after(inbox);
  function receiveText(event) {
    const note = document.createElement("div"), content = document.createElement("span");
    note.className = "person-note";
    content.textContent = event.name + " · " + event.message;
    const dismiss = document.createElement("button");
    dismiss.textContent = t("text_dismiss");
    dismiss.onclick = () => note.remove();
    note.append(content, dismiss);
    inbox.prepend(note);
    if (inbox.childElementCount > 5) inbox.lastChild.remove();
  }
  let destination = null, pending = false;
  function refreshText() {
    const contact = kind === "people" && view === "simple" ? person() : null;
    const id = contact?.id || null;
    if (destination !== id) {
      destination = id;
      draft.value = feedback.textContent = "";
    }
    composer.hidden = kind !== "people" || view !== "simple";
    const ready = !!(app?.id && (contact?.phone || contact?.accepts_text));
    composer.querySelector("label").textContent = !contact ? t("text_choose") :
      !ready ? t("text_reload", {name:contact.name}) :
      t(contact.phone ? "text_phone" : "text_app", {name:contact.name});
    draft.disabled = !ready || pending;
    sendText.disabled = draft.disabled || !draft.value.trim();
  }
  draft.oninput = refreshText;
  composer.onsubmit = async event => {
    event.preventDefault();
    const contact = person(), message = draft.value.trim(), station = app?.id;
    if (pending || !station || !message || !contact || contact.id !== destination ||
        kind !== "people" || view !== "simple" || document.hidden || draft.disabled) return;
    pending = true;
    feedback.textContent = t("text_sending");
    refreshText();
    const current = () => destination === contact.id && app?.id === station;
    try {
      await phone("message", {station_id:station, peer:contact.id, message});
      if (current()) {
        draft.value = "";
        feedback.textContent = t("text_sent", {name:contact.name});
      }
    } catch (err) {
      if (current()) feedback.textContent = err?.code === "station_busy" ?
        t("text_wait") : t("text_error");
    } finally {
      pending = false;
      refreshText();
    }
  };
  function labelDial() {
    refreshText();
    const direct = kind !== "rooms", active = direct ? person() : room;
    const live = roomTalk.classList.contains("live");
    const draining = !direct && card._live?.done && !card._live.ended;
    const choose = direct && !active && contacts.length > 0;
    const ready = direct || !!room;
    q("h2").textContent = active?.name || (direct ? t("app_calls") : t("app_no_rooms"));
    q(".direction").textContent = direct ? active ? t(active.phone ? "phone_link" : "app_private") :
      t(choose ? "app_choose" : !enabled.checked || paused.checked ? "app_off" : "app_empty") : room ? t("app_room") : "";
    q(".dial").hidden = !ready;
    dial.disabled = draining || choose || !ready || (!direct && roomTalk.disabled);
    dial.dataset.live = !direct && live;
    dial.querySelector("ha-icon").setAttribute("icon", direct ? active ? active.phone ? "mdi:bell-ring-outline" : "mdi:phone" : "mdi:tune-variant" : card._icons.talk);
    dial.querySelector("span").textContent = direct ? t(active ? active.phone ? "phone_ring" : "app_call" : choose ? "app_call" : "settings") :
      live || draining ? root.querySelector(".talk .label").textContent : card._idleLabel();
    q(".footnote").textContent = direct && active ? t("call_hint") : "";
    if (kind === "radio") {
      q("h2").textContent = active?.name || t("radio_title");
      if (choose) q(".direction").textContent = t("radio_choose");
      if (active && !active.phone) q(".direction").textContent = t(active.waiting ? "radio_ready" : "radio_help");
      if (!active?.phone && contacts.length) {
        dial.querySelector("ha-icon").setAttribute("icon", "mdi:radio-handheld");
        dial.querySelector("span").textContent = t("radio_join");
      }
      q(".footnote").textContent = active && !active.phone ? t("radio_privacy") : "";
    }
    quiet.hidden = !enabled.checked;
    quiet.setAttribute("aria-pressed", String(paused.checked));
  }
  function choices() {
    const direct = kind !== "rooms";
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
      if (kind === "radio") {
        const hint = document.createElement("small");
        hint.textContent = t(item.phone ? "phone_ring" : item.waiting ? "radio_ready" : "radio_online");
        b.append(hint);
      }
      b.setAttribute("aria-pressed", String(item === (direct ? person() : room)));
      b.onclick = () => {
        stopRoom();
        if (kind === "radio") selectedRadio = item.id;
        else if (direct) selectedContact = item.id;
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
    else refreshText();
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
  dial.onpointercancel = () => { if (roomButton()) card._discardCapture(); };
  dial.onpointerup = dial.onlostpointercapture = () => {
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
    if (kind !== "rooms") {
      if (kind === "radio" && person() && !person().phone) app.tune(person());
      else if (person()) app.call(person());
      else openPreferences();
    } else if (tap && roomButton()) {
      if (busy()) card._stop(e);
      else card._start(e, room);
    }
  };

  // Reuse the settings dialog, including its keyboard navigation.
  const tab = c.button("app_calls", () => c.settingsTab("app_calls"));
  c.decorateTab(tab, "app_calls");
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
  const error = c.note("");
  error.setAttribute("role", "status");

  const chirp = document.createElement("input");
  chirp.type = "checkbox";
  chirp.checked = pref.read("chirp") === "yes";
  chirp.onchange = () => pref.save("chirp", chirp.checked ? "yes" : "no");

  const phone = (action, options = {}) => card._hass.callWS({type:"roomcall/phone", action, ...options});
  const invitations = invitationSettings(c, panel, phone, enabled, paused, chirp, error);
  const diagnostics = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = t("radio_tools");
  const timing = document.createElement("input");
  const packets = document.createElement("input");
  const gate = document.createElement("input");
  for (const option of [timing, packets, gate]) option.type = "checkbox";
  timing.checked = pref.read("timing") === "yes";
  timing.onchange = () => pref.save("timing", timing.checked ? "yes" : "no");
  diagnostics.append(summary, c.field("radio_timing", timing), c.field("radio_packets", packets),
    c.field("radio_gate", gate), c.note(t("radio_local")));
  panel.append(diagnostics);
  function openPreferences() {
    c.openSettings("app_calls");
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
    <div class="btns"><button class="chip end"></button><button class="chip primary-action"></button></div>
    <button class="play-audio chip" hidden></button>
    <div class="quality" hidden></div><div class="turn-times" hidden></div><p class="note"></p></div></div>`;
  const get = selector => box.querySelector(selector);
  const picker = get(".picker"), mic = get(".mic"), answer = get(".primary-action"), end = get(".end");
  get("header button").setAttribute("aria-label", t("close"));
  get("h2").textContent = t("app_private");
  get(".note").textContent = t("app_hint");
  const play = get(".play-audio");
  play.textContent = t("radio_play");
  play.onclick = () => app?.playAudio();
  const phoneIcon = icon => {
    const element = document.createElement("ha-icon");
    element.setAttribute("icon", "mdi:" + icon);
    element.setAttribute("aria-hidden", "true");
    return element;
  };
  answer.append(phoneIcon("phone"), t("answer"));
  function drawPicker() {
    picker.replaceChildren(...contacts.map(item => {
      const button = c.button(item.phone ? "phone_ring" : "app_call", () => app.call(item));
      button.classList.add("contact");
      button.style.marginTop = "10px";
      const name = document.createElement("span");
      name.textContent = item.name;
      button.prepend(name);
      return button;
    }));
    if (!contacts.length) picker.append(c.note(t("app_empty")));
  }
  function directory(rows, invitable = []) {
    contacts = rows;
    if (!rows.some(item => item.id === selectedRadio)) selectedRadio = null;
    if (app?.tuned && !rows.some(item => item.id === app.tuned)) {
      app.tuned = null;
      show("expired");
    }
    const waiting = rows.find(item => item.waiting);
    invite.hidden = !waiting;
    invite.textContent = waiting ? t("radio_invite", {name:waiting.name}) : "";
    invite.onclick = () => {
      if (!waiting || !contacts.includes(waiting)) return;
      selectedRadio = waiting.id;
      radioButton.click();
    };
    invitations.directory(invitable);
    // Only preselect when first opening People. A vanished station must
    // never redirect the next press to a different account or device.
    if (selectedContact === undefined && rows.length) selectedContact = rows[0].id;
    else if (!person() && selectedContact !== undefined) selectedContact = null;
    if (kind !== "rooms") choices();
    if (box.open && state === "pick") drawPicker();
    error.textContent = enabled.checked && !paused.checked && !rows.length ? t("app_empty") : "";
  }
  let handled = "";
  function checkInvite() {
    const ref = new URLSearchParams(location.search).get("roomcall_invite");
    if (!ref || !/^[A-Za-z0-9_-]{24}$/.test(ref) || handled === ref || document.hidden ||
        busy() || app?.session || c.station?.session || state !== "off") return;
    if (!enabled.checked || paused.checked) { openPreferences(); return; }
    if (!app?.id) return;
    const current = app;
    handled = ref;
    current.claiming = ref;
    phone("claim", {ref, station_id:app.id}).catch(() => {
      current.claiming = null;
      if (app !== current || state !== "off") return;
      peerName = "";
      show("expired");
    });
  }
  let state = "off", peerName, connectTimer, pointer, key;
  function show(next) {
    clearTimeout(connectTimer);
    state = next;
    box.dataset.stage = next;
    if (state === "connecting") connectTimer = setTimeout(() => app?.fail(
      app?.relay ? t("relay_timeout") :
      t("call_timeout")
    ), 25000);
    const live = next === "send", remote = next === "listen";
    picker.hidden = next !== "pick";
    get(".session").hidden = !picker.hidden;
    get("h3").textContent = peerName || "";
    const radio = !!(app?.radio || app?.tuned);
    get("h2").textContent = t(radio ? "radio_title" : "app_private");
    box.setAttribute("aria-label", get("h2").textContent);
    const duplex = !!app?.duplex;
    get(".note").textContent = duplex || next === "ring" || next === "notify" ?
      (app.relay ? t("relay_call") :
        t("call_hint")) : app?.relay ?
      t("relay_radio") :
      t(radio ? "radio_privacy" : "app_hint");
    get("[role=status]").textContent = ({
      ring:t("calling"), notify:t("phone_waiting"), expired:t("phone_expired"), incoming:t("phone_incoming"), connecting:t("ios_connecting_audio"),
      waiting:t("radio_wait"), ready:t("app_muted"), send:duplex ? t("call_live") : t("app_speaking"), listen:t("app_listen"), failed:t("app_error"),
      standby:t("radio_standby"), declined:t("radio_declined"),
    })[next] || "";
    const connected = ["ready", "send", "listen", "waiting"].includes(next);
    get(".quality").hidden = !connected || view === "simple" || !!app?.relay;
    get(".turn-times").hidden = !connected || view === "simple" || !timing.checked || duplex || !!app?.relay;
    get(".note").hidden = ["expired","declined","replied"].includes(next);
    mic.hidden = !connected;
    mic.disabled = remote;
    mic.dataset.live = String(live);
    mic.setAttribute("aria-busy", String(next === "waiting"));
    mic.querySelector("span").textContent = duplex ? (live ? t("call_mute") : t("call_unmute")) : next === "waiting" ? t("radio_wait") : remote ? t("app_listen") :
      live ? t("app_stop") : t(tap ? "tap_to_talk" : "ios_hold_to_talk");
    mic.querySelector("ha-icon").setAttribute("icon", duplex ? (live ? "mdi:microphone-off" : "mdi:microphone") : remote ? "mdi:volume-high" : card._icons.talk);
    answer.hidden = next !== "incoming";
    end.textContent = t(["failed","expired"].includes(next) ? "close" : ["ring","notify","incoming"].includes(next) ? "cancel" : "hangup");
    if (next === "incoming") end.replaceChildren(phoneIcon("phone-hangup"),t("phone_decline"));
    if (radio) end.textContent = t("radio_leave");
    if (["replied","declined","expired","failed"].includes(next)) end.textContent = t("close");
    if (!box.open) {
      c.dialog.close();
      c.settingsRoot.append(box);
      box.showModal();
    }
  }
  function reset() {
    clearTimeout(connectTimer);
    pointer = key = null;
    get("[role=status]").textContent = "";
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
      const subscribe = options => connection.subscribeMessage(event => {
        if (this !== app) return;
        if (event.type === "message" && event.station_id === this.id) {
          receiveText(event);
          return;
        }
        if (event.type === "contacts") {
          if (this.id && this.id !== event.station_id) this.cleanup();
          this.id = event.station_id;
          directory(event.contacts, event.invitable);
          checkInvite();
          return;
        }
        if (event.station_id === this.id) this.event(event).catch(() => {
          if (event.id === this.session) this.fail();
        });
      }, {type:"roomcall/app_station", ...options});
      const options = card._config.numbered_turns === false ? {} : {numbered_turns:true};
      const unsubscribe = await subscribe({...options, accepts_text:true, relay_audio:true, duplex:true}).catch(error => {
        if (error?.code !== "invalid_format" || this !== app) throw error;
        return subscribe({...options, accepts_text:true, relay_audio:true});
      }).catch(error => {
        if (error?.code !== "invalid_format" || this !== app) throw error;
        return subscribe({...options, accepts_text:true});
      }).catch(error => {
        if (error?.code !== "invalid_format" || this !== app) throw error;
        return subscribe(options);
      }).catch(error => {
        if (error?.code !== "invalid_format" || this !== app) throw error;
        return subscribe({});
      });
      if (this !== app) unsubscribe();
      else this.unsubscribe = unsubscribe;
    }
    fail(reason) {
      if (this !== app) return;
      this.hangup();
      show("failed");
      if (reason) get("[role=status]").textContent = reason;
    }
    async tune(contact) {
      if (!this.id || this.session || state !== "off" || busy() || c.station?.session ||
          document.hidden || contact.phone || !contacts.includes(contact)) return;
      peerName = contact.name;
      this.warmOutput();
      this.tuned = contact.id;
      show("standby");
      try { await this.command("tune", {peer:contact.id, session_id:""}); }
      catch { if (this === app && this.tuned === contact.id) { this.tuned = null; this.fail(); } }
    }
    async call(contact) {
      if (!contacts.some(item => item.id === contact.id)) return;
      if (!this.id || this.session || busy() || c.station?.session || document.hidden) return;
      peerName = contact.name;
      this.warmOutput();
      show(contact.phone ? "notify" : "ring");
      try {
        if (contact.phone) await phone("ring", {station_id:this.id, peer:contact.id});
        else await this.command("call", {peer:contact.id, session_id:""});
      } catch { if (state === "ring" || state === "notify") this.fail(); }
    }
    // Open the output context while a tap can still unlock playback on mobile.
    warmOutput() {
      try {
        this.output ??= new AudioContext();
        this.output.resume().catch(() => {});
      } catch { /* A direct call can still work. */ }
    }
    requestRelay(peer) {
      if (this.peer !== peer || this.relay || this.requested || state !== "connecting") return;
      if (peer.connectionState === "connected" || !peer.remoteDescription) return;
      this.requested = true;
      const session = this.session;
      this.command("relay").catch(() => {
        if (session === this.session && !this.relay && state === "connecting")
          this.fail(t("relay_reload"));
      });
    }
    async startRelay() {
      if (this.relay || !this.session || document.hidden || !box.open) return;
      const session = this.session;
      // A late fallback request must preserve an intentional local mute.
      this.keepMuted = this.duplex && state === "ready";
      this.relay = true;
      clearTimeout(this.fallback);
      clearTimeout(this.poll);
      this.turns?.close();
      this.turns = null;
      const peer = this.peer;
      this.peer = null;
      peer?.close();
      if (this.audio) {
        this.audio.srcObject = null;
        this.audio.remove();
        this.audio = null;
      }
      pointer = key = null;
      show("connecting");
      const current = () => this === app && this.session === session && this.relay && !document.hidden;
      this.warmOutput();
      const ctx = this.output;
      if (!ctx?.audioWorklet) {
        this.fail(t("relay_browser"));
        return;
      }
      play.hidden = ctx.state === "running";
      try { await card._loadCallPCM(ctx); }
      catch {
        if (current()) this.fail(t("relay_load"));
        return;
      }
      if (!current()) return;
      this.nextSound = 0;
      this.inFlight = 0;
      this.turns = new (this.duplex ? DuplexCall : TalkTurns)({
        available:() => current() && this.relayReady && box.open,
        prepare:async held => {
          this.warmOutput();
          if (this.stream?.getAudioTracks().some(track => track.readyState === "live")) return;
          let local;
          try {
            local = await navigator.mediaDevices.getUserMedia({audio:{
              echoCancellation:true, noiseSuppression:true, autoGainControl:true
            }});
          } catch (error) {
            if (held()) this.micError(error);
            throw error;
          }
          if (!held()) { local.getTracks().forEach(track => track.stop()); return; }
          this.stream = local;
          for (const track of local.getAudioTracks()) {
            track.enabled = false;
            track.onended = () => { if (this.stream === local) this.hangup(); };
          }
        },
        command:(action, extra) => this.command(action, extra),
        show:next => { if (current()) show(next); },
        transmit:live => {
          if (!live) {
            this.stopFrames();
            pointer = key = null;
            return;
          }
          if (!current() || !this.stream || !this.turns.active) return;
          if (ctx.state !== "running") {
            play.hidden = false;
            queueMicrotask(() => { if (current()) this.turns.release(); });
            return;
          }
          const turn = this.turns.active;
          const node = this.encoder = new AudioWorkletNode(ctx, "roomcall-pcm16");
          const source = this.source = ctx.createMediaStreamSource(this.stream);
          node.onprocessorerror = () => { if (node === this.encoder) this.fail(); };
          node.port.onmessage = ({data}) => {
            if (!current() || this.encoder !== node || !data || this.turns?.active !== turn) return;
            if (this.inFlight >= 12) return;
            const pcm = btoa(String.fromCharCode(...new Uint8Array(data)));
            this.inFlight++;
            this.command("audio", this.duplex ? {pcm} : {turn, pcm}).catch(err => {
              if (current() && this.encoder === node && err?.code !== "station_busy")
                this.fail(t("relay_lost"));
            }).finally(() => { if (current()) this.inFlight--; });
          };
          const mute = this.silent = ctx.createGain();
          mute.gain.value = 0;
          source.connect(node).connect(mute).connect(ctx.destination);
          this.stream.getAudioTracks().forEach(track => { track.enabled = true; });
        },
        receive:() => {},
        fail:() => { if (current()) this.fail(t("relay_turn")); }
      });
      play.hidden = ctx.state === "running";
      ctx.onstatechange = () => {
        if (!current()) return;
        play.hidden = ctx.state === "running";
        if (!play.hidden) this.turns?.release();
      };
      await this.command("relay_ready");
    }
    stopFrames() {
      this.stream?.getAudioTracks().forEach(track => { track.enabled = false; });
      if (this.radio) {
        this.stream?.getTracks().forEach(track => track.stop());
        this.stream = null;
      }
      if (this.encoder) {
        this.encoder.port.onmessage = null;
        this.encoder.port.postMessage("finish");
        this.encoder.disconnect();
        this.source.disconnect();
        this.silent.disconnect();
        this.encoder = this.source = this.silent = null;
      }
    }
    playFrame(event) {
      const ctx = this.output;
      if (!this.relayReady || !this.turns?.listening || (!this.duplex && event.turn !== this.turns.latest) ||
          document.hidden || !box.open || event.pcm?.length !== 1708) return;
      if (ctx.state !== "running") { play.hidden = false; return; }
      const now = ctx.currentTime;
      if (this.nextSound > now + .42) return;
      const bytes = Uint8Array.from(atob(event.pcm), s => s.charCodeAt(0));
      if (bytes.length !== 1280) return;
      const samples = new Int16Array(bytes.buffer);
      const buffer = ctx.createBuffer(1, samples.length, 16000);
      const channel = buffer.getChannelData(0);
      for (let i=0; i<samples.length; i++) channel[i] = samples[i] / 32768;
      const sound = ctx.createBufferSource();
      sound.buffer = buffer;
      sound.connect(ctx.destination);
      if (this.nextSound < now + .005) this.nextSound = now + .085;
      sound.start(this.nextSound);
      this.nextSound += buffer.duration;
    }
    micError(error) {
      this.fail(["NotAllowedError","SecurityError"].includes(error?.name) ?
        t("call_permission") :
        t("call_mic_error"));
    }
    async media(answering = false) {
      const session = this.session;
      const peer = this.peer = new RTCPeerConnection({iceServers:[]});
      const radio = this.radio;
      const capture = () => navigator.mediaDevices.getUserMedia({audio:{
        echoCancellation:true, noiseSuppression:true, autoGainControl:true
      }});
      let codecs = [];
      try { codecs = window.RTCRtpReceiver?.getCapabilities?.("audio")?.codecs || []; }
      catch { /* Defaults work when capabilities are unavailable. */ }
      // Reserve the audio section in SDP without opening either microphone.
      // Keep the private transport warm. Only the current press can attach a track.
      // The answering browser must use the offered transceiver. Creating
      // another one before the offer arrives negotiates a one-way channel.
      let sender = radio && !answering ? peer.addTransceiver("audio", {direction:"sendrecv"}).sender : null;
      let stream = null;
      if (!radio) {
        try { stream = await capture(); }
        catch (error) {
          if (this.session === session && this.peer === peer) this.micError(error);
          return false;
        }
      }
      if (!session || this.session !== session || this !== app || document.hidden || peer !== this.peer) {
        stream?.getTracks().forEach(track => track.stop());
        return false;
      }
      this.stream = stream;
      this.turns = new (this.duplex ? DuplexCall : TalkTurns)({
        prepare:radio ? async current => {
          if (chirp.checked && !this.tone) {
            try { this.tone = new AudioContext(); } catch { /* optional */ }
          }
          let local;
          try { local = await capture(); }
          catch (error) { if (current()) this.micError(error); throw error; }
          if (!current()) { local.getTracks().forEach(track => track.stop()); return; }
          this.stream = local;
          const track = local.getAudioTracks()[0];
          track.enabled = false;
          track.onended = () => { if (this.stream === local) this.hangup(); };
          await sender.replaceTrack(track);
        } : null,
        available:() => this.peer === peer && peer.connectionState === "connected" &&
          this === app && this.session === session && !document.hidden && box.open,
        command:(action, extra) => this.command(action, extra),
        show:next => { if (peer.connectionState === "connected") show(next); },
        transmit:live => {
          this.stream?.getAudioTracks().forEach(track => { track.enabled = live; });
          if (!live && radio && this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
            sender.replaceTrack(null).catch(() => { if (this.peer === peer) this.fail(); });
          }
          if (live && this.tone?.state === "running") {
            const ctx = this.tone, note = ctx.createOscillator(), gain = ctx.createGain();
            note.frequency.value = 880;
            gain.gain.setValueAtTime(.045, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + .06);
            note.connect(gain).connect(ctx.destination);
            note.start(); note.stop(ctx.currentTime + .06);
          }
          if (!live) pointer = key = null;
          else try { navigator.vibrate?.(12); } catch { /* Optional. */ }
        },
        receive:live => { if (this.audio && gate.checked) this.audio.muted = !live; },
        diagnostics:timing.checked && view === "advanced",
        stats:values => {
          const recent = samples => samples.slice(-3).join(" / ") || "—";
          get(".turn-times").textContent = t("radio_measure", {
            grant:recent(values.grant), release:recent(values.release)
          });
        },
        fail:() => { if (this.peer === peer) this.fail(); },
      });
      for (const track of stream?.getAudioTracks() || []) {
        track.enabled = false;
        track.onended = () => { if (this.peer === peer) this.hangup(); };
        peer.addTrack(track, stream);
      }
      // Keep every negotiated fallback. Prefer Opus when the browser exposes it.
      const opus = codec => codec.mimeType.toLowerCase() === "audio/opus";
      if (codecs.some(opus)) {
        try { peer.getTransceivers()[0]?.setCodecPreferences?.([...codecs.filter(opus), ...codecs.filter(c => !opus(c))]); }
        catch { /* Keep browser defaults if the sender has a narrower codec list. */ }
      }
      peer.onicecandidate = event => {
        if (event.candidate && peer === this.peer) {
          this.command("signal", {signal:{candidate:event.candidate.toJSON()}})
            .catch(() => { if (peer === this.peer) this.fail(); });
        }
      };
      peer.ontrack = event => {
        if (peer !== this.peer) return;
        if (radio && answering) {
          event.transceiver.direction = "sendrecv";
          sender = event.transceiver.sender;
        }
        const audio = this.audio = document.createElement("audio");
        audio.muted = gate.checked && !this.turns.listening;
        audio.srcObject = event.streams[0] || new MediaStream([event.track]);
        audio.autoplay = true;
        get(".session").append(audio);
        this.playAudio();
      };
      peer.onconnectionstatechange = () => {
        if (peer !== this.peer) return;
        if (peer.connectionState === "connected" && state === "connecting") {
          if (this.duplex) this.turns.start();
          else show(this.turns.listening ? "listen" : "ready");
          if (view === "advanced") this.quality(peer);
        }
        if (["failed", "disconnected"].includes(peer.connectionState)) {
          if (state === "connecting" && peer.remoteDescription) this.requestRelay(peer);
          else this.fail(t("call_lost"));
        }
      };
      return true;
    }
    async playAudio() {
      if (this.relay) { this.warmOutput(); return; }
      const audio = this.audio;
      if (!audio) return;
      try {
        await audio.play();
        if (this.audio === audio) play.hidden = true;
      } catch {
        if (this.audio === audio) play.hidden = false;
      }
    }
    async quality(peer) {
      let label = "";
      try {
        const stats = await peer.getStats();
        const rows = [...stats.values()];
        const transport = rows.find(r => r.type === "transport" && r.selectedCandidatePairId);
        const pair = stats.get(transport?.selectedCandidatePairId) ||
          rows.find(r => r.type === "candidate-pair" && r.nominated && r.state === "succeeded");
        const outgoing = rows.find(r => r.type === "outbound-rtp" && r.kind === "audio");
        const codec = stats.get(outgoing?.codecId)?.mimeType?.split("/")[1];
        const rtt = pair?.currentRoundTripTime;
        label = [codec?.toUpperCase(), Number.isFinite(rtt) && t("phone_metrics") + " · " +
          (rtt < 0.001 ? "<1" : Math.round(1000 * rtt)) + " ms",
          timing.checked && inboundAudioStats(rows, t)].filter(Boolean).join("  /  ");
      } catch { /* Some WebViews omit WebRTC statistics. */ }
      if (this.peer !== peer) return;
      get(".quality").textContent = label;
      this.poll = setTimeout(() => this.quality(peer), state === "ready" ? 9000 : 3000);
    }
    async accept() {
      if (state !== "incoming") return;
      this.warmOutput();
      show("connecting");
      const session = this.session;
      try { if (await this.media(true)) await this.command("answer"); }
      catch { if (this.session === session) this.fail(); }
    }
    async event(event) {
      if (event.type === "incoming" || event.type === "calling") {
        const paired = event.radio_peer && event.radio_peer === this.tuned && state === "standby";
        const joined = event.joined && this.claiming && state === "off";
        this.duplex = !!event.duplex && !paired && !joined;
        this.session = event.id;
        this.claiming = null;
        if (document.hidden || busy() || c.station?.session || (event.radio_peer && !paired) ||
            (event.type === "calling" && !paired && !["ring","notify"].includes(state))) {
          await this.hangup();
        } else if (paired || joined) {
          this.tuned = null;
          this.radio = true;
          if (event.type === "incoming") {
            peerName = event.from;
            state = "incoming";
            await this.accept();
          } else show("connecting");
        } else if (event.type === "incoming") {
          peerName = event.from;
          show("incoming");
        }
      } else if (event.id === this.session) {
        if (event.type === "relay") {
          await this.startRelay();
        } else if (event.type === "relay_ready" && this.relay && !this.relayReady && this.turns) {
          this.relayReady = true;
          if (this.duplex && !this.keepMuted) this.turns.start();
          else show("ready");
        } else if (event.type === "audio") {
          this.playFrame(event);
        } else if (event.type === "accepted") {
          if (event.radio) this.radio = true;
          this.duplex = !!event.duplex && !this.radio;
          show("connecting");
          if (await this.media()) await super.event(event);
        } else if (event.type === "speaking" || event.type === "muted") {
          if (!this.duplex) this.turns?.remote(event);
        } else if (event.type === "signal") {
          // Lab only. Request 10 ms on the remote audio description, leaving
          // the browser's own local description and other media untouched.
          const desc = event.signal?.description;
          if (packets.checked && desc && typeof desc.sdp === "string" &&
              /^m=audio /m.test(desc.sdp) && !/^m=(?!audio )/m.test(desc.sdp)) {
            const sdp = desc.sdp.replace(/^a:ptime:.*\r\n/gm, "")
              .replace(/^(m=audio .*\r\n)/m, "$1a=ptime:10\r\n");
            event = {...event, signal:{description:{type:desc.type, sdp}}};
          }
          if (this.relay) return;
          const peer = this.peer;
          await super.event(event);
          if (desc && peer && this.peer === peer && state === "connecting") {
            clearTimeout(this.fallback);
            this.fallback = setTimeout(() => this.requestRelay(peer), 6000);
          }
        } else if (event.type === "reply") this.reply = event.text;
        else if (event.type === "ended") {
          const reply = this.reply;
          this.cleanup();
          if (["replied", "declined"].includes(event.reason)) {
            show(event.reason);
            if (reply) get("[role=status]").textContent = reply;
          }
        }
      }
    }
    cleanup() {
      clearTimeout(this.fallback);
      this.stopFrames();
      this.duplex = this.relay = this.relayReady = this.requested = false;
      if (this.output) {
        this.output.onstatechange = null;
        this.output.close().catch(() => {});
        this.output = null;
      }
      this.tuned = this.claiming = this.radio = this.reply = null;
      this.tone?.close().catch(() => {});
      this.tone = null;
      this.turns?.close();
      this.turns = null;
      play.hidden = true;
      get(".turn-times").textContent = "";
      clearTimeout(this.poll);
      get(".quality").textContent = "";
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
    if (app?.tuned && !app.session) {
      app.tuned = null;
      app.command("tune", {peer:"", session_id:""}).catch(() => sync());
    }
    if (app?.session) app.hangup();
    else reset();
  }
  answer.onclick = () => app?.accept();
  get("header button").onclick = end.onclick = hangup;
  box.oncancel = hangup;
  mic.oncontextmenu = e => e.preventDefault();
  mic.onpointerdown = e => {
    if (app?.duplex || tap || !e.isPrimary || e.button !== 0 || state !== "ready") return;
    mic.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    app.turns?.press();
  };
  mic.onpointerup = mic.onlostpointercapture = mic.onpointercancel = e => {
    if (e.pointerId === pointer) app?.turns?.release();
  };
  mic.onkeydown = e => {
    if (app?.duplex) { if (e.repeat) e.preventDefault(); return; }
    if (!["Enter"," "].includes(e.key)) return;
    if (e.repeat || !tap) e.preventDefault();
    if (!e.repeat && !tap && state === "ready") { key = e.key; app.turns?.press(); }
  };
  mic.onkeyup = e => { if (key === e.key) app?.turns?.release(); };
  mic.onblur = () => { if (!app?.duplex) app?.turns?.release(); };
  mic.onclick = () => {
    if (app?.duplex) {
      if (state === "send") app.turns.release();
      else if (state === "ready") { app.warmOutput(); app.turns.start(); }
      return;
    }
    if (!tap) return;
    if (state === "send" || state === "waiting") app.turns?.release();
    else app.turns?.press();
  };
  function disconnect() {
    inbox.replaceChildren();
    const previous = app;
    app = null;
    previous?.close();
    reset();
    directory([]);
  }
  function sync() {
    generation++;
    disconnect();
    paused.disabled = chirp.disabled = !enabled.checked;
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
    c.settingsTabs.firstElementChild.after(tab);
    c.panels.phone.after(panel);
    c.nav.classList.add("has-call");
    c.nav.lastElementChild.before(entry);
    enabled.onchange = () => { pref.save("calls", enabled.checked ? "yes" : "no"); sync(); };
    paused.onchange = () => { pref.save("paused", paused.checked ? "yes" : "no"); sync(); };
    quiet.onclick = () => paused.click();
    connection.addEventListener?.("disconnected", offline);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("blur", blur);
    window.addEventListener("location-changed", checkInvite);
    window.addEventListener("popstate", checkInvite);
    sync();
    checkInvite();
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
      invitations.dispose();
      window.removeEventListener("location-changed", checkInvite);
      window.removeEventListener("popstate", checkInvite);
      window.removeEventListener("blur", blur);
      connection.removeEventListener?.("disconnected", offline);
      document.removeEventListener("visibilitychange", visibility);
      disconnect();
      inbox.remove();
      header.remove();
      simple.remove();
      style.remove();
    }
  };
}
