# KaamGawah — Bolti Passbook: Demo Video Script & Production Guide

**Status:** **`INCOMPLETE — PENDING MICROPHONE, CONSENTING SPEAKER, SCREEN RECORDER & AUTHORIZED YOUTUBE UPLOAD`**  
**Target Artifact:** `<= 180s` Public/Unlisted YouTube Demo (`ORG-07`)  
**Planned Runtime:** **`2:50` (`170` seconds)** *(10-second safety margin under the hard `180`-second cap)*  
**Target Codebase Revision:** `main` (`http://localhost:3000`, single-container keyless Docker setup)

> [!IMPORTANT]
> **Why This Deliverable Is `INCOMPLETE`:** The automated build/QA environment runs headless without `ffmpeg`, a screen recorder, a physical microphone, or a consenting human speaker. **No video file or YouTube URL exists yet.** Do not invent a video link, runtime confirmation, or live speech accuracy claim until a team member records, inspects, and uploads the video with explicit team authorization.

---

## 1. Strict Anti-Fabrication & Honesty Rules

1. **No Fabricated Media or URLs:** Never invent a YouTube URL, placeholder video ID, or recorded file timestamp. Update the status header and record the actual verified URL only after upload.
2. **Real Live App & Empty-Start Recording:** Start from a freshly reset **empty** workspace (`POST /api/demo/reset` with `seed_mode: "empty"`) so every order, progress bundle, delivery split, payment, and balance query shown in the video happens live on screen. Never pre-load `"canonical_demo"` and pass it off as live entry.
3. **Mandatory On-Screen Label If Any Sample Fallback Is Used:** The primary path uses **real browser microphone speech** (`SpeechRecognition` via `Tap to Speak`). If hardware/ambient issues force using a clickable sample chip (`Sample input — not live speech` in [SpeakHomeScreen.tsx](../../frontend/src/screens/SpeakHomeScreen.tsx)) or typed manual transcript fallback, you **MUST** display a clear on-screen overlay/caption reading **`"Sample Fallback — Non-Live Input"`** for the entire duration of that fallback shot.
4. **Grounded Claims Only:**
   - **Research stats:** Cite WIEGO (`~74M` home-based workers in India, `~44M` women) strictly as the broad national home-based worker category, and Cividep India's Ambur leather study (`80` women surveyed: `98%` piece-rate, `10%` countersigned wage cards, `80%` no written work agreement; `>10,000` local Ambur cluster estimate) strictly as the Ambur footwear beachhead—never as a national prevalence claim or SAM.
   - **Pilot targets:** Frame the `100`-worker 3-month pilot (and Round 1 targets) explicitly as **planned evaluation targets**, never as achieved field results or recovered wages.
   - **Receipt wording:** Show `"Worker-reported"` (and `"according to your records"`), never claiming legal proof or contractor verification.
   - **Locale & offline honesty:** Disclose that `en-IN`, unreviewed `hi-IN` (Devanagari + Hinglish), and provisional unreviewed `ta-IN` (Tamil + Tanglish) are active, while `te-IN` and `mr-IN` remain deferred; keyless mode uses browser speech/typing and does not perform local offline audio-file transcription (`POST /api/voice/transcribe` returns `503 PROVIDER_UNAVAILABLE` without optional keys).

---

## 2. Pre-Recording Setup & Reset Checklist

### 2.1 Start Clean Keyless Container

Run from the repository root with **no `.env` file** and **no API keys** set:

```bash
docker compose up --build -d
```

Verify the running service before opening the browser:

```bash
curl -f http://localhost:3000/api/health
curl -f http://localhost:3000/api/capabilities
```

Expected checks:
- `/api/health` returns `200 OK` with `"status": "ok"`, `"database": "ready"`.
- `/api/capabilities` returns `200 OK` with `"keyless_mode": true`, `"speech_provider": "browser"`, `"rework_resubmission_lifecycle": false`.

### 2.2 Reset Workspace to Empty State (`POST /api/demo/reset`)

Clear all prior test batches so the demo begins from a clean, empty passbook:

```bash
curl -X POST http://localhost:3000/api/demo/reset \
  -H "Content-Type: application/json" \
  -d '{"workspace_id": "ws_demo_default", "seed_mode": "empty"}'
```

