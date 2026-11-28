# KaamGawah — Live Speech, Speaker Verification & Acoustic Protocol

**Release-Candidate Revision:** `1074b93` (`main`)  
**Scope:** Covers the **3 actually implemented locales only** (`en-IN`, `hi-IN` Devanagari + Hinglish, provisional `ta-IN` Tamil + Tanglish). `te-IN` and `mr-IN` remain `DEFERRED`.

---

## 1. Honest Execution Status (Automated Mocked vs. Live Human Trials)

| Verification Layer | Status | Evidence Scope & Honest Boundaries |
|---|---|---|
| **Deterministic Multilingual Parser (`backend/app/services/parser.py`)** | `PASS` *(Automated API/Unit)* | `test_voice_parser.py` passed across Devanagari/Tamil/spoken numbers, rate vs total, `"kal"` IST ambiguity, self-correction replacement (`100 nahi, 120 jodi`), `F14` multi-order clarification, hedged-number uncertainty, unrelated chatter draft preservation, and strict `confirm` gates. |
| **Browser Speech State Machine & UI (`phase4_voice_e2e.py`)** | `PASS [MOCKED_BROWSER_SPEECH_API]` | Verified in headless Chromium with explicit mock `SpeechRecognition` & `SpeechSynthesis`: stale callback rejection on cancel, `0` TTS autoplay on load, truthful missing-TTS-voice notice for `hi-IN`, 2-failure fallback escalation, and uncertain-assent (`"theek hai"`) non-commit. |
| **Consented Pending Audio Queue (`phase5_resilience_e2e.py`)** | `PASS [MOCKED_MEDIA_AND_SHARE_APIS]` | Verified in headless Chromium with mock `MediaRecorder`/`getUserMedia` requesting `echoCancellation` + `noiseSuppression`, explicit consent gate before IndexedDB save, refresh persistence, delete-during-upload tombstone race guard, and `503 PROVIDER_UNAVAILABLE` playback + manual transcription fallback. |
| **Live Consenting Human Speaker Trials (Quiet & Household/Sewing Noise)** | **`NOT RUN`** | Human participants (fluent Hindi/Hinglish and Tamil speakers), physical microphones, and realistic acoustic environments were unavailable inside this automated sandbox session. **Must never be claimed as passed until executed by human evaluators.** |

---

## 2. Consenting Live-Speech Evaluation Protocol (For Team / Phase 7 Human Run)

When human testers with Android Chrome / desktop Chrome & mic hardware execute the live protocol:
1. Obtain verbal consent from each participant; record **no raw audio permanently** unless explicitly opted into IndexedDB test cleanup right after. Do **not** test real personal earnings or PII.
2. Test each active spoken locale (`hi-IN` first, then provisional `ta-IN`, plus `en-IN` baseline) under **Quiet Room** and **Household / Sewing Machine Background Noise**:
   - **Canonical Create Order + Date:** `"Mujhe 100 jodi stitching mili hai 18 rupaye prati jodi Friday ko dena hai"` (HI/Hinglish) / `"Enakku 100 jodi stitching kidaichirukku 18 roobai"` (TA/Tanglish)
   - **Progress + Expense Bundle:** `"Aaj 35 jodi complete ki aur 40 rupaye dhage par kharch hue"`
   - **Self-Correction Replacement:** `"100 nahi, 120 jodi"`
   - **Local Numbers & Hedged Uncertainty:** `"lagbhag pachchis jodi..."` (verify `Needs one quick detail` clarification)
   - **F14 Multi-Order Clarification & Read-Only Query:** `"Completed 5 stitching pairs"` / `"Kitna paisa baaki hai"`
3. Log every attempt using raw denominators (`x/n`), critical fields (`quantity`, `unit_rate_paise`, `amount_paise`, `intent`), retry attempts before 2-failure touch escalation, browser STT recognition latency (`ms`), and final `confirm` verdict.
4. Confirm provisional `ta-IN` terminology review (or exercise `kn-IN` fallback documentation if Tamil speaker verification reveals blocking errors before public release).

| Trial ID | Speaker / Locale | Condition | Prompt / Utterance | Expected Critical Fields | Observed Critical Fields | Attempts | Latency (ms) | Outcome |
|---|---|---|---|---|---|---|---|---|
| `LS-01..LS-10` | `PENDING CONSENTING SPEAKERS` | Quiet & Household/Sewing Noise | *(Per protocol above)* | `intent`, `quantity`, `unit_rate_paise`, `amount_paise` | `NOT RUN` | `0/0` | `—` | **`NOT RUN`** |
