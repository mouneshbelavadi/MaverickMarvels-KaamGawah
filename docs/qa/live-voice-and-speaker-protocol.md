# KaamGawah — Live Speech, Speaker Verification & Acoustic Protocol

**Updated:** 2026-11-30 (IST)  
**Scope:** Live human + real-microphone verification protocol covering **Hindi/Hinglish (`hi-IN`)**, **Kannada (`kn-IN`)** and **Tamil (`ta-IN`)** alongside **English (`en-IN`)** baseline. (`te-IN` / `ml-IN` cover UI labels, basic numbers, and voice navigation with limited domain verb sets; `mr-IN` remains deferred.)

---

## 1. Honest Execution Status (Automated Mocked vs. Live Human Trials)

| Verification Layer | Status | Evidence Scope & Honest Boundaries |
|---|---|---|
| **Deterministic Multilingual Parser (`backend/app/services/parser.py`)** | `PASS` *(Automated API/Unit)* | `test_voice_parser.py` passed across Devanagari/Kannada/Tamil/spoken numbers, rupees/rates, names, pairs, field corrections (`100 nahi, 120 jodi`, `100 alla, 120 jodi`, `Ramesh nahi, Suresh`, `pair nahi, piece`, `rate 22 karo`), pending work + payment queries, confirm/cancel/uncertain gates (`hi-IN`/`kn-IN`/`ta-IN`/`en-IN`), and navigation. |
| **Browser Speech State Machine & UI (`phase4_voice_e2e.py`)** | `PASS [MOCKED_BROWSER_SPEECH_API]` | Verified in headless Chromium with explicit mock `SpeechRecognition` & `SpeechSynthesis`: `0` TTS autoplay, TTS-during-listening pause + echo drop, `Stop Listening` interim flush, `language-not-supported`/`network`/`aborted`/`not-allowed`/`no-speech` error handling, 2-failure touch fallback, Kannada voice switch (`Kannada dalli`), accessible status/alert regions, and `320px` reflow. **Does NOT prove live human microphone accuracy.** |
| **Consented Pending Audio Queue (`phase5_resilience_e2e.py`)** | `PASS [MOCKED_MEDIA_AND_SHARE_APIS]` | Verified mock `MediaRecorder`/`getUserMedia`, consent gate before IndexedDB save, refresh persistence, delete race guard, and `503 PROVIDER_UNAVAILABLE` upload recovery. |
| **Live Human + Real Microphone Input (Numbers, Rupees, Names, Pairs, Corrections)** | **`NOT RUN`** | Human participants, physical microphones, and target Android/desktop browser audio stacks were unavailable inside this automated environment. **Must be run and logged by testers before any live-mic claim.** |

---

## 2. Target Browser/Device Live Microphone Verification Protocol

Test on **target desktop Chrome/Edge (`http://localhost:3000`)** and **target Android Chrome (`https://...`)** with real microphone input after explicit permission consent:

1. Obtain verbal consent; test strictly with synthetic worker names/batches (no real personal financials or unconsented recordings).
2. Check **browser/OS speech & TTS diagnostics** on [`Settings`](../frontend/src/screens/SettingsScreen.tsx) for each locale (`hi-IN`, `kn-IN`, `ta-IN`, `en-IN`), noting installed OS TTS voices and whether Chrome `SpeechRecognition` requires internet connectivity (`network` error if offline).
3. Test the following with **real spoken microphone input** under **Quiet Room** and **Household / Sewing Machine Background Noise**:
   - **Numbers, Pairs, Names & Rupees (`hi-IN` Hinglish):** `"Mujhe Ramesh se 100 jodi silai mili hai 18 rupaye prati jodi"`
   - **Numbers, Pairs, Names & Rupees (`kn-IN` Kannada / Kanglish):** `"Ramesh avara ನೂರು ಜೋಡಿ ಹೊಲಿಗೆ 18 ರೂಪಾಯಿ ಪ್ರತಿ ಜೋಡಿ ನಾಳೆ"` / `"100 jote holige 18 roopayi prati jote"`
   - **Numbers, Pairs & Rupees (`ta-IN` Tamil / Tanglish):** `"Enakku 100 jodi thaiyal order vandhadhu 18 rubai oru jodi"`
   - **Clarification & Field Corrections by Voice:** `"Ramesh nahi, Suresh"` · `"100 nahi, 120 jodi"` · `"100 alla, 120 jodi"` · `"rate 20 karo"`
   - **Pending Work & Payment + Voice Confirm/Cancel/Navigate:** `"Kitna kaam aur paisa baaki hai"` / `"ಎಷ್ಟು ಕೆಲಸ ಮತ್ತು ಬಾಕಿ ಇದೆ"` -> `"Open earnings"` -> `"Go home"` -> `"haan save karo"` / `"houdu save maadi"` / `"cancel"`
   - **TTS Echo Guard & Permission/Silence/Offline Tests:** Start `Read Summary` while room speaker plays aloud and verify mic stops cleanly without transcribing TTS output; deny mic permission once -> verify clean error & touch recovery; toggle airplane/offline mode -> verify honest `network` connectivity error instead of fake offline recognition.
4. Log device model, browser version, OS voices list, spoken phrase, recognized transcript, observed critical fields (`quantity`, `unit`, `unit_rate_paise`, `contractor_alias`, `intent`), latency (`ms`), and pass/fail verdict in the table below.

| Trial ID | Device / Browser | Locale | Condition | Prompt Category | Expected Critical Fields | Observed Transcript & Fields | TTS Echo / Error Handling | Outcome |
|---|---|---|---|---|---|---|---|---|
| `LS-01..LS-12` | `PENDING TARGET DEVICE` | `hi-IN`, `kn-IN`, `ta-IN`, `en-IN` | Quiet & Household/Sewing Noise | Numbers, Rupees, Names, Pairs, Corrections, Queries, Navigation | `quantity`, `unit`, `unit_rate_paise`, `contractor_alias`, `intent` | `NOT RUN` | `NOT RUN` | **`NOT RUN`** |