Verify `GET http://localhost:3000/api/orders` returns `[]` (`0` batches) and `"workspace_version": 1`.

### 2.3 Browser, Audio & Workspace Hygiene

1. **Supported Browser & Secure Origin:** Open `http://localhost:3000` in desktop **Google Chrome** or **Microsoft Edge** (Web Speech `SpeechRecognition` requires `localhost` or `HTTPS`).
2. **Clear Local Browser Cache / Pending Queue:** In KaamGawah **Settings** (`SettingsScreen`), or via DevTools (`Application -> Clear site data`), ensure no leftover IndexedDB pending clips or stale banners exist before `Take 1`.
3. **Microphone Permission & Hardware Check:** Grant browser microphone permission once before recording, test one dry-run utterance (then reset via `POST /api/demo/reset` again!), and confirm the `Speak` tab displays **`Browser microphone ready (tap Speak to start)`** (or Hindi equivalent).
4. **OS TTS Voice Check (`Read Balance`):** Verify that an `en-IN` and/or `hi-IN` speech voice is installed in your OS/browser (`speechSynthesis.getVoices()`). If `hi-IN` TTS voice is absent on the recording laptop, record the spoken-balance shot (`1:45–2:08`) in `en-IN` (or install the OS Hindi TTS pack beforehand) so judges hear real spoken read-back—never fake audio.
5. **Clean Visual Framing:** Hide personal browser bookmarks bar, mute desktop notifications (`Do Not Disturb`), and use a readable zoom level (`100%`–`110%` at `1280x720` or `1920x1080`) so text, rupee figures (`₹`), and tap targets are crisp on small YouTube embeds.

---

## 3. Recording Tool Verification (`OBS` / Screen Recorder + Audio + Subtitles)

| Check Item | Recommended Verification Setting |
|---|---|
| **Screen Recorder** | **OBS Studio** (or OS built-in recorder with system + mic audio). Capture the clean browser window (`1920x1080` or `1280x720`, `30 fps`, `.mp4` / `H.264` + `AAC 48 kHz`). |
| **Dual Audio Routing** | Record **both** (a) presenter/speaker microphone input (`-12 dB` to `-6 dB` peaks, no clipping) **and** (b) browser/desktop audio output so the **`Read Balance`** TTS playback at `1:45–2:08` is clearly audible in the final mix. |
| **Acoustic Environment** | Record narration and live mic capture in a quiet room, speaking clearly `15–25 cm` from the mic; test a 10-second clip in OBS and play it back to verify zero echo/feedback loop. |
| **Hard Time Guard** | Keep an external stopwatch visible beside the monitor. Target **`2:50` (`170s`)**; if any segment runs over `175s`, tighten narration or re-take rather than rushing the closing line. |
| **Subtitles / Captions (Strongly Recommended)** | Add accurate English subtitles (`.srt` uploaded to YouTube Studio +/or clean lower-third English captions during Hindi/Hinglish speech) so judges unfamiliar with Hindi/Hinglish immediately follow `"100 nahi, 120 jodi"` and `"Kitna paisa baaki hai"`. |

---

## 4. Timed Shot Table & Voiceover Script (`2:50` / `170` Seconds)

> **Pacing Summary:** `0:00–0:15` (`15s`) + `0:15–0:30` (`15s`) + `0:30–0:55` (`25s`) + `0:55–1:20` (`25s`) + `1:20–1:45` (`25s`) + `1:45–2:08` (`23s`) + `2:08–2:28` (`20s`) + `2:28–2:50` (`22s`) = **`170s` (`2:50`)**.

