/* Communication controls share the integration's translated, validated command API. */
function randomId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

  // getRandomValues is available even on plain HTTP.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

export class RoomCallControls {
  constructor(card, strings, preloaded = null) {
    this.card = card;
    this.strings = strings;
    this.timers = new Set();
    this.root = document.createElement("section");
    this.root.className = "communication";
    const style = document.createElement("style");
    style.textContent = `
      .communication { display:grid; gap:10px; min-width:0 }
      .communication nav { display:flex; gap:6px; flex-wrap:wrap }
      .communication textarea,.communication select,.shortcut-builder input[type=password] { font:inherit; color:var(--primary-text-color);
        background:var(--card-background-color); border:1px solid var(--divider-color);
        border-radius:8px; padding:10px; width:100%; box-sizing:border-box; min-width:0 }
      .communication textarea { min-height:80px; resize:vertical }
      .communication form { display:grid; gap:10px }
      .communication [hidden] { display:none!important }
      .communication details { font-size:13px; line-height:1.5 }
      .communication summary { cursor:pointer; padding:6px 0 }
      .communication .setup-content { display:grid; gap:8px; padding-top:8px }
      .communication .test-row { display:flex; align-items:center; flex-wrap:wrap; gap:6px }
      .communication .result,.communication .settings-result { overflow-wrap:anywhere; white-space:pre-wrap }
      .communication ol { min-width:0; margin:0; padding-inline-start:24px; overflow-wrap:anywhere; }
      .communication button { min-height:44px; min-width:44px }
      .communication button:disabled { opacity:.5; cursor:not-allowed }
      .communication nav[data-toolbar] { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)) 44px; gap:4px;
        background:var(--secondary-background-color,var(--card-background-color)); padding:4px; border-radius:14px; }
      .communication nav[data-toolbar] button { justify-content:center; padding:6px; border-color:transparent; border-radius:10px; }
      .communication nav[data-toolbar] button[aria-pressed=true] { background:var(--primary-color); color:var(--text-primary-color,#fff); }
      .communication .primary-action,.communication [role=tab][aria-selected=true] { background:var(--primary-color); color:var(--text-primary-color,#fff); border-color:var(--primary-color); }
      .communication dialog { color:var(--primary-text-color); background:var(--card-background-color);
        border:1px solid var(--divider-color); border-radius:20px; padding:0;
        width:min(840px,calc(100vw - 24px)); max-width:none; max-height:calc(100dvh - 32px);
        box-sizing:border-box; box-shadow:var(--ha-card-box-shadow,0 16px 60px #0005); }
      .communication dialog::backdrop { background:rgb(0 0 0 / .48); }
      .communication dialog[open] { display:grid; grid-template-rows:auto minmax(0,1fr); }
      .settings-heading { display:flex; align-items:center; justify-content:space-between; gap:12px;
        padding:16px 20px; border-bottom:1px solid var(--divider-color); }
      .settings-heading h2 { margin:0; font-size:1.125rem; min-width:0; overflow-wrap:anywhere; }
      .settings-body { padding:16px 20px max(20px,env(safe-area-inset-bottom)); overflow:auto;
        min-height:0; min-width:0; }
      .settings-body nav { margin-bottom:16px; }
      .settings-body [role=tabpanel] { min-width:0; }
      .communication.settings-surface { display:contents; }
      .setup-review { overflow-wrap:anywhere; }
      .shortcut-builder,.shortcut-instructions { display:grid; gap:12px; min-width:0; }
      .panel-section { display:grid; gap:10px; min-width:0; margin-bottom:12px; padding:14px;
        border:1px solid var(--divider-color); border-radius:14px; }
      .panel-section h3 { margin:0; font-size:0.9375rem; font-weight:600; }
      .phone-qr { width:min(100%, 240px); justify-self:center; border-radius:12px; overflow:hidden; }
      .phone-qr svg { display:block; width:100%; height:auto; }
      .phone-open { justify-content:center; text-decoration:none; }
      .panel-field { display:grid; gap:6px; min-width:0; color:var(--secondary-text-color); font-size:0.8125rem; }
      .panel-note { margin:0; color:var(--secondary-text-color); font-size:0.875rem; overflow-wrap:anywhere; }
      .message-row { display:grid; gap:8px; padding-top:10px; border-top:1px solid var(--divider-color); }
      .message-row p { margin:0; overflow-wrap:anywhere; }
      .shortcut-builder label { display:grid; gap:6px; min-width:0; }
      .shortcut-builder .remote-consent { display:flex; align-items:flex-start; gap:8px; }
      .shortcut-builder p { margin:0; overflow-wrap:anywhere; }
      .shortcut-builder code { white-space:pre-wrap; overflow-wrap:anywhere; }

      .setup-review ul { padding-inline-start:20px; }
      .setup-wizard input[type=checkbox] { width:20px; height:20px; flex-shrink:0; }
      .setup-wizard label { min-height:44px; display:flex; align-items:center; gap:8px; }
      .communication form label { min-height:44px; }
      .communication input[type=checkbox] { width:20px; height:20px; }
      .setup-wizard label:has(select),.setup-wizard label:has(input[type=number]) { display:grid; }
      @media (max-width:400px) { .settings-heading,.settings-body { padding-inline:14px; } }
      .setup-wizard { display:grid; gap:10px; margin:12px 0; min-width:0 }
      .setup-wizard fieldset { min-inline-size:0; display:grid; gap:8px;
        border:1px solid var(--divider-color); border-radius:8px; padding:10px }
      .setup-wizard label { overflow-wrap:anywhere }
      .setup-wizard input[type=number] { width:100%; box-sizing:border-box; font:inherit;
        color:var(--primary-text-color); background:var(--card-background-color);
        border:1px solid var(--divider-color); border-radius:8px; padding:10px }
      .setup-wizard .wizard-status { overflow-wrap:anywhere; white-space:pre-wrap }
      .communication button:focus-visible,.communication summary:focus-visible {
        outline:2px solid var(--primary-color); outline-offset:3px }
      @media(prefers-reduced-motion:reduce) { button.talk { transition:none } }
      /* Common navigation and form surfaces for the six settings pages. */
      .communication .rc-settings {
        --line:color-mix(in srgb,var(--primary-text-color) 13%,transparent);
        --group:color-mix(in srgb,var(--primary-text-color) 5%,var(--card-background-color));
        --accent-bg:color-mix(in srgb,var(--primary-color) 16%,var(--card-background-color));
        --inset:22px;
        width:min(960px,calc(100vw - 40px));height:min(756px,calc(100dvh - 44px));
        background:var(--card-background-color);backdrop-filter:var(--rc-blur,none);
        border-color:var(--line);border-radius:24px;font-family:var(--rc-font,inherit);
        font-size:1rem;text-align:start;overflow:hidden;overflow-wrap:anywhere }
      .rc-settings * {box-sizing:border-box}
      .rc-settings>.settings-heading {padding:12px var(--inset);border-color:var(--line)}
      .rc-settings>.settings-heading h2 {font-size:1.24rem;letter-spacing:-.025em;line-height:1.27}
      .rc-settings>.settings-heading .chip {justify-content:center;border:0;border-radius:50%;
        padding:0;min-width:44px;background:var(--group);--mdc-icon-size:21px}
      .rc-settings .settings-stage {display:grid;grid-template-columns:minmax(205px,29%) minmax(0,1fr);min-height:0}
      .rc-settings .settings-body {padding:var(--inset);overscroll-behavior:contain;scroll-padding:14px}
      .rc-settings .settings-stage>[role=tablist] {display:flex;flex-direction:column;flex-wrap:nowrap;
        padding:16px 10px;gap:5px;overflow:auto;overscroll-behavior:contain;border-inline-end:1px solid var(--line)}
      .rc-settings [role=tablist] button[role=tab] {display:grid;grid-template-columns:36px minmax(0,1fr);
        align-items:center;gap:10px;min-height:58px;flex:none;width:100%;padding:10px;border:0;
        background:none;color:var(--primary-text-color);cursor:pointer;font:inherit;font-size:.92rem;font-weight:550;
        line-height:1.28;border-radius:14px;text-align:start;white-space:normal}
      .rc-settings [role=tablist] [role=tab][aria-selected=true] {background:var(--accent-bg);font-weight:680}
      .rc-settings [role=tablist] [role=tab]:hover {background:var(--group)}
      .rc-settings .nav-mark,.rc-settings .speaker-mark {display:grid;place-items:center;
        width:36px;height:36px;border-radius:11px;background:var(--group);--mdc-icon-size:21px}
      .rc-settings [aria-selected=true] .nav-mark,.rc-settings .nav-mark {
        background:var(--rc-selected,var(--primary-color));color:var(--rc-on-selected,var(--text-primary-color))}
      :host([appearance="glass"]) .rc-settings .nav-mark {background:var(--mark,#087aec);color:white}
      :host([appearance="glass"]) .rc-settings [data-panel="app_calls"] {--mark:#078371}
      :host([appearance="glass"]) .rc-settings [data-panel="shortcuts"] {--mark:#7254d4}
      :host([appearance="glass"]) .rc-settings [data-panel="stations"] {--mark:#b95416}
      :host([appearance="glass"]) .rc-settings [data-panel="voicemail"] {--mark:#c13360}
      :host([appearance="glass"]) .rc-settings [data-panel="phone"] {--mark:#516179}
      .rc-settings .nav-arrow,.rc-settings .settings-back,.rc-settings .nav-caption {display:none}
      .rc-settings .settings-body:before {content:attr(data-title);display:block;font-size:1.45rem;
        line-height:1.25;letter-spacing:-.025em;font-weight:670;margin-bottom:18px}
      .rc-settings .settings-result:not(:empty),.rc-settings .wizard-status:not(:empty) {
        border-inline-start:3px solid var(--primary-color);padding:4px 10px;line-height:1.45;font-size:.9rem}
      .rc-settings .settings-result:not(:empty) {margin-block-end:12px}
      .rc-settings .panel-section,.rc-settings .setup-wizard fieldset,
      .rc-settings .setup-review:not(:empty),.rc-settings .wizard-audio,.rc-settings .shortcut-fields {
        margin:0;padding:16px;min-width:0;background:var(--group);border:1px solid var(--line);
        border-radius:18px;display:grid;gap:13px}
      .rc-settings .panel-section h3,.rc-settings .setup-wizard strong {font-size:1.03rem;letter-spacing:-.012em;line-height:1.25}
      .rc-settings .panel-field,.rc-settings .setup-wizard label,.rc-settings .shortcut-builder label {
        font-size:.92rem;line-height:1.4;color:var(--primary-text-color)}
      .rc-settings :is(.panel-note,.muted,.shortcut-instructions,.shortcut-builder>p) {
        font-size:.87rem;line-height:1.5;color:var(--secondary-text-color)}
      .rc-settings .settings-body :is(select,input[type=number],input[type=search],input[type=password]){
        min-width:0;width:100%;font:inherit;font-size:16px;min-height:46px;line-height:1.35;
        padding:10px 12px;border:1px solid var(--line);border-radius:12px;color:var(--primary-text-color);
        background:var(--card-background-color);text-overflow:ellipsis}
      .rc-settings .settings-body :is(input,select,button,a,summary):focus-visible{
        outline:2px solid var(--primary-color);outline-offset:2px}
      .rc-settings .settings-body .chip {white-space:normal;line-height:1.25;justify-content:center;
        font-size:.9rem;min-height:44px;text-align:center;padding:10px 14px;border-radius:12px;
        background:var(--group);border:1px solid var(--line);gap:7px}
      .rc-settings .settings-body .chip.primary-action {color:var(--rc-on-selected,var(--text-primary-color));
        background:var(--rc-selected,var(--primary-color));font-weight:650;min-height:48px}
      .rc-settings .settings-body .chip:hover {box-shadow:inset 0 0 0 1px var(--primary-color)}
      .rc-settings .settings-body :is(.phone-qr,.setup-wizard form,.panel-section,.wizard-audio,.setup-content,.shortcut-builder){min-width:0;gap:14px}
      .rc-settings .settings-body :is(.setup-wizard form,.wizard-audio,.panel-section,.shortcut-builder,.shortcut-fields,.shortcut-instructions){
        grid-template-columns:minmax(0,1fr)}
      .rc-settings .setup-wizard {margin:0;gap:14px}
      .rc-settings .setup-wizard :is(.setup-review,.wizard-status,nav,.wizard-tests):empty {display:none}
      .rc-settings .setup-wizard nav {margin:0;gap:10px}
      .rc-settings .setup-wizard nav>* {flex:1 1 175px}
      .rc-settings .setup-wizard .speaker-list {padding:0 13px;gap:0;grid-template-columns:minmax(0,1fr)}
      .rc-settings .speaker-list legend {font-size:1rem;font-weight:650;padding:0 6px}
      .rc-settings .setup-wizard label.speaker-choice {display:grid;grid-template-columns:36px minmax(0,1fr) 22px;
        padding:12px 0;gap:11px;cursor:pointer}
      .rc-settings .speaker-choice+.speaker-choice,.rc-settings .message-row+.message-row,
      .rc-settings .quick-tests .test-row+.test-row {border-top:1px solid var(--line)}
      .rc-settings .speaker-copy {display:grid;gap:3px}
      .rc-settings .speaker-copy b {font-size:.98rem;line-height:1.3;font-weight:600}
      .rc-settings .speaker-copy small {font-size:.82rem;color:var(--secondary-text-color)}
      .rc-settings input[type=checkbox]:not(.call-switch) {width:21px;height:21px;margin:0;accent-color:var(--primary-color)}
      .rc-settings .speaker-choice:has(input:checked) .speaker-mark{background:var(--accent-bg)}
      .rc-settings .speaker-choice:has(input:disabled) {cursor:default}
      .rc-settings .wizard-tools {display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      .rc-settings .wizard-tools .chip {flex:1 1 130px}
      .rc-settings .speaker-filter {display:flex;gap:8px;align-items:center}
      .rc-settings .speaker-filter output {flex:none;border-radius:12px;background:var(--group);
        padding:7px 10px;font-variant-numeric:tabular-nums;font-size:.9rem}
      .rc-settings .setup-review ul {margin:0;list-style:none;padding:0;line-height:1.42}
      .rc-settings .setup-review li {padding-block:7px}
      .rc-settings .setup-review li+li {border-top:1px solid var(--line)}
      .rc-settings .wizard-tests p {margin:0;padding:9px 0;border-bottom:1px solid var(--line);font-size:.93rem}
      .rc-settings .wizard-tests .test-row {margin-top:12px}
      .rc-settings .quick-tests {display:grid;gap:0;margin-top:20px}
      .rc-settings .quick-tests .test-row {padding:10px 0;gap:8px}
      .rc-settings .quick-tests .test-row span {flex:1 1 100px;font-size:.95rem}
      .rc-settings .quick-tests .test-row .chip {flex:0 1 auto}
      .rc-settings .shortcut-builder .remote-consent {flex-direction:row-reverse;justify-content:flex-end;min-height:44px;align-items:center}
      .rc-settings .shortcut-builder>section:not(.shortcut-fields){display:grid;gap:14px}
      .rc-settings .shortcut-instructions {counter-reset:item;gap:10px}
      .rc-settings .shortcut-instructions p {display:flex;align-items:baseline;gap:12px}
      .rc-settings .shortcut-instructions p:before {counter-increment:item;content:counter(item);
        display:grid;place-items:center;min-width:26px;height:26px;border-radius:50%;font-weight:650;
        background:var(--accent-bg);color:var(--primary-text-color)}
      .rc-settings .message-row {display:grid;gap:10px;min-width:0;padding-block:10px}
      .rc-settings .message-row p {margin:0;line-height:1.5;white-space:pre-wrap}
      .rc-settings .message-row .test-row {justify-content:space-between}
      .rc-settings .settings-body .destructive {color:var(--error-color);background:none}
      .rc-settings .settings-body .phone-qr {padding:10px;background:white;border-radius:18px;margin:6px auto}
      .rc-settings .phone-connection {text-align:center}
      .rc-settings .phone-connection h3,.rc-settings .mail-list h3 {display:none}
      .rc-settings .station-heading {display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px}
      .rc-settings .station-heading h3 {margin:0}
      .rc-settings .station-heading .chip {background:none;border:0;padding-inline:0}
      @media(max-width:700px) {
        :host([appearance]) .communication dialog.rc-settings,.communication .rc-settings {--inset:16px;width:100%;margin:auto 0 0;
          max-height:calc(100dvh - max(8px,env(safe-area-inset-top)));height:fit-content;border-radius:24px 24px 0 0}
        .rc-settings>.settings-heading {gap:8px;padding:12px var(--inset)}
        .rc-settings>.settings-heading h2 {flex:1;font-size:1.15rem}
        .rc-settings .settings-stage {grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr);overflow:hidden}
        .rc-settings .settings-stage>[role=tablist],.rc-settings .settings-body {min-height:0;
          padding:10px var(--inset) max(22px,env(safe-area-inset-bottom))}
        .rc-settings .settings-stage>[role=tablist] {border:none;gap:0}
        .rc-settings [role=tablist] button[role=tab] {grid-template-columns:40px minmax(0,1fr) 20px;
          gap:14px;background:none!important;padding:14px 4px;border-radius:0;border-bottom:1px solid var(--line);
          font-size:1rem;font-weight:620}
        .rc-settings [role=tablist] button[role=tab]:last-child{border-bottom:0}
        .rc-settings [role=tablist] button[role=tab]:hover{background:var(--group)!important}
        .rc-settings .nav-mark {width:40px;height:40px;border-radius:13px}
        .rc-settings .nav-arrow {display:inline-flex;color:var(--secondary-text-color);--mdc-icon-size:20px}
        .rc-settings .nav-caption {display:block;font-size:.83rem;font-weight:420;line-height:1.35;
          margin-top:3px;color:var(--secondary-text-color)}
        .rc-settings .settings-body:before,.rc-settings:not(.is-index) .settings-stage>[role=tablist],
        .rc-settings.is-index .settings-body {display:none}
        .rc-settings:not(.is-index) .settings-back {display:inline-flex}
        .rc-settings .settings-body {padding-top:16px}
      }
      @media(max-width:330px) {
        :host([appearance]) .communication dialog.rc-settings,.communication .rc-settings {--inset:11px}
        .rc-settings .settings-body :is(.panel-section,.wizard-audio,.shortcut-fields){padding:11px}
        .rc-settings .setup-wizard label.speaker-choice {grid-template-columns:minmax(0,1fr) 22px}
        .rc-settings .speaker-mark {display:none}
      }
    `;
    this.root.append(style);
    this.nav = document.createElement("nav");
    this.nav.setAttribute("aria-label", "RoomCall");
    this.nav.dataset.toolbar = "";
    for (const mode of ["talk", "type", "ask"]) {
      const button = this.button(mode, () => this.mode(mode));
      button.setAttribute("aria-pressed", String(mode === "talk"));
      button.dataset.mode = mode;
      this.nav.append(button);
    }
    this.form = document.createElement("form");
    this.form.hidden = true;
    this.input = document.createElement("textarea");
    this.input.maxLength = 4000;
    this.input.required = true;
    this.input.setAttribute("aria-label", this.t("message"));
    this.profiles = this.select("household_profiles");
    this.profiles.hidden = true;
    this.profiles.addEventListener("change", () => {
      const profile = (this.capabilities?.profiles || []).find(p => p.id === this.profiles.value);
      this.profileTargetOverride = false;
      if (profile) this.input.value = profile.message || "";
      this.card._renderRooms();
    });
    this.satellites = this.select("satellite");
    const ackLabel = document.createElement("label");
    this.ack = document.createElement("input");
    this.ack.type = "checkbox";
    ackLabel.append(this.ack, document.createTextNode(` ${this.t("require_ack")}`));
    this.ackLabel = ackLabel;
    const actions = document.createElement("nav");
    actions.append(this.button("preview", () => this.preview()), this.button("send", () => {
      if (this.form.reportValidity()) this.send();
    }));
    this.form.append(this.profiles, this.input, this.satellites, ackLabel, actions);
    this.form.addEventListener("submit", (event) => { event.preventDefault(); this.send(); });
    this.result = document.createElement("div");
    this.result.className = "result muted";
    this.result.setAttribute("role", "status");
    this.timeline = document.createElement("ol");
    this.timeline.setAttribute("aria-label", this.t("delivery_timeline"));
    this.timeline.hidden = true;
    this.jobActions = document.createElement("nav");
    this.dialog = document.createElement("dialog");
    this.dialog.className = "rc-settings";
    this.compact = matchMedia("(max-width:700px)");
    this.dialog.setAttribute("aria-label", this.t("settings"));
    const heading = document.createElement("header");
    heading.className = "settings-heading";
    const title = document.createElement("h2");
    title.textContent = this.t("settings");
    const close = this.button("close", () => this.dialog.close());
    close.setAttribute("aria-label", this.t("close")); close.textContent = "";
    const closeIcon = document.createElement("ha-icon"); closeIcon.setAttribute("icon", "mdi:close");
    close.append(closeIcon);
    this.settingsTitle = title;
    this.back = this.button("settings_back", () => this.settingsTab(null));
    this.back.setAttribute("aria-label", this.t("settings_back"));
    this.back.classList.add("settings-back");
    this.back.replaceChildren(this.icon("chevron-left"));
    heading.append(this.back, title, close);
    const body = document.createElement("div");
    body.className = "settings-body";
    this.settingsBody = body;
    const tabs = document.createElement("nav");
    tabs.setAttribute("aria-label", this.t("settings"));
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-orientation","vertical");
    const prefix = `roomcall-${randomId()}`;
    this.panels = {};
    for (const key of ["setup", "shortcuts", "stations", "voicemail", "phone"]) {
      const panel = document.createElement("section");
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-label", this.t(key));
      panel.id = `${prefix}-${key}`;
      this.panels[key] = panel;
      const button = this.button(key, () => this.settingsTab(key));
      this.decorateTab(button, key);
      button.hidden = key === "voicemail";
      button.dataset.panel = key;
      button.id = `${prefix}-${key}-tab`;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", panel.id);
      panel.setAttribute("aria-labelledby", button.id);
      tabs.append(button);
    }
    this.settingsTabs = tabs;
    this.phonePanel();
    tabs.addEventListener("keydown", event => {
      const items = [...tabs.children].filter(button => !button.hidden);
      const index = items.indexOf(event.target);
      if (index < 0 || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
        : (index + (["ArrowRight","ArrowDown"].includes(event.key) ? 1 : -1) + items.length) % items.length;
      if (!this.compact.matches) this.settingsTab(items[next].dataset.panel);
      items[next].focus();
    });
    this.settingsStatus = document.createElement("div");
    this.settingsStatus.setAttribute("role", "status");
    this.settingsStatus.className = "settings-result";
    body.append(this.settingsStatus, ...Object.values(this.panels));
    const stage = document.createElement("div");
    stage.className = "settings-stage";
    stage.append(tabs, body);
    this.dialog.append(heading, stage);
    this.resizeSettings = () => this.settingsTab(this.activeTab || (this.compact.matches ? null : "setup"));
    this.compact.addEventListener("change", this.resizeSettings);
    this.setup = document.createElement("div");
    this.setup.className = "setup-content";
    this.quickTests = document.createElement("div");
    this.quickTests.className = "quick-tests";
    this.panels.setup.append(this.quickTests);
    this.panels.stations.append(this.setup);
    this.shortcutBuilder = new ShortcutBuilder(this);
    this.panels.shortcuts.append(this.shortcutBuilder.root);
    this.wizard = new SetupWizard(this);
    this.quickTests.before(this.wizard.root);
    const settings = this.button("settings", () => this.openSettings());
    settings.setAttribute("aria-haspopup", "dialog");
    settings.setAttribute("aria-label", this.t("settings"));
    settings.textContent = "";
    const icon = document.createElement("ha-icon"); icon.setAttribute("icon", "mdi:tune-variant");
    settings.append(icon);
    this.nav.append(settings);
    this.root.append(this.nav, this.form, this.result, this.timeline, this.jobActions);
    card.shadowRoot.querySelector(".wrap").before(this.root);
    this.settingsRoot = document.createElement("section");
    this.settingsRoot.className = "communication settings-surface";
    this.settingsRoot.append(this.dialog);
    card.shadowRoot.querySelector(".history").before(this.settingsRoot);
    this.mode("talk");
    const discover = () => this.refresh().catch(error => { if (!this.closed) this.error(error); });
    if (!preloaded) discover();
    this.settingsTab("setup");
    if (card._configured === false) this.openSettings("setup");
    const version = new URL(import.meta.url).searchParams.get("v") || "";
    if (preloaded) {
      this.views = preloaded.mountViews(this, StationClient);
      // Let the invitation's station subscription and claim run first.
      const timer = setTimeout(() => {
        this.timers.delete(timer);
        if (this.closed) return;
        card._loadHistory();
        card._loadTasks();
        discover();
      }, 500);
      this.timers.add(timer);
    } else import(`./roomcall-views.js?v=${version}`).then(({ mountViews }) => {
      if (!this.closed) this.views = mountViews(this, StationClient);
    }).catch(error => console.warn("RoomCall views", error));
  }

  icon(name) {
    const icon = document.createElement("ha-icon");
    icon.setAttribute("icon", "mdi:" + name);
    icon.setAttribute("aria-hidden", "true");
    return icon;
  }
  decorateTab(button, key) {
    button.classList.remove("chip");
    const icons = {setup:"speaker-multiple",app_calls:"radio-handheld",shortcuts:"layers-outline",
      stations:"microphone-outline",voicemail:"voicemail",phone:"qrcode-scan"};
    const mark = document.createElement("span");
    mark.className = "nav-mark";
    mark.append(this.icon(icons[key]));
    const copy = document.createElement("span"), caption = document.createElement("small");
    copy.textContent = this.t(key);
    caption.className = "nav-caption";
    caption.textContent = this.t("nav_" + key);
    copy.append(caption);
    const arrow = this.icon("chevron-right");
    arrow.className = "nav-arrow";
    button.setAttribute("aria-label", this.t(key));
    button.replaceChildren(mark, copy, arrow);
  }
  settingsTab(key) {
    const previous = this.activeTab;
    this.activeTab = key;
    this.dialog.classList.toggle("is-index", !key);
    this.settingsTitle.textContent = this.t(key && this.compact.matches ? key : "settings");
    this.settingsBody.dataset.title = key ? this.t(key) : "";
    this.settingsBody.scrollTop = 0;
    this.settingsStatus.textContent = "";
    for (const [name, panel] of Object.entries(this.panels)) panel.hidden = name !== key;
    for (const button of this.settingsTabs.children) {
      const selected = button.dataset.panel === key;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected || !key ? 0 : -1;
      if (!key && previous === button.dataset.panel && this.dialog.open) button.focus();
    }
    if (key && this.compact.matches && this.dialog.open) this.back.focus({preventScroll:true});
  }
  openSettings(key) {
    this.card._stop({ preventDefault() {} });
    this.settingsTab(key || (this.compact.matches ? null : "setup"));
    if (!this.dialog.open) this.dialog.showModal();
    this.refresh().catch(error => this.error(error));
  }

  t(key, values = {}) {
    return Object.entries(values).reduce((value, [name, replacement]) =>
      value.replaceAll(`{${name}}`, String(replacement)), this.strings[key] || key);
  }
  button(key, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip small";
    if (["send", "apply_plan", "create_plan", "connect_station"].includes(key)) button.classList.add("primary-action");
    button.textContent = this.t(key);
    button.addEventListener("click", () => Promise.resolve().then(action).catch((e) => this.error(e)));
    return button;
  }
  select(key) {
    const select = document.createElement("select");
    select.setAttribute("aria-label", this.t(key));
    return select;
  }
  async phonePanel() {
    // The RoomCall iPhone app scans this to connect: only this Home Assistant address, never a
    // password or token. Signing in still happens on Home Assistant's own login page.
    const server = this.card._hass.auth?.data?.hassUrl || location.origin;
    const link = `roomcall://connect?server=${encodeURIComponent(server)}`;
    const version = new URL(import.meta.url).searchParams.get("v") || "";
    try {
      const { qrSvg } = await import(`./roomcall-qr.js?v=${version}`);
      const code = document.createElement("div");
      code.className = "phone-qr";
      code.append(qrSvg(link, this.t("phone_qr")));
      const open = document.createElement("a");
      open.className = "chip small primary-action phone-open";
      open.href = link;
      open.textContent = this.t("phone_open");
      const connection = this.section("phone", this.note(this.t("phone_intro")), code, open,
        this.note(this.t("phone_hint")));
      connection.classList.add("phone-connection");
      this.panels.phone.replaceChildren(connection);
    } catch (error) { this.panels.phone.replaceChildren(this.note(error.message || String(error))); }
  }
  section(key, ...children) {
    const section = document.createElement("section");
    section.className = "panel-section";
    const title = document.createElement("h3");
    title.textContent = this.t(key);
    section.append(title, ...children);
    return section;
  }
  field(key, control) {
    const label = document.createElement("label");
    label.className = "panel-field";
    label.append(this.t(key), control);
    return label;
  }
  note(text) {
    const note = document.createElement("p");
    note.className = "panel-note";
    note.textContent = text;
    return note;
  }
  async command(operation, request = {}) {
    const result = await this.card._hass.callApi("POST", "roomcall/command", { operation, request });
    if (!result.ok) throw Object.assign(new Error(result.error?.message || this.t("provider_failed")),
      { problem: result.error });
    return result;
  }
  error(error) {
    const message = error.message || String(error);
    this.result.textContent = message;
    if (this.dialog.open) this.settingsStatus.textContent = message;
  }
  targets() {
    if (this.profiles.value && this.currentMode !== "ask") return {profile: this.profiles.value,
      ...(this.profileTargetOverride ? (this.card._person ? {people:[this.card._person]} : {areas:[this.card._target]}) : {})};
    return this.card._person ? { people: [this.card._person] } : { areas: [this.card._target] };
  }
  mode(mode) {
    if (mode !== "talk") this.card._stop({ preventDefault() {} });
    this.currentMode = mode;
    this.card._renderRooms();
    this.form.hidden = mode === "talk";
    this.profiles.hidden = mode !== "type" || !(this.capabilities?.profiles || []).length;
    this.satellites.hidden = mode !== "ask";
    this.ackLabel.hidden = mode === "ask";
    this.card.shadowRoot.querySelector(".wrap").hidden = mode !== "talk";
    this.card.shadowRoot.querySelector(".status").hidden = mode !== "talk";
    for (const button of this.nav.querySelectorAll("[data-mode]")) button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  }
  async preview() {
    if (this.currentMode === "ask") {
      if (!this.satellites.value) throw new Error(this.t("satellite_unavailable"));
      this.result.textContent = this.satellites.selectedOptions[0].textContent;
      return;
    }
    const result = await this.command("preview", this.targets());
    const names = result.endpoints.map((id) => this.capabilities.endpoints.find((e) => e.entity_id === id)?.name || id);
    this.result.textContent = `${names.join(", ")}\n${this.t("request_hint")}`;
    for (const [id, plan] of Object.entries(result.interruptions || {})) {
      const speaker = this.capabilities.endpoints.find(e => e.entity_id === id)?.name || id;
      if (plan.controller) {
        const controller = this.card._hass.states[plan.controller]?.attributes?.friendly_name || plan.controller;
        this.result.textContent += `\n${this.t("preview_interruption", { speaker, controller, source: plan.source })}`;
      }
      if (!plan.restore_enabled) this.result.textContent += `\n${this.t("preview_restore_disabled", { speaker })}`;
      else if (plan.android_app_reopen || plan.media_resume) this.result.textContent += `\n${this.t("preview_resume", { speaker })}`;
    }
  }
  async send() {
    if (!this.input.value.trim()) return;
    const request = { message: this.input.value.trim(), idempotency_key: randomId() };
    if (this.currentMode === "ask") {
      if (!this.satellites.value) throw new Error(this.t("satellite_unavailable"));
      request.satellites = [this.satellites.value];
    } else {
      Object.assign(request, this.targets());
      if (!this.profiles.value || this.ack.checked) request.require_ack = this.ack.checked;
      if (!this.profiles.value || this.card._urgent) request.priority = this.card._urgent ? "urgent" : "normal";
    }
    const job = await this.command(this.currentMode === "ask" ? "ask" : "send", request);
    this.watch(job.id);
  }
  async watch(id, onDone, restoreDeadline = Date.now() + 180000, onError) {
    if (this.closed) return;
    try {
      const job = await this.command("status", { id });
      this.result.textContent = this.t(job.state, { accepted: job.result?.delivered?.length || 0,
        speakers: Object.keys(job.result?.failed || {}).join(", ") });
      const steps = [...(job.progress || [])];
      this.timeline.hidden = !steps.length;
      this.timeline.replaceChildren(...steps.map(step => {
        const row = document.createElement("li");
        row.textContent = `${this.t(`phase_${step.stage}`)} · ${(step.elapsed_ms / 1000).toFixed(1)}s`;
        return row;
      }));
      for (const [endpoint, evidence] of Object.entries(job.result?.evidence || {})) {
        if (endpoint === "human") continue;
        const name = this.capabilities?.endpoints.find(e => e.entity_id === endpoint)?.name || endpoint;
        if (evidence.interruption?.restore) {
          const row = document.createElement("li");
          row.textContent = `${name}: ${this.t(`restore_${evidence.interruption.restore}`)}`;
          this.timeline.append(row);
        }
        for (const key of ["audio_fetched_ms", "playback_reported_ms"]) {
          if (evidence[key] == null) continue;
          const row = document.createElement("li");
          row.textContent = `${name}: ${this.t(`phase_${key}`)} · ${(evidence[key] / 1000).toFixed(1)}s`;
          this.timeline.append(row);
        }
      }
      this.timeline.hidden = !this.timeline.children.length;
      this.jobActions.replaceChildren();
      if (job.state === "queued") this.jobActions.append(this.button("cancel", async () => {
        await this.command("cancel", { id });
      }));
      if (job.responses?.length) this.result.textContent += `\n${job.responses.map((r) => r.sentence || r.text || "").join("\n")}`;
      if (job.error) this.result.textContent += `\n${job.error.message}`;
      const active = ["queued", "running", "waiting_ack"].includes(job.state);
      if (!active && onDone) { onDone(job); onDone = undefined; }
      const restoring = Object.values(job.result?.evidence || {}).some(e => e.interruption?.restore === "pending");
      if (active || (restoring && Date.now() < restoreDeadline)) {
        const timer = setTimeout(() => { this.timers.delete(timer); this.watch(id, onDone, restoreDeadline, onError); }, 700);
        this.timers.add(timer);
      } else { this.card._loadHistory(); }
    } catch (error) { this.error(error); onError?.(error); }
  }
  async refresh() {
    if (this.card._configured === false) return;
    this.capabilities = await this.command("discover");
    if (this.closed) return;
    const selectedProfile = this.profiles.value;
    this.profiles.replaceChildren(new Option(this.t("profile_none"), ""), ...(this.capabilities.profiles || []).map(p => new Option(p.name, p.id)));
    this.profiles.value = selectedProfile;
    this.profiles.hidden = this.currentMode !== "type" || !(this.capabilities.profiles || []).length;
    this.satellites.replaceChildren(...this.capabilities.satellites.filter((s) => s.can_ask && s.available).map((s) => new Option(s.name, s.entity_id)));
    this.shortcutBuilder.rooms(this.capabilities.rooms || this.capabilities.areas.map(a => ({area_id:a.id,name:a.name})));
    this.setup.replaceChildren();
    this.quickTests.replaceChildren();
    if (this.capabilities.endpoints.some(e => e.selected)) {
      const heading = document.createElement("h3");
      heading.textContent = this.t("test_each_room");
      this.quickTests.append(heading);
    } else this.quickTests.append(this.note(this.t("empty")));
    this.quickTests.hidden = this.wizard.active?.state === "applied";
    for (const endpoint of this.capabilities.endpoints.filter((e) => e.selected)) {
      const row = document.createElement("div");
      row.className = "test-row";
      const name = document.createElement("span");
      name.textContent = endpoint.name;
      const play = this.button("test", async () => {
        if (play.disabled) return;
        play.disabled = true;
        try {
        const job = await this.command("sound_test", { speaker: endpoint.entity_id });
        this.watch(job.id, result => {
          play.disabled = false;
          if (result.state !== "completed") {
            this.settingsStatus.textContent = result.error?.message || this.t("provider_failed");
            return;
          }
          row.replaceChildren(name, play);
          for (const heard of [true, false]) row.append(this.button(heard ? "heard" : "silent", async () => {
            await this.command("confirm_test", { id: job.id, heard });
            await this.refresh();
          }));
        }, undefined, () => { play.disabled = false; });
        } catch (error) { play.disabled = false; throw error; }
      });
      play.prepend(this.icon("play-circle-outline"));
      row.append(name, play);
      if (endpoint.sound_test) row.append(document.createTextNode(this.t(endpoint.sound_test.heard ? "heard" : "silent")));
      this.quickTests.append(row);
    }
    const room = this.select("station_room");
    room.append(...this.capabilities.areas.map((a) => new Option(a.name, a.id)));
    if (this.station?.room || this.card._config.room) room.value = this.station?.room || this.card._config.room;
    const peers = this.select("call_station");
    const others = this.capabilities.stations.filter((s) => s.id !== this.station?.id);
    peers.append(...others.map((s) => new Option(s.name, s.id)));
    const call = this.button("call_station", async () => {
      if (!this.station) throw new Error(this.t("station_unavailable"));
      await this.station.call(peers.value);
      this.dialog.close();
    });
    call.disabled = !others.length || !this.station;
    call.classList.add("primary-action");
    const empty = this.note(this.t("no_stations"));
    empty.hidden = Boolean(others.length);
    peers.hidden = !others.length;
    room.disabled = !!this.station;
    const connect = this.button(this.station ? "station_disable" : "connect_station", async () => {
      if (connect.disabled) return;
      connect.disabled = true;
      try {
        if (this.station) {
          await this.station.close();
          this.station = null;
        } else {
          const station = new StationClient(this);
          try { await station.register(room.value); }
          catch (error) { await station.close(); throw error; }
          if (this.closed) return station.close();
          this.station = station;
        }
        await this.refresh();
      } finally { connect.disabled = false; }
    });
    connect.disabled = !room.value && !this.station;
    room.onchange = () => {connect.disabled = !room.value;};
    connect.classList.add(this.station ? "destructive" : "primary-action");
    const remote = this.section("call_station", empty, peers, call);
    const heading = document.createElement("div");
    heading.className = "station-heading";
    heading.append(remote.firstElementChild, this.button("refresh", () => this.refresh()));
    remote.prepend(heading);
    call.hidden = !others.length;
    this.setup.append(this.section("station",this.note(this.t("station_help")),
      this.field("station_room", room), connect), remote);
    this.settingsTabs.querySelector('[data-panel="voicemail"]').hidden = !this.capabilities.features.voicemail;
    if (this.capabilities.features.voicemail) {
      const mail = await this.command("voicemail");
      const list = this.section("voicemail");
      list.classList.add("mail-list");
      if (!mail.messages.length) list.append(this.note(this.t("mail_empty")));
      for (const item of mail.messages) {
        const row = document.createElement("div");
        row.className = "message-row";
        const message = document.createElement("p");
        message.textContent = item.message;
        const actions = document.createElement("div");
        actions.className = "test-row";
        const replay = this.button("replay", async () => {
          const job = await this.command("voicemail", { action: "replay", id: item.id });
          this.watch(job.id);
        });
        replay.prepend(this.icon("play-circle-outline"));
        const remove = this.button("delete", () => {
          actions.replaceChildren(cancel, confirm);
          cancel.focus();
        });
        remove.classList.add("destructive");
        const cancel = this.button("cancel", () => { actions.replaceChildren(replay, remove); remove.focus(); });
        const confirm = this.button("mail_confirm", async () => {
          if (confirm.disabled) return;
          cancel.disabled = confirm.disabled = true;
          try {
          await this.command("voicemail", { action: "delete", id: item.id });
          await this.refresh();
          } finally { cancel.disabled = confirm.disabled = false; }
        });
        confirm.classList.add("destructive");
        actions.append(replay, remove);
        row.append(message, actions);
        list.append(row);
      }
      this.panels.voicemail.replaceChildren(list);
    }
  }
  close() {
    this.closed = true;
    this.compact.removeEventListener("change", this.resizeSettings);
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    this.views?.dispose();
    this.station?.close();
    this.wizard.closed = true;
    this.dialog.close();
    this.settingsRoot.remove();
    this.root.remove();
  }
}

class SetupWizard {
  constructor(controls) {
    this.controls = controls;
    this.t = (key, values) => controls.t(key, values);
    this.root = document.createElement("section");
    this.root.className = "setup-wizard";
    this.root.setAttribute("aria-label", this.t("guided_setup"));
    const title = document.createElement("strong");
    title.textContent = this.t("guided_setup");
    this.status = document.createElement("div");
    this.status.className = "wizard-status muted";
    this.status.setAttribute("role", "status");
    this.edit = this.button("edit_setup", () => {
      this.active = null;
      this.form.hidden = false;
      this.review.replaceChildren();
      this.tests.replaceChildren();
      this.renderActions();
      this.edit.hidden = true;
      controls.quickTests.hidden = false;
    });
    this.edit.hidden = true;
    this.form = document.createElement("form");
    this.form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.run(() => this.plan());
    });
    this.speakers = document.createElement("fieldset");
    this.speakers.className = "speaker-list";
    const filter = document.createElement("div");
    filter.className = "speaker-filter";
    this.search = document.createElement("input");
    this.search.type = "search";
    this.search.placeholder = this.t("speaker_find");
    this.search.setAttribute("aria-label", this.t("speaker_find"));
    this.count = document.createElement("output");
    this.count.setAttribute("aria-label", this.t("speaker_selected"));
    this.search.oninput = () => this.filterSpeakers();
    this.speakers.onchange = () => this.filterSpeakers();
    this.noMatches = controls.note(this.t("speaker_none"));
    filter.append(this.search, this.count);
    const legend = document.createElement("legend");
    legend.textContent = this.t("setup_speakers");
    this.speakers.append(legend);
    this.engine = controls.select("setup_tts");
    this.volume = document.createElement("input");
    Object.assign(this.volume, {
      type: "number",
      min: "0",
      max: "1",
      step: "0.05",
    });
    this.volume.setAttribute("aria-label", this.t("setup_volume"));
    this.rate = document.createElement("input");
    Object.assign(this.rate, { type: "number", min: "0.5", max: "1.5", step: "0.05", placeholder: "1" });
    this.rate.setAttribute("aria-label", this.t("setup_speech_rate"));
    this.mediaOnly = document.createElement("input");
    this.mediaOnly.type = "checkbox";
    const mediaLabel = document.createElement("label");
    mediaLabel.append(
      this.mediaOnly,
      document.createTextNode(` ${this.t("media_only")}`),
    );
    const engineLabel = document.createElement("label");
    engineLabel.textContent = this.t("setup_tts");
    engineLabel.append(this.engine);
    const volumeLabel = document.createElement("label");
    volumeLabel.textContent = this.t("setup_volume");
    volumeLabel.append(this.volume);
    const rateLabel = document.createElement("label");
    rateLabel.textContent = this.t("setup_speech_rate");
    rateLabel.append(this.rate);
    const audio = document.createElement("section");
    audio.className = "wizard-audio";
    const audioTitle = document.createElement("strong");
    audioTitle.textContent = this.t("speaker_audio");
    audio.append(audioTitle,engineLabel, rateLabel, volumeLabel, mediaLabel);
    this.create = this.button("create_plan", () => this.plan());
    this.form.append(filter, this.speakers, this.noMatches, audio, this.create);
    this.form.hidden = true;
    this.form.addEventListener("input", () => {
      this.active = null;
      this.review.replaceChildren();
      this.renderActions();
    });
    this.resume = controls.select("resume_plan");
    this.resume.addEventListener("change", () =>
      this.show(this.plans.find((p) => p.id === this.resume.value)),
    );
    this.review = document.createElement("div");
    this.review.className = "setup-review";
    this.actions = document.createElement("nav");
    this.tests = document.createElement("div");
    this.tests.className = "wizard-tests";
    const tools = document.createElement("div");
    tools.className = "wizard-tools";
    const scan = this.button("scan_devices", () => this.scan());
    scan.prepend(controls.icon("refresh"));
    const diagnose = this.button("diagnose_setup", () => this.diagnose());
    diagnose.prepend(controls.icon("stethoscope"));
    tools.append(scan, diagnose);
    this.root.append(
      title,
      this.status,
      this.resume,
      this.form,
      this.review,
      this.tests,
      this.actions,
      this.edit,
      tools,
    );
    this.resume.hidden = true;
    if (controls.card._hass?.user?.is_admin === false) {
      this.root.hidden = true;
      return;
    }
    this.run(() => this.scan());
  }
  filterSpeakers() {
    const term = this.search.value.trim().toLocaleLowerCase();
    const rows = [...this.speakers.querySelectorAll("label")];
    for (const row of rows) row.hidden = !row.textContent.toLocaleLowerCase().includes(term);
    this.noMatches.hidden = rows.some(row => !row.hidden);
    const total = this.speakers.querySelectorAll("input:enabled").length;
    const checked = this.speakers.querySelectorAll("input:enabled:checked").length;
    this.count.textContent = checked + " / " + total;
    this.create.disabled = !checked;
  }
  button(key, action) {
    return this.controls.button(key, () => this.run(action));
  }
  async request(action, values = {}) {
    return this.controls.command("setup", { action, ...values });
  }
  async run(action) {
    if (this.busy || this.closed) return;
    this.busy = true;
    this.root.setAttribute("aria-busy", "true");
    try {
      await action();
    } catch (error) {
      this.status.textContent = error.message;
    } finally {
      this.busy = false;
      this.root.removeAttribute("aria-busy");
    }
  }
  async scan() {
    const { discovery } = await this.request("discover");
    if (this.closed) return;
    this.discovery = discovery;
    this.speakers.querySelectorAll("label").forEach((label) => label.remove());
    for (const item of discovery.endpoints.filter(
      (e) => e.eligible || e.selected || e.control_only,
    )) {
      const label = document.createElement("label"),
        input = document.createElement("input");
      input.type = "checkbox";
      input.value = item.entity_id;
      input.checked = !item.control_only && discovery.recommended.speakers.includes(item.entity_id);
      input.disabled = !!item.control_only;
      const route = ["cast", "androidtv_remote", "denonavr", "music_assistant", "heos", "sonos"].includes(item.route)
        ? this.t(`setup_route_${item.route}`) : this.t("setup_route_player");
      const status = this.t(item.available ? "setup_available"
        : item.recently_available ? "setup_recently_available" : "setup_saved_unavailable");
      label.className = "speaker-choice";
      const mark = document.createElement("span"), copy = document.createElement("span");
      mark.className = "speaker-mark";
      mark.append(this.controls.icon(item.control_only ? "remote" : item.route === "cast" ? "cast" : "speaker"));
      copy.className = "speaker-copy";
      const name = document.createElement("b"), hint = document.createElement("small");
      name.textContent = item.name;
      hint.textContent = route + " · " + (item.control_only ? this.t("setup_control_only") : status);
      input.setAttribute("aria-label", item.name + " · " + hint.textContent);
      copy.append(name, hint);
      label.append(mark, copy, input);
      this.speakers.append(label);
    }
    this.search.value = "";
    this.filterSpeakers();
    this.form.hidden = false;
    this.engine.replaceChildren(
      new Option(this.t("choose_tts"), ""),
      ...discovery.tts_engines.map((e) => new Option(e.name, e.entity_id)),
    );
    this.engine.value =
      discovery.settings.tts_engine || discovery.recommended.tts_engine || "";
    this.volume.value = discovery.settings.volume ?? "";
    this.rate.value = discovery.settings.speech_rate ?? "";
    this.status.textContent = this.t("setup_scan_count", {
      count: discovery.endpoints.length,
    });
    const { plans } = await this.request("list");
    if (this.closed) return;
    this.plans = plans.sort((a, b) => b.created - a.created);
    this.resume.replaceChildren(
      ...this.plans.map(
        (p) =>
          new Option(
            `${this.t(`setup_${p.state}`)} · ${new Date(p.created * 1000).toLocaleString()}`,
            p.id,
          ),
      ),
    );
    this.resume.hidden = !this.plans.length;
    this.resume.value = this.active?.id || this.plans[0]?.id || "";
    if (this.resume.value)
      this.show(this.plans.find((p) => p.id === this.resume.value));
  }
  async plan() {
    if (this.create.disabled || !this.form.reportValidity()) return;
    const settings = {
      speakers: [...this.speakers.querySelectorAll("input:checked")].map(
        (i) => i.value,
      ),
      tts_engine: this.engine.value || null,
    };
    if (this.volume.value !== "") settings.volume = Number(this.volume.value);
    if (this.rate.value !== "") settings.speech_rate = Number(this.rate.value);
    const result = await this.request("plan", {
      settings,
      media_only: this.mediaOnly.checked,
    });
    this.show(result.plan);
    this.controls.settingsBody.scrollTop = 0;
  }
  show(plan) {
    this.active = plan;
    this.review.replaceChildren();
    this.tests.replaceChildren();
    if (!plan) return;
    this.form.hidden = true;
    this.edit.hidden = false;
    this.controls.quickTests.hidden = plan.state === "applied";
    for (const input of this.speakers.querySelectorAll("input"))
      input.checked = !input.disabled && plan.settings.speakers.includes(input.value);
    this.search.value = "";
    this.filterSpeakers();
    this.engine.value = plan.settings.tts_engine || "";
    this.volume.value = plan.settings.volume ?? "";
    this.rate.value = plan.settings.speech_rate ?? "";
    this.mediaOnly.checked = plan.media_only;
    const title = document.createElement("strong");
    title.textContent = this.t("setup_review");
    const list = document.createElement("ul");
    const names = plan.settings.speakers.map(
      (id) =>
        this.discovery.endpoints.find((e) => e.entity_id === id)?.name || id,
    );
    for (const value of [
      this.t("plan_state", { state: this.t(`setup_${plan.state}`) }),
      `${this.t("setup_speakers")}: ${names.join(", ")}`,
      `${this.t("setup_tts")}: ${this.discovery.tts_engines.find((e) => e.entity_id === plan.settings.tts_engine)?.name || this.t("media_only")}`,
      `${this.t("setup_speech_rate")}: ${plan.settings.speech_rate ?? 1}×`,
      `${this.t("setup_volume")}: ${plan.settings.volume ?? this.t("setup_keep_volume")}`,
      ...plan.questions.map((q) => q.message),
    ]) {
      const item = document.createElement("li");
      item.textContent = value;
      list.append(item);
    }
    this.review.append(title, list);
    this.renderActions();
    this.testIndex = plan.settings.speakers.findIndex(
      (entity) => !plan.confirmations?.[entity],
    );
    if (this.testIndex < 0) this.testIndex = plan.settings.speakers.length;
    this.renderTests();
  }
  renderTests() {
    this.tests.replaceChildren();
    const plan = this.active;
    if (plan?.state !== "applied") return;
    const heading = document.createElement("strong");
    heading.textContent = this.t("test_each_room");
    this.tests.append(heading);
    const name = (entity) => this.discovery.endpoints.find(
      (e) => e.entity_id === entity,
    )?.name || entity;
    for (const entity of plan.settings.speakers) {
      const report = plan.confirmations?.[entity];
      const row = document.createElement("p");
      const result = !report ? "untested" : report.skipped ? "skipped" : report.heard ? "heard" : "not_heard";
      row.textContent = `${name(entity)}: ${this.t(`listening_${result}`)}`;
      if (result === "not_heard") {
        const link = document.createElement("a");
        link.href = "https://daredoole.github.io/RoomCall/troubleshooting/#speakers-report-success-but-stay-silent";
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = this.t("troubleshoot_audio");
        row.append(" ", link);
      }
      this.tests.append(row);
    }
    const index = this.testIndex;
    const entity = plan.settings.speakers[index];
    if (!entity) {
      this.tests.append(this.button("test_each_room", () => {
        this.testIndex = 0;
        this.renderTests();
      }));
      return;
    }
    const row = document.createElement("div");
    row.className = "test-row";
    const label = document.createElement("p");
    label.textContent = this.t("listening_room", {
      name: name(entity), current: index + 1, total: plan.settings.speakers.length,
    });
    this.tests.append(label, row);
    const advance = async (action, values = {}) => {
      const result = await this.request(action, { id: plan.id, speaker: entity, ...values });
      this.active = result.plan;
      this.testIndex = index + 1;
      this.renderTests();
      await this.verify();
    };
    const start = () => row.replaceChildren(
      this.button("test", async () => {
        const job = await this.request("test", { id: plan.id, speaker: entity });
        this.active = job.plan;
        listen(job.id);
      }),
      this.button("listening_skip", () => advance("skip")),
    );
    const listen = (id) => {
      row.replaceChildren(document.createTextNode(this.t("test_pending")));
      this.controls.watch(id, () => {
        if (this.closed || this.active?.id !== plan.id || this.testIndex !== index || !row.isConnected) return;
        row.replaceChildren(document.createTextNode(this.t("did_you_hear")));
        for (const heard of [true, false])
          row.append(this.button(heard ? "listening_yes" : "listening_no", () => advance("confirm", { heard })));
        row.append(this.button("listening_skip", () => advance("skip")));
      }, undefined, (error) => {
        if (error.problem?.code === "not_found" && row.isConnected && !this.closed) start();
      });
    };
    if (plan.tests[entity] && !plan.confirmations?.[entity]) {
      listen(plan.tests[entity]);
    } else {
      start();
    }
  }
  renderActions() {
    this.actions.replaceChildren();
    const plan = this.active;
    if (!plan) return;
    if (["draft", "applying"].includes(plan.state))
      this.actions.append(
        this.button("apply_plan", async () => {
          const result = await this.request("apply", {
            id: plan.id,
            revision: plan.revision,
          });
          this.show(result.plan);
          this.status.textContent = this.t("setup_started");
          await this.controls.card._load();
        }),
      );
    if (["applied", "undoing"].includes(plan.state)) {
      this.actions.append(this.button("verify_setup", () => this.verify()));
      const confirmLabel = document.createElement("label"),
        confirm = document.createElement("input");
      confirm.type = "checkbox";
      confirmLabel.append(
        confirm,
        document.createTextNode(` ${this.t("confirm_undo")}`),
      );
      this.actions.append(
        confirmLabel,
        this.button("undo_setup", async () => {
          const result = await this.request("undo", {
            id: plan.id,
            revision: plan.revision,
            confirm: confirm.checked,
          });
          this.show(result.plan);
          this.status.textContent = this.t("setup_rolled_back");
          await this.controls.card._load();
        }),
      );
    }
  }
  async verify() {
    const result = await this.request("verify", { id: this.active.id });
    this.status.textContent = this.t(
      result.verification.completed
        ? "setup_complete"
        : result.verification.configuration_ready
          ? "setup_needs_tests"
          : "setup_not_ready",
    );
    await this.controls.card._load();
    await this.controls.refresh();
  }
  async diagnose() {
    const result = await this.controls.command("doctor");
    this.status.textContent =
      result.findings
        .map((f) => `${f.entity_id || ""} ${f.message}`)
        .join("\n") || this.t("doctor_clear");
    this.tests.replaceChildren();
    for (const route of result.alternatives) {
      const button = this.button("plan_route", async () => {
        const proposal = await this.controls.command("doctor", {
          action: "plan_route",
          speaker: route.from,
          alternative: route.to,
        });
        this.show(proposal.plan);
      });
      const name = (id) =>
        this.discovery.endpoints.find((e) => e.entity_id === id)?.name || id;
      button.textContent += `: ${name(route.from)} → ${name(route.to)}`;
      this.tests.append(button);
    }
  }
}

