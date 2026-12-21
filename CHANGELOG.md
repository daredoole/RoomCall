# Changelog

All notable changes are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow
[Semantic Versioning](https://semver.org/).

## 0.28.6 — Unreleased

- Talk hands-free after answering a People call. Both microphones start live
  when connected. Mute and unmute independently. Walkie-Talkie keeps its
  hold and release controls. Refresh both cards after updating.
- Fall back to audio through Home Assistant if direct setup stalls. During
  fallback the server handles each unmuted audio stream. RoomCall does
  not save the audio.
- Send a text to an open card or a trusted Companion destination. Phone
  messages and room alerts can show the signed-in sender on the lock screen.
- Save a phone before selecting trusted callers. Distinguish duplicate device
  names and exclude recognized TVs and streaming boxes from phone targets.

## 0.28.0 — Unreleased local preview

- Rebuild all six Settings pages with a phone menu and a desktop sidebar.
  Search speakers, review setup changes and confirm listening tests by room.
- Separate this device's call switches from Companion invitations. Choose a phone
  and trusted people together. Show each account once, flag ambiguous names and
  check for changes made on another device before saving.
- Add a station off switch, group shortcut options and connection instructions,
  and ask for confirmation before removing a phone or deleting voicemail.

## 0.27.0 — Unreleased local preview

- Add Simple → Walkie-Talkie. Two people select each other and join a private,
  foreground channel. Each release stops the microphone. Add an optional turn chirp.
- Add Join, Reply and Decline to trusted Companion invitations. Tapping the
  notification body still lets the recipient check the name and answer manually.
- Keep permissions tied to the signed-in account and open device. A disconnected
  channel needs new consent. No native app changes or background audio.

## 0.26.0 — Unreleased local preview

- Preserve the first audio samples on FFmpeg 7 and flush the last partial frame
  on normal release. End microphone capture on failure, cancellation or disconnect.
- Discard late room-station microphone permission after cancellation. Require a fresh
  contact selection if the selected endpoint disappears, including a switch to a phone invite.
- **Breaking change for automations.** The last-call sensor keeps status and counts.
  It no longer publishes room names, speaker details, message text or a history list.
- Restrict history and replay to the signed-in sender by default. In the integration’s
  Communication options an administrator can share future history for all rooms with
  specific users or disable replay storage. Access also requires current speaker read rights.
- Add optional Advanced audio diagnostics and regression checks with real FFmpeg,
  Chromium and WebKit. Keep the existing speaker delay until hardware tests are complete.

## 0.25.0 — Unreleased local preview

- Invite a trusted person through the Home Assistant Companion app when their
  RoomCall card is closed. They open the invitation and choose Answer or Decline.
  Each invitation expires after one minute. Phone invitations are off by default.
- Prefer Opus for live calls. Show the negotiated codec and network round-trip
  time when available. Give a short vibration on supported devices when a turn starts.
- Keep a second hold through an earlier release. Show Waiting until Home Assistant
  allows the turn. A simultaneous press can leave the other participant listening
  without ending the call. Stop on a missing response.
- Load invitations in parallel. In Advanced, open App calls and expand Call
  diagnostics to see recent grant and release times. Shorter audio packets and
  restricted playback are separate experiments and start off.
- Keep both cards visible during conversation. Native mobile clients are unchanged.

## 0.24.0 — 2026-12-16

- Switch between a Simple dial and the Advanced dashboard. RoomCall remembers your
  choice on this device for each signed-in user. Switching keeps your message draft.
- Make private, opt-in push-to-talk calls between open RoomCall cards. Enable
  **Settings → App calls** on each device. Pick a person, wait for them to answer,
  then take turns. Room speakers stay silent.
- Keep existing dashboard layouts, themes and room stations. The new card picker
  starts in Simple. Saved cards open in Advanced until you choose a view.

## 0.23.1

- Keep the Talk, Type, Ask and Settings controls available over plain HTTP, including
  guided setup and speaker sound tests. The browser microphone still needs HTTPS.
- Fix saving RoomCall integration options when sections are collapsed, including
  chime and quiet hours changes on fresh installs and entries with older settings.

## 0.23.0 — 2026-11-03

- Target a whole floor or label: `floors` and `labels` on `roomcall.broadcast` and the
  communicate operations, by id, name or alias. Labels match the speaker, its device
  or its room. An unknown floor or label fails rather than reaching every room, and
  agent restrictions apply to each speaker reached.
- The card offers a floor when it holds two or more RoomCall rooms and is not the
  whole house. Nothing to configure, and no change if you do not use floors.
- New card option **Tap to start and stop** (`tap_to_talk`), for anyone who finds holding
  a button hard. Off by default. The microphone closes itself after 2 minutes, or when
  you leave the page or window.
- New **Button message** blueprint: press a Zigbee, Matter or other button and your message
  plays in the rooms you pick. It speaks a fixed message; it doesn't record your voice.

## 0.22.1 — 2026-10-25

- Show audio-capable devices online now or seen within 24 hours in the speaker picker,
  including standby Cast TVs. Keep saved selections editable and identify Android TV
  Remote controls separately from Google Cast audio endpoints.
- Accept Denon’s NET report for its HEOS Music input. Wait 10 seconds after waking or
  switching a Denon AVR and 2 seconds before restoration, with per-device startup/restore
  overrides under Communication → Speaker startup and restore delays.
- Keep the short-lived audio signature as the only URL query parameter so HEOS receivers
  that strip query separators can fetch authenticated clips and live audio.
- Preserve Sonos and Music Assistant session volume/mute when only timing overrides
  are set, including user changes made while a pending announcement expires.

## 0.22.0 — 2026-10-24

- Add a **simple** card layout: rooms, the talk button and the latest call, with Urgent,
  Do Not Disturb, people, Talk/Type/Ask, Settings and older calls behind **More**. Cards
  added from the card picker start simple; saved cards without `layout` keep Standard.
- Add a confirmed LAN URL repair for addresses speakers usually cannot use (loopback,
  `.local`, the default Docker bridge, untrusted HTTPS), and a room-by-room listening check
  with saved heard, not-heard and skipped results in diagnostics and setup tools.
- Support Music Assistant players through `music_assistant.play_announcement`, with a
  per-room preference. Only players with verified physical identity are recommended;
  uncertain ones stay opt-in. Announcements are never retried automatically.
- Security: clip and live call audio now require authentication; speakers get a two-minute
  signed link instead of a public URL. The Apple Home pairing code is no longer written to
  the log, its temporary picture folder is created and removed off the event loop, and
  diagnostics redact agent policies, per-person preferences and household profiles.
- Docs: rewrite the README and docs home page for first-time visitors, group the site
  navigation by task with development records under **Development**, and add short guides
  for a Home Assistant intercom, a Sonos intercom and announcing from Siri.

## 0.21.0 — 2026-10-23

- Keep live-call restoration leases through the captured audio duration so buffered
  speech is not cut off by the former fixed live tail. This remains an estimate,
  separate from evidence of audible playback.

- Prepare verified HEOS receiver and Android/TV controls before dispatch: wake,
  select the audible input and honor requested volume, with bounded state confirmation.
  Failed preparation attempts rollback rather than reporting a successfully sent URL.
- Pair by physical identity or explicit playback routes; matching room/model names
  are insufficient. Explicit HDMI outputs share deduplication and playback leases.
- Restore supported power/input/volume/mute and app/media state; preserve paused
  playback and reported Cast positions where possible, without inventing provider
  sessions or replaying earlier announcements. Respect external state/permission changes.
- Expose interruption plans and source options to humans/agents, enforce companion
  permissions/exposure, and report late restoration outcomes separately from acceptance.
  Keep snapshots/targets fixed across asynchronous preparation and release expired leases.
- Add regressions for receiver/Android preparation, failures, identity, contention,
  resumption, durable observations and consent/permissions. Existing native clients
  use the corrected server pipeline; no native app rebuild is required.

## 0.20.0 — 2026-10-23

- iPhone app (native build 4): the dashboard card's look. **Glass** by default: Liquid Glass
  surfaces on iOS 26 (frosted material on iOS 18–25) over soft colour glows, room tiles with icons,
  a glossy talk button with depth and glass cards, lists and toast.
- **Material** option: a Material 3 tonal palette generated from one colour, a check mark on the
  selected room or person and a gradient talk button. **Standard iOS** keeps the system look.
- New **Settings → Appearance**: style, light/dark/follow iPhone, and a button colour (presets or
  any colour). The home-screen widgets use the chosen colour; light colours get dark text.
- Appearance strings in all five languages; Swift unit tests for the colour and tonal maths and a UI
  test for the colour presets.
- New **Speaking speed** option (0.5–1.5, default 1) under Configure and in the card's Settings →
  Setup. Typed messages, announcements and reminders are re-timed with ffmpeg `atempo`, so it works
  with any text-to-speech engine and keeps the voice's pitch; the chime is unchanged. Real-ffmpeg
  tests cover the stretched voice, the cache key and speech without a chime.

## 0.19.0 — 2026-10-23

- New card look: **Glass** (the default) — frosted, Apple-like surfaces, room tiles with
  icons, an iOS-style Talk / Type / Ask segmented control and a talk orb with depth.
- New `appearance: material` — a Material 3 tonal palette, filter chips with check marks,
  filled icons and a gradient orb, all generated from one colour.
- New card options `appearance` (`glass`, `material`, `home-assistant`), `theme`
  (`auto`, `light`, `dark`) and `color` (any colour; also in the visual editor). `auto`
  follows Home Assistant's dark mode; `home-assistant` keeps the dashboard theme as before.
  Text on light colours switches to dark for contrast.
- Audit current guides against 0.18.2: correct standalone installation, playback
  evidence/latency, retention, Apple Home pairing, Siri selectors, iOS signing and
  release provenance. Refresh screenshots/demo, preserve complete card captures,
  and verify reviewed assets plus their interface inputs in docs CI.

## 0.18.2 — 2026-10-23

- Native live calls finish on HA’s playback-request acceptance receipt instead of
  waiting for transcription/history/notification completion. Preserve failed and
  partial results; acceptance still does not prove audibility.
- Give queued live delivery its own bounded wait rather than the connection’s
  30-second handshake timeout. Lost confirmation reports an unknown outcome and
  directs users to history before retrying, avoiding an incorrect failure report.
- Translate the new waiting/uncertainty status and add native receipt regressions
  plus a real-ffmpeg HA test for disconnecting after acceptance during transcription.

## 0.18.1 — 2026-10-23

- Fix native iOS sign-in behind a private certificate authority: advertise the
  RoomCall callback on the public HTTPS project site so HA can validate it.
  Login, tokens and PKCE stay with the selected HA server. Existing credentials
  retain their original client identity for refresh after updating the app.
- Stamp the iOS app and extension with the release version and build number.
- Add real HA redirect-validation and native OAuth/refresh regression tests;
  document certificate trust and the metadata network requirement.

## 0.18.0 — 2026-10-23

This release includes the changes developed in 0.13.0–0.17.0 below; those versions
were not published as GitHub releases.

- Refresh the README, human and agent guides, roadmap and native app screenshots.
  Replace obsolete system Push to Talk/prototype setup with current in-app controls,
  unsigned IPA signing instructions and explicit foreground/background limits.
- Reconcile household and speech profile voice selection; an explicit speech profile
  overrides the household voice once. Cached audio does not report fresh synthesis.
- Remove the generated coverage database from tracked files and ignore test reports;
  use an example hostname in tests. Historical author identities and old filesystem
  paths remain in Git history; this release does not rewrite it.
- Check all five package/integration/card versions against the release tag and use
  bounded, pinned audio dependencies for documentation deployment.
- Optional per-account RoomCall policies restrict destinations, operations, hours, urgency, requested volume and runtime message rate. Add owned-job WebSocket updates that recheck permissions on every event.

## 0.17.0 — 2026-10-23

- Show measured preparation and dispatch stages, with endpoint fetch/playback evidence separate from human acknowledgment. Completion still means requests finished, not audible playback.

## 0.16.0 — 2026-10-23

- Named household profiles provide reusable targets, message, volume, language, chime and voice defaults through a dashboard picker and the existing preview/send API.

## 0.15.0 — 2026-10-23

- Opt-in durable messages persist jobs and idempotency across HA restarts. Only queued, unexpired work resumes; potentially dispatched work is interrupted and never replayed automatically.

## 0.14.0 — 2026-10-23

- Fast, balanced and quality speech profiles select explicit TTS engines and voices.
- Pre-generate speech without playback using the discoverable speech operation.
- Reuse composed speech for ten minutes in an owner-scoped cache bounded to 32
  entries / 16 MiB; concurrent identical requests synthesize once. Administrators
  can clear it; configuration reload clears all prepared speech.

## 0.13.0 — 2026-10-23

- Complete the sideloadable native iOS app with task controls, history, questions,
  widgets, Live Activity and QR-based Home Assistant connection.
- Correct shifted translations across all five languages, including Send, doorbell,
  task confirmation and Do Not Disturb labels. Add regression checks for native
  label meanings and format arguments; retain end-to-end simulator assertions.

## 0.12.0 — 2026-10-22

- Hands-free talk-back ([#11](https://github.com/daredoole/RoomCall/issues/11)): with an Assist
  satellite in a room (Atom Echo, ESP32-S3, Home Assistant Voice), a room-to-room call listens
  for a spoken reply and plays its transcription in the caller's room. Opt in under
  Configure → Communication; silent replies send nothing and replies never ask for replies.
- Answer the door ([#21](https://github.com/daredoole/RoomCall/issues/21)): choose a doorbell,
  its camera and rooms under Configure → Communication. A press is announced in those rooms,
  phones and watches get the snapshot with an **Answer** button, and RoomCall cards show a
  banner; Answer opens the camera's live view, with two-way talk where the camera supports it.

## 0.11.0 — 2026-10-22

- Announcement tasks: give a scheduled or triggered announcement a task to confirm (for example
  "Took out the dry clothes"). It stays open and repeats every few minutes until someone confirms
  it from the phone notification, the card's new **To do** list, a **Mark done** button entity or
  the `tasks` operation. Dismissing a notification never counts as done; **Remind me later**
  snoozes for 30 minutes. Open tasks survive restarts.
- Each task gets a **Task** sensor (`idle`/`open`/`done`, who and when) and fires
  `roomcall_task_completed`. Task notifications go to the announcement's people when they have
  the app, stay pinned on Android, and replace the generic call notification.

## 0.10.2 — 2026-10-22

- Generate native Home Assistant Perform Action templates with a live room picker,
  optional multiple rooms, and text supplied by another shortcut.
- Discover friendly destination choices from permitted RoomCall speakers on every run;
  keep Everywhere explicit and reject empty live-picker targets.
- Configure the Companion server and action on import without embedding private IDs,
  addresses or credentials. Native exports support local or opt-in account signing.
- Remove the incorrect blank-message conditional from portable URL exports.

## 0.10.1 — 2026-10-22

- Include the configured chime in typed, Siri, notify and scheduled announcements
  without requiring Chime TTS; synthesize once per message and report preparation
  failures explicitly. Record local TTS preparation timing and hosted fetch evidence.
- Add room-specific Siri setup in the card, recommending Home Assistant Perform Action
  to avoid URL confirmation; retain downloadable portable URL shortcuts with clear
  signing requirements and optional consent-based signing using the user's HubSign key.
- Advertise shortcut setup/export metadata to agents; translate the controls in all
  five languages and cover narrow layouts, signing failures and real chime audio.

## 0.10.0 — 2026-10-21

- Adapt the dashboard to its container width, retain Talk/Type/Ask in compact layouts,
  enlarge touch targets, and move setup/stations into a keyboard-accessible modal panel.
- Separate setup review from editing and remove duplicate active-plan sound tests.
- Add an iOS SwiftUI prototype with HA OAuth/PKCE and Keychain storage, native Push to
  Talk channel control, live 16 kHz audio delivery, Siri announcements and a Control
  Center launcher. Incoming background audio requires a future provisioned push service.
- Advertise the native OAuth callback from HA without exposing credentials; generate
  native translations from the five integration catalogs and build/test in macOS CI.

## 0.9.0 — 2026-10-21

- Bootstrap RoomCall's tools by opening HA's configuration flow before an entry exists;
  add a versioned operation catalog, native settings schemas and executable error recovery.
- Persist administrator-owned setup plans with review, revision checks, native apply,
  crash recovery, human-confirmed audio verification, resume and scoped undo.
- Add dedicated announcement schema/CRUD/enable tools with revision checks, persistent
  bounded idempotency and native HA configuration flows.
- Diagnose setup failures and propose alternate routes only for verified physical
  speaker identities; repair proposals never apply themselves or bypass policy.
- Share guided setup between the card and agents; cover 240px/mobile/desktop,
  interrupted setup, authorization and both HA schema engines. Add protocol-agent
  acceptance reports alongside the existing 100% Python statement coverage gates.

## 0.8.1 — 2026-10-21

- Size dashboard cards to their contents, wrap narrow columns, and contain forced-height
  layouts so adjacent cards remain usable. Cover compact/default/kiosk layouts in browser QA.
- Require 100% Python statement coverage for the integration and standalone server in CI,
  including supported HA versions, failure recovery, adapters, and resource cleanup.

## 0.8.0 — 2026-10-21

- Explicit Home Assistant LLM tools, an older-HA RoomCall API, caller permissions
  and exposure checks, structured errors, exact recipient previews and diagnostics.
- Accurate Assist/card results: playback request acceptance, hosted audio fetches,
  matching player reports and explicit human acknowledgment are separate evidence.
- Bounded message jobs with IDs, idempotency, expiry, queued cancellation, endpoint
  serialization, acknowledgment deadlines, configured phone fallback and satellite Q&A.
- Talk/Type/Ask dashboard controls, keyboard push-to-talk, persistent human-confirmed
  sound tests and conservative physical-speaker deduplication/explicit aliases.
- Consent-based WebRTC audio between browser room stations, with authenticated
  signaling, ownership checks, disconnect cleanup and session deadlines.
- Presence freshness/confidence and person preferences; configured SIP/doorbell
  script adapters. Adapter audio transport remains with the underlying integration.
- Opt-in bounded local voicemail with expiry/deletion/replay, explicit translation
  providers, TTS language preferences and optional ffmpeg recorded-speech processing.
- Bounded local delivery/setup metrics; new copy translated into five languages.
- HA compatibility tests on 2026.2.3/2026.10.2 and desktop/mobile browser/WebRTC QA.

## 0.7.2 — 2026-10-21

- Fix "Configuration error" on the RoomCall card until the page is refreshed: the card is now registered as a dashboard resource (kept on the current version, duplicates removed), so dashboards load it before drawing. YAML-mode dashboards keep the previous loading method.

## 0.7.1 — 2026-10-21

- Fix live calls to AV receivers (Denon/HEOS) being cut off: the receiver was switched back to its previous input about 2 s in, because a live call has no known length and HEOS never reports "playing". RoomCall now restores after the live call ends plus a 5 s buffer, and for messages of unknown length waits 12 s when the player never reports playing.

## 0.7.0 — 2026-10-21

- **Scheduled announcements**: a message at a time of day on chosen weekdays.
- **Triggered announcements**: a message when any entity changes to a state (light switch, door,
  motion, washer…), with an optional "for at least" hold and a cooldown.
- Both are config subentries (Add announcement on the integration), with templated messages,
  targets by room, specific speaker or person, urgent priority, and per-announcement
  **Play now** button and **Enabled** switch.
- `roomcall.broadcast` accepts `speakers:` — including media players outside the intercom.
- **Assist intent `RoomCallAnnounce`**, offered to every LLM conversation agent.
- Docs: Announcements, Managing RoomCall with AI, `llms.txt`, `AGENTS.md`.
- The options flow reloads through an update listener (needed for announcement changes).

## 0.6.2 — 2026-10-20

- Releases include `roomcall.intoto.jsonl`, the signed build provenance for every release file (verify with `gh attestation verify roomcall.zip --repo daredoole/RoomCall`). Workflows use least-privilege, job-level permissions.

## 0.6.1 — 2026-10-20

- Repairs: don't report speakers as unavailable while Home Assistant is still starting. A speaker is reported only after 5 minutes unavailable, and the alert clears as soon as it is back.

## 0.6.0 — 2026-10-20

- **Visual card editor**: set up the card without YAML; it also previews in the card picker.
- **Notify entity per room** (`notify.roomcall_<room>`): `notify.send_message` speaks there.
- **Blueprints** with one-click import: doorbell, appliance finished, bedtime Do Not Disturb,
  arrivals.
- **Repairs** for unavailable speakers, a missing local URL and an HTTPS internal URL;
  **diagnostics** download with what people said redacted.
- **Translations**: Spanish, German, French and Dutch.
- Project: OpenSSF Scorecard, coverage gate (≥85%) in CI, SHA-pinned actions, signed build
  provenance for release files, pre-commit config, animated demo in the README.

## 0.5.0 — 2026-10-20

- **Live calls**: speakers start playing while you are still talking. The card streams 16 kHz
  audio over Home Assistant's WebSocket (`roomcall/live`), RoomCall encodes it to MP3 as it
  arrives — chime first — and speakers play one growing URL (`/api/roomcall/live/<id>.mp3`).
  History, transcripts and notifications follow when you let go. On by default; set
  `live: false` on the card for the previous record-then-send behaviour.
- **Apple Home goes live too**: a call starts as soon as you start speaking in the Home app.
- The card falls back to record-then-send against older RoomCall versions.

## 0.4.5 — 2026-10-20

- Apple Home: cut talk-back delay from ~10 s to about 2 s. A phrase now ends 0.5 s after the iPhone stops sending (it stops instead of sending silence when the talk button is released), and ffmpeg runs without probing, buffering or a jitter queue.

## 0.4.4 — 2026-10-20

- Apple Home: fix talk-back never playing — the talk receiver bound to the iPhone's address ("bind failed: Address not available") instead of Home Assistant's own. Back off when the receiver fails to start.

## 0.4.3 — 2026-10-20

- Apple Home: use the talk-back payload type the iPhone negotiates, and log stream settings, ffmpeg errors and decoded audio for troubleshooting.

## 0.4.2 — 2026-10-20

- Apple Home: also load saved pairing state off the event loop.

## 0.4.1 — 2026-10-20

- Apple Home: create HomeKit accessories off the event loop (fixes a "Detected blocking call to open" warning).

## 0.4.0 — 2026-10-20

- **Apple Home intercom** (opt-in, Configure → Apple Home): every room appears in the Home app as
  a camera with a talk button. Talking in Home, on Apple Watch or from Control Center plays in
  that room — with the chime, history, transcripts and notifications like any call. RoomCall acts
  as a HomeKit camera bridge (HAP-python), decodes the iPhone's SRTP/Opus talk-back with ffmpeg
  and splits it into phrases with voice-activity detection.
- Calls from the Home app are labelled "Apple Home"; Reply buttons only target real rooms.

## 0.3.0 — 2026-10-20

- **AV receivers and TV boxes**: speakers that can't announce (Denon/Marantz through HEOS,
  Android TV / Google TV boxes such as onn through Cast) are put back after a call: input
  source, volume, power and the app that was open are restored, using the receiver's
  `denonavr` entity or the box's Android TV Remote entity in the same room. Overlapping calls
  share one snapshot. New option: Delivery → Put speakers back after a call (on).
- Brand icon shipped with the integration (`brand/`), shown in Home Assistant 2026.3+.
- Options sections keep their saved values when a section is left out.

## 0.2.0 — 2026-10-20

- **Reply from notifications**: each call can notify chosen phones (skipping the caller's own)
  with a Reply button that opens the card aimed back at the caller's room; cards take `room:`.
- **Call a person**: `people:` in `roomcall.broadcast` and person buttons on the card play wherever
  that person is, using room-presence sensors such as Bermuda.
- **Do Not Disturb** switch, **quiet hours** (lower volume, skipped rooms) and **urgent** calls
  that override both.
- **Call history** on the card and the sensor, with replay of the last 20 calls for 24 hours.
- **Speech-to-text transcripts** in history and notifications.
- **Chimes**: walkie-talkie, ding, double beep, rising, doorbell, none, or your own file/URL; typed
  messages use the same chime through Chime TTS.
- **Delivery**: speakers start 250 ms apart and failed speakers are retried once.
- **Card layouts**: `compact` and `kiosk`, Urgent and Do Not Disturb toggles, clearer HTTPS hint.
- Options are grouped into sections. Fix: saving options failed with "Config entry update
  listeners should not be used with OptionsFlowWithReload".
- New guide: Siri, Apple Watch and CarPlay with Shortcuts.

## 0.1.2 — 2026-10-20

- Fix push-to-talk from iPhone/Safari behind a reverse proxy: the upload was read only up
  to the first network chunk, so ffmpeg failed with "Error opening input: End of file".

## 0.1.1 — 2026-10-20

- Walkie-talkie chirp before push-to-talk clips and (with Chime TTS) typed messages;
  new **Play a chime first** option.
- Card refuses silent recordings and shows the clip length and which speakers played it.
- HACS one-click install, release `roomcall.zip`, hassfest + HACS validation workflow.
- Home Assistant-first README and docs with card screenshots.

## 0.1.0

- mDNS discovery of Sonos, AirPlay and Cast speakers with per-device protocol preference.
- Rooms, groups and "everywhere" targets with forgiving name matching.
- Browser hold-to-talk app with live level meter and per-speaker delivery report.
- Sonos (snapshot/restore), AirPlay (pyatv) and Cast (pychromecast) backends.
- HTTP API, `roomcall` CLI (`discover`, `serve`, `send`), optional token auth.
- Demo mode with fake speakers; screenshot automation for the docs.
- Home Assistant integration: config flow, areas as rooms, push-to-talk card,
  `roomcall.broadcast` action, last-call sensor, HACS metadata and CI tests.