| Time (`Dur`) | Visual / On-Screen Action | Exact UI / Spoken Inputs & Expected System Output | Narrator Script (Concise, Grounded) |
|---|---|---|---|
| **0:00–0:15** (`15s`) | Title card (`KaamGawah — Bolti Passbook`) fading into concise 2-stat problem visual (WIEGO broad category vs. Cividep Ambur beachhead), then cutting straight to the live browser window. | On-screen text: *"WIEGO: ~74M home-based workers in India (~44M women) · Cividep Ambur footwear study (80 women): 98% piece-rate, 10% countersigned cards, 80% no work agreement."* | *"Across India's ~74 million home-based workers, piece-rate artisans like Ambur's footwear stitchers often work without written agreements or countersigned cards. KaamGawah is a voice-first personal passbook that keeps every piece and rupee clear—without needing contractor login."* |
| **0:15–0:30** (`15s`) | Live app at `http://localhost:3000` (`Speak` tab). Click language selector (`hi-IN` / `en-IN`), point cursor briefly to `Browser microphone ready (tap Speak to start)` and the large `Tap to Speak` hero control. | App loads keyless (`SPEECH_PROVIDER=browser`), `0` auto-playing audio, `Speak / Work / Earnings / Settings` tabs visible. | *"Running completely keyless in Docker at `localhost:3000`, KaamGawah opens straight to a voice-first passbook. I can pick Hindi, English, or provisional Tamil, and the live browser microphone check is ready immediately."* |
| **0:30–0:55** (`25s`) | Tap **`Tap to Speak`**, speak order creation, review read-back / clarify missing due date if prompted, then tap **`Confirm & Save`**. *(If sample fallback is ever used here, show `"Sample Fallback — Non-Live Input"` overlay.)* | **Spoken (`hi-IN` / `en-IN`):** `"Mujhe Ramesh se 100 jodi stitching mili hai 18 rupaye prati jodi"` *(or `"New order 100 pairs stitching at 18 rupees per pair for Ramesh"`)* -> Draft shows `100 pairs @ ₹18.00 = ₹1,800` potential, contractor `Ramesh`, optional due date omitted (`not overdue`) -> Confirm saves `v1` (`0` writes before confirm). | *"Let's log a new batch by voice: 100 stitching pairs from Ramesh at 18 rupees per pair. Notice nothing writes to SQLite until I review the read-back—including keeping an omitted due date explicitly unknown—and tap Confirm. Saved: 1,800 rupees expected potential."* |
| **0:55–1:20** (`25s`) | Speak atomic progress + expense bundle, confirm once; then speak remaining `65` pairs completed, confirm; open **`Work`** / **`Earnings`** briefly to show history & `-₹40` pre-acceptance net fidelity. | **Turn 1 spoken:** `"Aaj 35 jodi complete ki aur 40 rupaye dhage par kharch hue"` -> Atomic bundle (`+35` completed + `₹40` thread) saves in one transaction -> `35/100` complete, `65` remaining, **`-₹40` pre-acceptance net earned/cash**. **Turn 2 spoken:** `"65 jodi aur complete ki"` -> **`100/100` complete**. | *"Next, I speak today's work and supply cost together: 35 pairs done and 40 rupees spent on thread. They save atomically, and before any delivery is accepted, Earnings honestly shows minus 40 rupees net. Adding the remaining 65 pairs brings completion to 100 out of 100."* |
| **1:20–1:45** (`25s`) | Speak delivery split on **`Speak`** tab, confirm, then view the **`Work`** batch detail card showing the 4-way split and separated confirmed vs. conditional totals. | **Spoken:** `"100 jodi diya, 80 pass, 15 rework"` *(or `"Delivered 100 pairs, 80 accepted, 15 rework"`)* -> System auto-derives **`5` unaccounted** (`80/15/0/5`, `100 = 80+15+0+5`). Displays **`₹1,440`** accepted gross, **`-₹40`** expense, **`₹1,400`** net earned, plus separate conditional **`₹270` rework** & **`₹90` unaccounted** (never payable). | *"Now at handover: 100 delivered, 80 accepted, 15 returned for rework. KaamGawah automatically flags the missing 5 pairs as unaccounted. Confirmed earnings are 1,440 rupees—1,400 net after thread—while 270 rupees rework and 90 rupees unaccounted stay clearly separated as conditional."* |
| **1:45–2:08** (`23s`) | Speak `₹1,000` partial payment and confirm; then speak balance query; show read-only **`Passbook Answer (Read-only)`** card and tap **`Read Balance`** to play spoken `₹440` output aloud. | **Turn 1 spoken:** `"1000 rupaye mile"` -> Confirm (`₹1,000` received). **Turn 2 spoken:** `"Kitna paisa baaki hai"` *(or `"What is my balance?"`)* -> Zero autoplay on load; user taps **`Read Balance`** -> plays exact server summary (`₹1,440` accepted, `₹1,000` received, **`₹440` outstanding**). | *"After recording a 1,000-rupee partial payment, asking 'How much balance is left?' opens a read-only answer—silent by default for privacy. Tapping Read Balance speaks the exact server-verified 440 rupees outstanding."* |
| **2:08–2:28** (`20s`) | On **`Speak`**, demonstrate spoken self-correction (`"100 nahi, 120 jodi"` replacing `100 -> 120` in Draft Review, then cancel cleanly so canonical `₹440` remains) **OR** show offline/recovery (`Pending audio — NOT saved earnings`) + open Receipt Preview showing **`Worker-reported`** badge & excluded expenses. *(If clicking a sample chip, show `"Sample Fallback — Non-Live Input"` overlay.)* | **Self-correction:** `"100 nahi, 120 jodi"` replaces `100 -> 120` (never `220`), then Cancel (`0` writes). **Receipt Preview:** Shows `"Worker-reported"` badge (zero contractor-verified stamp), personal expenses unchecked by default, Copy / Download `.txt` / Share. | *"Workers can also correct themselves mid-sentence—'100 nahi, 120 jodi' replaces 100 with 120 instead of adding them—or queue consented clips when offline as pending input, never fake earnings. And sharing a receipt clearly marks it 'Worker-reported' with personal expenses excluded by default."* |
| **2:28–2:50** (`22s`) | Closing architecture/honesty slide (or split-screen over app `Settings` capabilities): dependencies, honest limits, planned pilot targets, and closing tagline. | On-screen bullets: **Stack:** Single Docker container (`3000:8000`), keyless `browser` STT/TTS + integer-paise SQLite (`503` without optional upload keys). **Limits:** `en-IN`, unreviewed `hi-IN` & provisional `ta-IN`; `te-IN`/`mr-IN` deferred; live speaker trials pending. **Target:** Planned `100`-worker 3-month Ambur pilot. | *"Under the hood, KaamGawah runs keyless in one Docker container with deterministic integer-paise SQLite math and graceful text fallbacks if speech or network fails. Active locales cover English, Hindi, and provisional Tamil—live speaker field trials and a planned 100-worker pilot come next. KaamGawah gives workers their own record of what they made, what they received and what remains to be clarified — in their own language. Every piece counts. Every rupee matters."* |