class StationClient {
  constructor(controls) {
    this.controls = controls;
    this.id = randomId();
    this.pendingCandidates = [];
    this.panel = document.createElement("div");
    controls.root.append(this.panel);
  }
  async register(room) {
    this.room = room;
    this.connection = this.controls.card._hass.connection;
    this.stop = () => this.hangup();
    this.hide = () => { if (document.hidden) this.stop(); };
    this.connection.addEventListener?.("disconnected", this.stop);
    document.addEventListener("visibilitychange", this.hide);
    window.addEventListener("pagehide", this.stop);
    const name = this.controls.capabilities.areas.find((a) => a.id === room)?.name || room;
    const unsubscribe = await this.connection.subscribeMessage((event) => {
      if (this.closed) return;
      this.event(event).catch((error) => {
        if (event.id !== this.session) return;
        this.controls.error(error);
        this.hangup();
      });
    }, { type: "roomcall/station", station_id: this.id, room, name });
    if (this.closed) unsubscribe();
    else this.unsubscribe = unsubscribe;
  }
  command(action, extra = {}) {
    return this.controls.card._hass.callWS({ type: "roomcall/session", station_id: this.id,
      session_id: this.session, action, ...extra });
  }
  async media() {
    if (this.acquiring || this.peer || this.closed || document.hidden) return false;
    const session = this.session;
    const attempt = this.acquiring = {};
    const stream = await navigator.mediaDevices.getUserMedia({ audio: {
      echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    if (this.acquiring !== attempt || this.session !== session || this.closed || document.hidden) {
      stream.getTracks().forEach(track => track.stop());
      return false;
    }
    this.acquiring = null;
    this.stream = stream;
    const peer = this.peer = new RTCPeerConnection({ iceServers: [] });
    for (const track of stream.getTracks()) {
      track.onended = () => { if (this.peer === peer) this.hangup(); };
      peer.addTrack(track, stream);
    }
    this.peer.onicecandidate = (event) => {
      if (this.peer !== peer) return;
      if (event.candidate) this.command("signal", { signal: { candidate: event.candidate.toJSON() } }).catch((e) => this.controls.error(e));
    };
    this.peer.ontrack = (event) => {
      if (this.peer !== peer) return;
      const audio = document.createElement("audio");
      audio.autoplay = true;
      audio.controls = true;
      audio.srcObject = event.streams[0];
      this.panel.append(audio);
      audio.play().catch(() => { /* Native controls allow explicit playback if autoplay is blocked. */ });
    };
    this.peer.onconnectionstatechange = () => {
      if (this.peer !== peer) return;
      if (this.peer?.connectionState === "connected") this.controls.result.textContent = this.controls.t("connected");
      if (["failed", "disconnected"].includes(this.peer?.connectionState)) this.hangup();
    };
    return true;
  }
  async call(peer) {
    if (this.session || this.acquiring || this.peer || this.closed || document.hidden) return;
    const attempt = this.outgoing = {};
    this.panel.replaceChildren(this.controls.button("cancel", () => this.hangup()));
    try {
      if (!await this.media() || this.outgoing !== attempt) return;
      const result = await this.command("call", { peer });
      if (this.outgoing === attempt) this.session = result.id;
    } catch (error) {
      if (this.outgoing === attempt) { await this.hangup(); throw error; }
    }
  }
  async event(event) {
    if (event.type === "incoming") {
      if (this.session || this.outgoing || document.hidden) {
        await this.command("hangup", {session_id:event.id});
        return;
      }
      this.session = event.id;
      this.controls.result.textContent = this.controls.t("incoming", { name: event.from });
      this.panel.replaceChildren(this.controls.button("answer", async () => {
        if (this.session !== event.id) return;
        try {
          if (!await this.media() || this.session !== event.id) return;
          await this.command("answer");
          if (this.session === event.id) {
            this.panel.replaceChildren(this.controls.button("hangup", () => this.hangup()));
          }
        } catch (error) {
          if (this.session === event.id) { await this.hangup(); throw error; }
        }
      }), this.controls.button("cancel", () => this.hangup()));
    } else if (event.type === "calling") {
      if (!this.outgoing || !this.peer || document.hidden) {
        await this.command("hangup", {session_id:event.id});
        return;
      }
      this.session = event.id;
      this.controls.result.textContent = this.controls.t("calling");
      this.panel.replaceChildren(this.controls.button("hangup", () => this.hangup()));
    } else if (event.type === "accepted" && event.id === this.session && this.peer) {
      const peer = this.peer;
      await peer.setLocalDescription(await peer.createOffer());
      if (this.peer === peer) await this.command("signal", { signal: { description: peer.localDescription.toJSON() } });
    } else if (event.type === "signal" && event.id === this.session && this.peer) {
      const peer = this.peer;
      const { description, candidate } = event.signal;
      if (description) {
        await peer.setRemoteDescription(description);
        if (this.peer !== peer) return;
        for (const queued of this.pendingCandidates.splice(0)) await peer.addIceCandidate(queued);
        if (description.type === "offer") {
          await peer.setLocalDescription(await peer.createAnswer());
          if (this.peer === peer) await this.command("signal", { signal: { description: peer.localDescription.toJSON() } });
        }
      } else if (candidate) {
        if (peer.remoteDescription) await peer.addIceCandidate(candidate);
        else this.pendingCandidates.push(candidate);
      }
    } else if (event.type === "ended" && event.id === this.session) {
      this.cleanup();
      this.controls.result.textContent = this.controls.t("ended");
    }
  }
  cleanup() {
    this.acquiring = this.outgoing = null;
    this.session = null;
    const peer = this.peer;
    this.peer = null;
    peer?.close();
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.pendingCandidates = [];
    this.panel.replaceChildren();
  }
  async hangup() {
    const session = this.session;
    this.cleanup();
    if (session) this.controls.result.textContent = this.controls.t("ended");
    try { if (session) await this.command("hangup", { session_id: session }); }
    catch (error) { this.controls.error(error); }
  }
  async close() {
    this.closed = true;
    if (this.connection) {
      this.connection.removeEventListener?.("disconnected", this.stop);
      document.removeEventListener("visibilitychange", this.hide);
      window.removeEventListener("pagehide", this.stop);
    }
    const closing = this.hangup();
    this.unsubscribe?.();
    this.panel.remove();
    await closing;
  }
}


class ShortcutBuilder {
  constructor(controls) {
    this.controls = controls;
    this.root = document.createElement("section");
    this.root.className = "shortcut-builder";
    const label = (key, child) => {
      const result = document.createElement("label");
      result.append(document.createTextNode(controls.t(key)), child);
      return result;
    };
    const description = document.createElement("p");
    description.textContent = controls.t("shortcut_description");
    this.room = controls.select("shortcut_room");
    this.format = controls.select("shortcut_format");
    this.methodNote = controls.note("");
    for (const key of ["native", "native_signed", "cherri", "shortcut", "signed"]) this.format.append(new Option(controls.t(`shortcut_format_${key}`), key));
    this.multiple = document.createElement("input");
    this.multiple.type = "checkbox";
    this.multipleLabel = label("shortcut_multiple", this.multiple);
    this.multipleLabel.className = "remote-consent";
    this.messageMode = controls.select("shortcut_message_mode");
    for (const key of ["ask", "input"]) this.messageMode.append(new Option(controls.t(`shortcut_message_${key}`), key));
    this.messageLabel = label("shortcut_message_mode", this.messageMode);
    this.multiple.addEventListener("change", () => this.update());
    this.messageMode.addEventListener("change", () => this.update());
    this.key = document.createElement("input");
    this.key.type = "password";
    this.key.autocomplete = "off";
    this.key.maxLength = 512;
    this.key.setAttribute("aria-label", controls.t("shortcut_signing_key"));
    this.consent = document.createElement("input");
    this.consent.type = "checkbox";
    const consentLabel = label("shortcut_remote_consent", this.consent);
    consentLabel.className = "remote-consent";
    this.remote = document.createElement("section");
    this.remote.append(label("shortcut_signing_key", this.key), consentLabel);
    this.remote.hidden = true;
    const hint = document.createElement("p");
    hint.className = "muted";
    hint.textContent = controls.t("shortcut_signing_help");
    this.status = document.createElement("p");
    this.status.setAttribute("role", "status");
    this.status.className = "muted";
    this.instructions = document.createElement("div");
    this.instructions.className = "shortcut-instructions";
    this.signingHint = hint;
    this.download = controls.button("shortcut_download", () => this.generate());
    this.room.addEventListener("change", () => this.update());
    this.format.addEventListener("change", () => {
      this.key.value = "";
      this.consent.checked = false;
      this.status.textContent = "";
      this.update();
    });
    const fields = document.createElement("section");
    fields.className = "shortcut-fields";
    fields.append(label("shortcut_room", this.room), this.multipleLabel, this.messageLabel,
      label("shortcut_format", this.format), this.methodNote);
    this.download.classList.add("primary-action");
    this.root.append(description, fields, this.remote, hint, this.download, this.status, this.instructions);
    controls.dialog.addEventListener("close", () => { this.key.value = ""; this.consent.checked = false; });
  }
  rooms(rooms) {
    // A shortcut targets one room, so a selected floor falls back to asking each time.
    const target = this.controls.card._target;
    const selected = this.room.value || (target?.startsWith("floor:") ? "" : target);
    this.room.replaceChildren(new Option(this.controls.t("shortcut_choose_room"), ""),
      new Option(this.controls.t("shortcut_ask_each_time"), "ask"),
      ...rooms.map(room => new Option(room.name, room.area_id)));
    // Everywhere is an explicit destination, never a missing-room fallback.
    this.room.append(new Option(this.controls.t("shortcut_everywhere"), "all"));
    this.room.value = selected || "ask";
    this.update();
  }
  update() {
    this.download.disabled = !this.room.value || this.busy;
    for (const input of [this.room, this.format, this.key, this.consent, this.multiple, this.messageMode]) input.disabled = Boolean(this.busy);
    const native = this.format.value.startsWith("native");
    const askOption = this.room.querySelector('option[value="ask"]');
    if (askOption) askOption.disabled = !native;
    if (!native && this.room.value === "ask") this.room.value = "";
    this.download.disabled = !this.room.value || this.busy;
    this.download.hidden = false;
    this.instructions.hidden = !native;
    this.signingHint.hidden = this.format.value === "native";
    this.methodNote.textContent = this.controls.t("shortcut_mac");
    this.methodNote.hidden = this.format.value !== "native";
    this.remote.hidden = !["signed", "native_signed"].includes(this.format.value);
    this.multipleLabel.hidden = !native || this.room.value !== "ask";
    this.messageLabel.hidden = !native;
    const name = this.room.selectedOptions[0]?.textContent || "";
    const values = {room:this.room.value, name, prompt:this.controls.t("shortcut_prompt", {room:name})};
    this.instructions.replaceChildren(...(this.room.value ?
      [this.room.value === "ask" ? "shortcut_live_help" : "shortcut_native_dictionary",
        this.messageMode.value === "input" ? "shortcut_input_help" : "shortcut_native_ask",
        "shortcut_native_import", "shortcut_native_note"] :
      ["shortcut_choose_room"]).map(key => {
        const paragraph = document.createElement("p");
        paragraph.textContent = this.controls.t(key, values).replace(/^\d+[.)]\s*/, "");
        return paragraph;
      }));
  }
  async generate() {
    if (this.busy || !this.room.value) return;
    if (["signed", "native_signed"].includes(this.format.value) && (!this.consent.checked || !this.key.value.trim())) {
      this.status.textContent = this.controls.t("shortcut_signing_required");
      return;
    }
    this.busy = true;
    this.update();
    this.status.textContent = this.controls.t("shortcut_generating");
    try {
      const language = (this.controls.card._hass.language || "en").split("-")[0];
      const response = await this.controls.card._hass.fetchWithAuth("/api/roomcall/shortcut", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({room:this.room.value, format:this.format.value,
          multiple:this.format.value.startsWith("native") && this.room.value === "ask" && this.multiple.checked,
          message_mode:this.format.value.startsWith("native") ? this.messageMode.value : "ask",
          language:["en","es","de","fr","nl"].includes(language)?language:"en",
          allow_remote:this.consent.checked, signing_key:this.key.value}),
      });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error?.message || this.controls.t("shortcut_signing_failed"));
      }
      const header = response.headers.get("Content-Disposition") || "";
      const encoded = header.split("UTF-8''")[1];
      const filename = encoded ? decodeURIComponent(encoded) : "RoomCall.shortcut";
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url; anchor.download = filename; this.root.append(anchor); anchor.click(); anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.status.textContent = this.controls.t(["signed", "native_signed"].includes(this.format.value) ? "shortcut_signed_ready" : "shortcut_source_ready");
    } catch (error) { this.status.textContent = error.message; }
    finally { this.key.value = ""; this.busy = false; this.update(); }
  }
}
