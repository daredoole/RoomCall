# Home Assistant

RoomCall is a native Home Assistant integration. It runs **inside** Home Assistant, so there is no
separate server: your speakers are the media players Home Assistant already controls, and your
rooms are Home Assistant areas.

![RoomCall card on a desktop dashboard](assets/ha-dashboard-desktop.png)

Screenshots render the real card with sample data and simulated devices in a test
harness. See [capture sources and validation limits](screenshots.md).

## Before you start

- **Home Assistant 2025.6** or newer. Version 2026.11 and newer include the Marketplace; older
  versions use [HACS](https://hacs.xyz/docs/use/).
- **HTTPS or the companion app** for the microphone. Browsers only allow the mic on secure pages,
  so open Home Assistant through Nabu Casa, a reverse proxy, Tailscale, or the mobile app.
- **A reachable internal URL.** Speakers download each clip from Home Assistant. Check
  *Settings → System → Network → Local network* is an address your speakers can reach
  (for example `http://192.168.1.10:8123`).

2025.6 is the declared integration minimum; CI exercises HA 2026.2.3 and 2026.10.2.
The [native app](native-ios.md) requires HA 2026.10 or later for PKCE sign-in.

## 1. Install

=== "One click"

    [![Open RoomCall in your Home Assistant Marketplace or HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=daredoole&repository=RoomCall&category=integration)

    Click **Install** in the Marketplace, or **Download** in HACS. The Marketplace continues to
    setup when it can; restart Home Assistant if it asks you to. HACS always needs a restart.

=== "Search"

    - **Marketplace (2026.11 and newer):** **Settings → Marketplace** → search **RoomCall** →
      **Install**. The first install asks you to accept that community projects are not
      reviewed by the Home Assistant project.
    - **HACS (older versions):** search **RoomCall** → **Download** → restart Home Assistant.

=== "Manual"

    Download `roomcall.zip` from the
    [latest release](https://github.com/daredoole/RoomCall/releases/latest), unzip it into
    `/config/custom_components/roomcall/` and restart Home Assistant.

## 2. Add the integration

[![Open your Home Assistant instance and start setting up RoomCall.](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=roomcall)

Or go to **Settings → Devices & services → Add integration → RoomCall**.

After setup, open the card’s **Settings → Setup and sound tests** and apply a guided
setup plan. **Test each room** plays one selected speaker at a time. Answer **Yes**
only when you hear it; **No** shows a troubleshooting link, and **Skip** leaves that speaker
unverified. Reports survive a reload and appear in integration diagnostics and setup
tools. A playback request being accepted never counts as a listening confirmation.

Pick your speakers. Everything else is under **Configure** on the integration:

| Option | Default | What it does |
|---|---|---|
| Speakers | announce-capable players | Media players that make up the intercom |
| Announcement volume | speaker's current volume | Fixed volume for calls (Sonos) |
| Microphone boost | 0 dB | Raise if phone recordings sound quiet |
| Text-to-speech engine | your default | Used by `roomcall.broadcast` messages |
| Speaking speed | 1 | 0.5–1.5. Lower it (try 0.85) if typed messages and announcements sound rushed; pitch is unchanged. Also in the card's **Settings → Setup** |
| **Chime** → chime | Walkie-talkie chirp | Chirp, ding, double beep, rising tones, doorbell, or none |
| **Chime** → custom file or URL | — | Your own sound, e.g. `/config/www/chime.mp3`; overrides the chime |
| **Delivery** → delay between speakers | 250 ms | Stops several Sonos in one home from dropping the same announcement |
| **Delivery** → retry | on | Tries a failed speaker once more after a second |
| **Delivery** → urgent call volume | 0.8 | Volume for urgent calls |
| **Quiet hours** → start / end / volume / rooms to skip | off | Quieter calls at night that skip bedrooms |
| **Notifications and replies** → phones | none | Phones notified about each call (not the caller's own) |
| **Notifications and replies** → dashboard | — | Path of the dashboard with the card; adds a **Reply** button |
| **Notifications and replies** → speech-to-text | none | Adds what was said to notifications and history |

!!! tip "One entity per speaker"
    A physical speaker often has several media players (native Sonos plus Music Assistant, Cast
    plus Android TV…). Pick one per speaker so messages do not play twice. RoomCall suggests
    audio-capable routes, favors native players within a known physical pair, and leaves
    uncertain Music Assistant identities unchecked until you select them.

The speaker picker offers devices available now or last available within **24 hours**.
An `off` Cast speaker is still available in standby. Old unavailable devices are hidden
unless already saved in RoomCall, so you can remove or replace existing selections.
Recent availability is tracked across restarts and bootstrapped from HA recorder history
when available; a restored entity or an unavailable-state heartbeat does not count as online.

For an Android/Google TV, add **Google Cast** and select its Cast media player.
**Android TV Remote** can turn the box on and launch apps, but cannot play RoomCall audio
URLs. Guided setup identifies it as a control, with a disabled audio checkbox. Cast and
remote entities are paired only through verified device identity or an explicit alias;
matching room names alone do not establish that they are the same box.

![Recent Google Cast speaker and Android TV companion control](assets/ha-device-discovery.png)

!!! info "Rooms come from areas"
    Each speaker's room is its entity area, or its device area. Speakers without
    an area remain available through **Everywhere** or an explicit speaker ID,
    but have no room button — assign them in *Settings → Areas*.

    If you use Home Assistant floors, the card also offers a floor when it holds two or
    more RoomCall rooms and is not your whole house. A card limited to some rooms shows
    a floor only when all of that floor's rooms are on the card.

## Music Assistant speakers

Music Assistant players can receive recorded voice clips and generated speech through
`music_assistant.play_announcement`. RoomCall supplies the clip URL, disables MA’s extra
pre-announcement because the clip already contains RoomCall’s chime, and sends an optional
announcement volume as a percentage. MA manages playback interruption and restoration;
what a player actually supports depends on its MA provider. An accepted request does not
confirm that anyone heard it.

RoomCall recommends MA players automatically only when it has physical identity evidence:
a shared registry device, MAC address, validated serial identity, or an explicit physical
speaker alias. A known MA/native pair becomes one destination, preferring the available
native player by default. Names, models and room membership alone never establish a pair.

The pinned HA integrations usually expose MA’s own player ID without a native-device link.
Those uncertain MA players remain unchecked in guided setup. Select an MA-only player
manually under **Speakers**, and assign it a Home Assistant area so calls can target its room.
This applies to MA-only Snapcast, Squeezebox and other providers as well: discovery cannot
prove that a player has no native copy just from its name.

To prefer MA for a known pair, select both player entities under **Speakers**, then open
**Configure → Communication → Prefer Music Assistant in these rooms**. Select the rooms
where MA should win. Availability still wins over the preference. The setting changes the
choice within a proven pair; it does not replace other speakers in that room or establish
identity for an uncertain MA player.

If HA has no shared identity for a pair you have verified yourself, use **Physical speaker
aliases**, giving just those two entities the same value:

```json
{
  "media_player.kitchen_sonos": "kitchen-physical-speaker",
  "media_player.kitchen_ma": "kitchen-physical-speaker"
}
```

Do not group distinct speakers under one alias. Selecting two uncertain copies without an
alias can still play both; the room preference cannot safely infer that they are one device.
A missing MA announcement service is reported as a failed request, without falling back to
a second player or claiming audible delivery. MA is optional; RoomCall does not load its
integration or install its client library for households that do not use it.

MA can keep the HA service call open through announcement playback and restoration. RoomCall
allows at least five minutes, extending that budget for a longer known clip. An existing job
expiry can still end the wait sooner. MA requests are not automatically retried, even when the
global native-speaker retry setting is on: an error or timeout can arrive after playback has
started. A timeout is reported as an unknown playback outcome, without replaying the clip.
The card’s final request result may arrive after MA has finished the announcement.
After a successful blocking MA response, RoomCall releases its speaker lease without
waiting through the clip again. Failed or timed-out requests keep the conservative
lease wait because remote playback may still be active.

For a proven pair, the native entry’s area determines the room preference when available;
an MA area is the fallback. Put both entries in the same HA area for room-targeted calls,
since ordinary room routing still follows the configured entity/device areas.

**Live streaming to MA players is unverified.** Use `live: false` in the card configuration
to record the whole voice message before sending it. The tests cover recorded clips, not a
real MA server consuming a growing live URL. Provider-specific ducking, group behavior and
restoration still need a listening test; see [MA’s announcement documentation](https://www.music-assistant.io/integration/announcements/).

## 3. Add the push-to-talk card

The integration registers the card automatically — no dashboard resource needed. Edit a
dashboard → **Add card** → **RoomCall**. New cards start in **Simple**. Pick a room and hold the large
microphone button. Switch to **Advanced** for the previous card, including Type, Ask,
recent calls and the existing [layout choices](#layouts). Switching leaves a typed
draft in place. On existing cards Advanced opens first. A reply link opens the
reply controls without changing the saved view.

![Simple view with the room dial](assets/ha-intercom-view.png){ width="240" }

RoomCall saves the last view locally for each signed-in account, dashboard view,
card title and room. Two cards with identical titles and rooms on the same page
share the preference. Clearing site data resets it. When local storage is blocked,
the switch still works for the current session.

In **Simple → Walkie-Talkie**, choose each other and tap **Join** on both
devices. Each channel lasts up to 15 minutes. Leave it to stop receiving audio.
**People** in Simple calls another open card after both users opt in under
**Settings → App calls**. When the recipient answers and the connection
opens, both microphones are live. Tap **Mute** or **Unmute** at any time.
Refresh both dashboards if the call still uses speaking turns.
Choose **Invite** when a trusted recipient has
enabled phone invitations and their card is closed. In Advanced use **Call**
to open the same contact list. The original people
buttons still select speakers by room presence. [Set up app calls](communication.md#app-calls).

Use the visual editor or start with this configuration.

```yaml
type: custom:roomcall-card
title: Intercom
# optional:
initial_view: simple           # simple or advanced, before a user makes a choice
room: kitchen                  # where this card is; replies come back here
default_room: basement         # room preselected
rooms: [kitchen, living_room]  # limit the room buttons
people: true                   # person buttons (true, false, or a list of person entities)
history: 3                     # recent calls to show (0 to hide)
layout: simple                 # simple, default, compact or kiosk (default when omitted)
appearance: glass              # glass (Apple-like), material, or home-assistant (your dashboard theme)
theme: auto                    # auto (follows Home Assistant), light or dark
color: "#0a84ff"               # talk button colour; Material builds its whole palette from it
live: true                     # stream while you talk (false: record, then send)
tap_to_talk: false             # true: tap to start, tap again to stop
```

<div class="grid" markdown>
![Pick a room or a person](assets/ha-card-mobile.png){ width="240" }
![Hold to talk](assets/ha-card-talking.png){ width="240" }
![Playback requests accepted; audibility unconfirmed](assets/ha-card-delivered.png){ width="240" }
</div>

Hold the button and talk. With **live calls** (the default), audio streams while
you hold the button. Speaker startup, buffering and queues determine when playback
begins and ends; release ends capture, not necessarily speaker playback. Set
`live: false` to record the whole message first and then send it. The card reports
playback-request acceptance and separate device evidence, not whether anyone heard it.

If holding a button is hard, turn on **Tap to start and stop** in the card editor. The
microphone stays on after you tap, so it also closes itself after 2 minutes, or when you
leave the page or window. Keyboard users press Space or Enter once to start and again
to stop.
If your microphone records silence (wrong input
selected), the card says so instead of sending an empty clip.

- **Urgent** (top right) plays the next call at the urgent volume and ignores Do Not Disturb
  and quiet hours.
- **Bell** toggles **Do Not Disturb**: only urgent calls play while it's on.
- **People** buttons call whoever you tap in the room they're in (see [Call a person](#call-a-person)).
- **Recent calls** can be replayed in the browser, and **Reply** aims the card back at the caller.

### Layouts

These settings control the **Advanced** view.

<div class="grid" markdown>
![Simple: rooms, talk and the latest call](assets/ha-card-simple.png){ width="240" }
![Compact](assets/ha-card-compact.png){ width="240" }
![Kiosk for a wall tablet](assets/ha-card-kiosk.png){ width="240" }
![Reply mode](assets/ha-card-reply.png){ width="240" }
</div>

`simple` shows the room buttons, the talk button, its status and the latest call
(with replay and reply when available). **More** reveals Urgent, Do Not Disturb, people,
Talk / Type / Ask, Settings and the rest of the recent calls; **Less** hides them
again and returns to Talk. Door and task banners still appear when needed. New cards
from the card picker use `simple`; a card saved without `layout` keeps `default`
(Standard), which shows everything at once.

`compact` reduces the talk control's size while retaining destination and messaging
controls. It still needs space for wrapped room buttons. `kiosk` provides a big
button for a wall tablet.

### Settings panel

Open **Settings** with the sliders button. On a phone, tap a page and use the
back arrow to return to the menu. On a wide dashboard, switch pages from the sidebar.

<div class="grid" markdown>
![Settings menu](assets/ha-settings.png){ width="200" }
![Setup and sound tests](assets/ha-settings-speakers.png){ width="200" }
![App calls](assets/ha-settings-calls.png){ width="200" }
![Siri Shortcuts](assets/ha-settings-shortcuts.png){ width="200" }
![Room stations](assets/ha-settings-stations.png){ width="200" }
![Voicemail](assets/ha-settings-voicemail.png){ width="200" }
![Connect the iPhone app](assets/ha-settings-phone.png){ width="200" }
</div>

- **Setup and sound tests** — guided setup (scan, review a plan, apply, undo) and a test
  sound per speaker that you confirm you heard ([details](agent-setup.md)).
- **App calls** — allow or pause calls here, choose a Companion phone and decide
  [who can invite you](communication.md).
- **Siri Shortcuts** — per-room or live-picker shortcuts ([guide](siri-shortcuts.md)).
- **Room stations** — make this dashboard callable from other dashboards ([details](communication.md#browser-room-stations)).
- **Voicemail** — appears when voicemail is enabled in the options.
- **iPhone app** — connect the separate RoomCall app with a QR code. Home Assistant
  Companion users can set up invitations entirely in **App calls**.

### To do

![The To do list with a task to confirm](assets/ha-card-tasks.png){ width="260" align=right }

Announcements with a **task to confirm** appear at the top of the card while they're open.
The green button carries the task's own words (*Took out the dry clothes*); the snooze icon
reminds again in 30 minutes. There is deliberately no dismiss button
([how tasks work](announcements.md#tasks-confirm-it-was-actually-done)).

Cards use automatic height in Sections dashboards so wrapped room buttons, messaging
forms and expanded setup push the next card down. If an existing dashboard pins a
row count, the card scrolls within that space. Remove the saved row count, or set
`grid_options: {rows: auto}`, to let it grow with its contents.

## Replies

With phones and a dashboard path set, every call sends a notification such as
**Kitchen → Basement: "dinner's ready"** with a **Reply** button. Tapping it opens your dashboard
with the card already aimed back at the caller's room, so you just hold and talk. The caller's own
phones are skipped.

For replies to know where a call came from, set `room:` on each card (for example the kitchen
tablet's card gets `room: kitchen`).

!!! note "Replying without a phone"
    Sonos, HomePod and Nest speaker microphones are reserved for their own voice assistants.
    Add a small Assist satellite to the room and turn on
    [hands-free talk-back](communication.md#hands-free-talk-back) to answer out loud.

## AV receivers and TV boxes

RoomCall requests `announce: true` only when a player advertises support. Mixing,
ducking and interruption behavior depend on the integration and device. Other
routes — such as HEOS receivers or TV boxes through Cast — may interrupt the
current source. With restoration enabled, RoomCall attempts to restore supported
state after the playback lease:

| Before the call | After the call |
|---|---|
| Receiver on the TV input | Switched back to the TV input, same volume |
| Receiver off | Turned back off |
| TV box in Netflix, YouTube… | The same app reopened (where you were in it is up to the app) |

RoomCall pairs controls using a shared registry device, MAC address, or a verified
manufacturer/model/serial identity, or explicit physical-speaker aliases. A matching
model and room alone are insufficient. For a receiver, choose its **HEOS** entity
as the speaker and add **Denon AVR Network Receivers** for power/input control.
For Android/Google TV, choose its **Cast** entity and add **Android TV Remote** for
wake-up, app reopening and supported play/pause commands. Remote-control entities
are not advertised as audio-URL players merely because they can launch apps.

Before playback, RoomCall wakes a verified control when needed, selects the known
input (HEOS Music for a paired HEOS receiver), and confirms the reported state.
Denon’s underlying **NET** report is accepted as the same input. After waking or changing
the input on a Denon AVR, RoomCall waits **10 seconds** before sending audio, because HA can
report the new state before the amplifier becomes audible. It waits another **2 seconds**
after playback before restoring the input, volume and power.
Preparation failure stops dispatch and attempts to undo the temporary changes.
Power, input, volume and mute are saved for restoration. Attributes hidden in
standby are captured after wake and before overrides. Lost connectivity can prevent
restoration; its request outcome is separate from playback acceptance/audibility.

To tune a slow receiver or another speaker, open **Configure → Communication → Speaker
startup and restore delays**. Enter overrides keyed by the selected playback entity:

```yaml
media_player.living_room_heos:
  startup_delay: 12
  restore_delay: 3
media_player.office_cast:
  startup_delay: 4
  restore_delay: 1
```

Each value is seconds, from **0 to 60**. An explicit startup override applies before every
send, including when the device is already on. Omitted fields use the defaults above for
paired Denon receivers and zero for other players. Setting zero disables that extra delay;
RoomCall still waits for playback to finish. These delays do not prove audibility or change
Music Assistant’s own announcement completion semantics.

**Preview recipients** identifies the controller/source and the restoration
limitations. The delivery timeline reports pending, completed, failed or skipped
restoration separately. A changed Cast session, externally changed receiver input,
or revoked permission prevents RoomCall from overwriting that newer state.

Plain replayable Cast media can be loaded at its last reported position where
supported, preserving paused/playing state. Android apps can be reopened and sent
supported transport commands. DRM, expired URLs and provider-owned sessions may
prevent full recovery; reopening Netflix does not guarantee the same episode or
timestamp. Recognizable RoomCall/TTS URLs are not resumed as background media.

!!! tip "Receiver plus TV box in one room"
    If a TV box plays through the receiver, select one audio route for that output.
    HEOS uses the receiver’s network input; changing that input may also affect video.
    To interrupt the box itself, use its Cast endpoint, paired Android controls and an
    explicit receiver/HDMI route. Restoring the receiver input alone does not pause
    or rewind a program running on another device.

Turn this off under Configure → Delivery → *Put speakers back after a call*.
An explicit/verified receiver route can still prepare its input when restoration
is disabled; it then leaves that input selected. HDMI wiring requires an explicit
[playback route](communication.md#playback-device-routes); it is not inferred from
room names. Selecting multiple entities sharing the same output does not send
duplicate audio, and calls using that output share a playback lease.

## Do Not Disturb and quiet hours

- `switch.roomcall_do_not_disturb`: while on, normal calls are refused and urgent calls still play.
  Turn it on in your bedtime routine.
- **Quiet hours** (Configure → Quiet hours): calls play at the quiet volume and skip the rooms you
  pick (for example the kids' rooms). The card tells you which rooms were skipped.

## Call a person

`people: [person.alex]` in the action, or a person button on the card, plays wherever that
person is right now. RoomCall follows the person's device trackers to a room-presence sensor
(any `sensor.*_area` on the same device, as [Bermuda](https://github.com/agittins/bermuda)
creates), or uses a tracker or sensor whose state is an area name. If it can't tell where they
are, the call is refused instead of playing in the wrong room.

## `roomcall.broadcast` action

Speak a message (text-to-speech) or play an audio URL in rooms or wherever people are:

```yaml
action: roomcall.broadcast
data:
  areas: [kitchen, basement]   # omit for every RoomCall speaker
  floors: [upstairs]           # optional, id or name
  labels: [bedrooms]           # optional, on the speaker, its device or its room
  message: Dinner is ready
  volume: 0.4                  # optional, Sonos
```

```yaml
action: roomcall.broadcast
data:
  people: [person.alex]
  message: Your ride is here
  priority: urgent             # louder, ignores Do Not Disturb and quiet hours
```

```yaml
action: roomcall.broadcast
data:
  areas: garage
  media_url: http://homeassistant.local:8123/local/chime.mp3
```

RoomCall prepares its configured chime and speech together; Chime TTS is not required.
With the chime off, it uses HA's direct TTS route. The action returns per-speaker
request results, so scripts can react to failures:

```yaml
- action: roomcall.broadcast
  data: { areas: basement, message: "Laundry is done" }
  response_variable: call
- if: "{{ not call.ok }}"
  then:
    - action: notify.mobile_app_phone
      data: { message: "Basement playback request failed; check RoomCall history" }
```

Siri, Apple Watch and CarPlay can call this too — see [Siri and Shortcuts](siri-shortcuts.md).

## Entities

- `notify.roomcall_<room>`: one per room — `notify.send_message` speaks the message there
  (see [Blueprints](blueprints.md#room-notify-entities)).
- `sensor.roomcall_last_call` reports the time, `kind`, `priority`, `ok`, `accepted_count`,
  `failed_count` and `skipped_count`. Acceptance alone does not establish audibility.
  Before upgrading, migrate automations that use the former `target`, `from`, `delivered`,
  `failed`, `skipped`, `text` or `history` attributes. Use the sending action's response
  for per-speaker details. Earlier Recorder entries and backups remain subject to their
  original retention settings.
- `switch.roomcall_do_not_disturb`: see above.
- Per announcement (its own device, *Announcement: name*): `button.<name>_play_now` and
  `switch.<name>_enabled`, whose attributes describe the schedule or trigger, targets,
  `last_played` and `last_error`. See [Announcements](announcements.md).

AI agents and voice assistants: see [Managing RoomCall with AI](ai.md) — the `RoomCallAnnounce`
Assist intent, every action and field, and how announcements are created through the API.

## Diagnostics and Repairs

- **Repairs** (Settings → System → Repairs) flag speakers that are unavailable, a missing local
  network URL, or an HTTPS internal URL that speakers may refuse.
- **Download diagnostics** on the RoomCall integration for bug reports. What people said
  (messages and transcripts) and phone names are removed.

## How playback works

**Live calls** (the default) stream from the card over Home Assistant's WebSocket: ffmpeg encodes
the audio to MP3 as it arrives (chime first) and speakers play one growing URL, so they start
while you are still talking. **Recorded calls** (`live: false`, typed messages and automations)
are prepared before dispatch. RoomCall-hosted recordings and prepared speech are
held for up to two minutes; external URLs and direct TTS have their own provider lifetimes.
Either way each speaker gets `media_player.play_media`, a short moment apart. Speakers that support it get `announce: true`,
so Sonos lowers the music instead of stopping it.

Uploads, history, replays, clips and live call audio require a signed-in Home Assistant user.
Speakers cannot sign in, so each speaker is handed a signed link that works for two minutes,
the same way Home Assistant lets speakers fetch its own media. The built-in chime tones are public.

### Room history and privacy

Only the sending HA account sees its room history by default. A message from an automation
without a sender has no default viewer. An administrator can use **Settings → Devices & services
→ RoomCall → Configure → Communication** to share future history and replay with named accounts.
This grants access across **all rooms**, including automated announcements. A shared dashboard
or the card’s history display setting does not grant access. Each read also checks access to the
players in the delivery results. Removing a listener blocks future reads of existing entries,
even after adding them again. A copy already downloaded may remain on that device.

Turn off **Keep room audio in memory for replay** to clear the replay cache and stop retaining
new replay audio. History holds at most 20 summaries in memory. With replay enabled, cached
recordings expire after 24 hours or earlier on eviction. Summaries may outlast the audio.
Both survive an options reload and clear on restart. Short-lived speaker links, configured
mobile notifications, voicemail and durable jobs have separate lifetimes and audiences.
See [retention settings](communication.md). Private card-to-card audio never enters room history.

If a selected contact goes offline, select the desired endpoint again. The card can show a
phone invitation instead. In Advanced, **Settings → App calls → Call diagnostics** can show
turn times, network jitter, mean buffer delay and cumulative lost packets and concealed
samples where the browser provides them. These counters describe reception during the call.
They cannot measure the delay between speaking into one phone and hearing the other.

!!! warning "Keep the internal URL on plain http"
    Speakers download clips from Home Assistant's internal URL. If you put Home Assistant behind
    a reverse proxy with a home-made certificate for the microphone, leave the **internal URL** on
    `http://<ip>:8123`: Sonos and Cast speakers can't trust a home-made certificate.