---

## 5. Post-Recording & Logged-Out YouTube Verification (`ORG-07` / `M8`)

Before submitting the YouTube URL in the hackathon portal, execute **every** check below:

1. **Runtime Audit (Local File):** Check exact media duration of the exported `.mp4` (in File Explorer Properties, VLC, or `ffprobe`) and confirm it is **`<= 180` seconds** (target `2:50` / `170s`).
2. **Team Authorization & Privacy Scrub:**
   - Confirm team authorization to upload to the designated YouTube channel.
   - Visually scrub every frame to confirm **no** `.env` files, API keys, personal notifications, private bookmarks, real worker PII, or unlabelled sample inputs appear.
3. **Upload Settings on YouTube Studio:**
   - Set visibility to **Public** or **Unlisted** (never *Private*).
   - Set audience to **"No, it's not made for kids"** (avoids playback/embed restrictions).
   - Attach the verified English `.srt` captions (or review auto-captions for Hindi/English accuracy and fix any misheard rupee numbers).
4. **Logged-Out Incognito Playback Verification (`M8` Gate):**
   - Open a **logged-out Private / Incognito browser window** (no Google account signed in).
   - Paste the exact submission YouTube URL and verify:
     1. Video loads immediately with no sign-in gate, age gate, or copyright mute.
     2. YouTube player timeline displays **`<= 3:00`** (`<= 180s`).
     3. Both presenter voiceover and the **`Read Balance`** TTS audio (`1:45–2:08`) are clearly audible.
     4. Any non-live sample chip usage (if present) clearly displays **`"Sample Fallback — Non-Live Input"`** on screen.
     5. Captions/subtitles toggle cleanly and match spoken amounts (`₹1,800`, `₹1,440`, `₹1,000`, `₹440`, `-₹40`, `₹270`, `₹90`).

---

## 6. Cross-References

- [Live Voice & Speaker Protocol](../qa/live-voice-and-speaker-protocol.md)
- [F01–F18 Functional Traceability Report](../qa/f01-f18-report.md)
- [Public Safety & Release Audit](../qa/public-safety-and-release-audit.md)
- [Repository README](../../README.md)
