# KaamGawah — Bolti Passbook: Voice & Localization Plan

- **Document status:** Contracts & Localization Baseline (**PLANNING ONLY — NOT RUN / UNVALIDATED**)
- **Date:** 28 November 2026 (IST)
- **Target submission deadline:** 30 November 2026, 11:59 PM IST (per supplied authenticated dashboard instructions; public organizer website showed `29 November` — confirm live portal before submission)
- **Sources of truth:** `KaamGawah_Hackathon_Master_Handoff.md` (§§0, 2, 4, 5.2, 6, 7, 8, 9.2–9.3, 10.2–10.4, 11, 12.2, 16) and `KaamGawah_Antigravity_Development_Playbook.md` (§1, §3, §4 `kaamgawah-voice-transactions`, §6 Phase 0, Phases 3–6)
- **Round 2 brief compatibility:** **UNVERIFIED** (proceeding on finalized Round 1 concept + supplied Round 2 dashboard build rules under explicit user authorization in Playbook §1)

---

## 1. Mandatory Organizer Rules vs. Engineering Recommendations

To prevent scope confusion or false compliance claims, mandatory Round 2 organizer constraints are kept strictly separate from engineering recommendations frozen for Phase 0.

| Classification | Requirement / Decision | Source Basis | Current Status |
|---|---|---|---|
| **Mandatory Organizer Rule** | App starts from root `docker-compose.yml` on exposed port (`3000:8000`) and displays the real app main screen without `.env`, secret keys, or AI account login. | Handoff §2 | `PLANNED` (Phase 1) |
| **Mandatory Organizer Rule** | If an optional keyed feature is absent, degrade gracefully (e.g., `"key not set"` / `"Voice provider key not set"`), never crash or require organizer-supplied keys. | Handoff §2, §11.2 | `PLANNED` (Phases 1, 4) |
| **Mandatory Organizer Rule** | Pitch deck PDF (extractable text) must accurately disclose actual voice tools, AI models/services used, and fallback if they become costly or stop working. | Handoff §2, §9.3 | `PLANNED` (Phase 7) |
| **Mandatory Organizer Rule** | Working prototype (~300+ lines of original code), public GitHub repo, <= 3-minute YouTube demo, and single Round 2 submission by 30 Nov 2026, 11:59 PM IST. | Handoff §2, §0 | `PLANNED` (Phases 1–8) |
| **Mandatory Organizer Rule** | No fabricated claims about real users, speech accuracy benchmarks, partnerships, or live recognition where samples/text fallback were used. | Handoff §0, §5.2, §9.2 | Enforced across all phases |
| **Engineering Recommendation** | Prioritize P0 launch scope: **Hindi / Hinglish (`hi-IN`) + provisional Tamil (`ta-IN`, swap option `kn-IN`) + English (`en-IN`) fallback**, deferring `te-IN` and `mr-IN` until validated. | Handoff §7, §11.1; Playbook §3, §6 Phase 0 | Frozen for Phase 0 |
| **Engineering Recommendation** | Default keyless browser route (`SpeechRecognition` + `speechSynthesis` + `MediaRecorder`) paired with a permanent deterministic parser (`POST /api/voice/parse`) and touch/text structured review. | Handoff §9.2; Playbook §3, §6 Phases 3–5 | Frozen for Phase 0 |
| **Engineering Recommendation** | Single runtime container (Node React build -> FastAPI serving static UI + API on `0.0.0.0:8000` mapped to host `3000`); no Docker audio-device privileges; no mandatory on-device ML weights or GPU dependencies. | Handoff §9.1–9.2; Playbook §3, §6 Phase 4 | Frozen for Phase 0 |
| **Engineering Recommendation** | Defer external STT/LLM providers (`Sarvam AI`, `BHASHINI`, `AI4Bharat`) in Phase 0 until real credentials, docs, pricing, and locale testing are verified; assume no public Wispr backend STT API. | Handoff §9.2, §16; Playbook §3, §6 Phase 0 | Frozen for Phase 0 |

---

## 2. Language Scope & P0 Selection

Activity 2 originally drafted six target Indian locales (`hi-IN`, `kn-IN`, `ta-IN`, `te-IN`, `mr-IN`, `en-IN`). Under the 30 November 2026 prototype deadline and zero-field-benchmark constraint (Handoff §§4.3, 7, 11.1, 16; Playbook §3, §6 Phases 0 & 3), claiming all six languages without speaker and device verification would violate prototype honesty.

### 2.1 Locale Comparison: Full Activity 2 Target vs. P0 Launch Scope

| Locale | Language | P0 Scope Status | Grounded Rationale | P1 / Post-Prototype Path |
|---|---|---|---|---|
| **`hi-IN`** | Hindi / Hinglish | **P0 Primary** | Matches the canonical synthetic workflow (`"Mujhe 100 jodi silne ke liye mili hain..."`, `"Aaj 35 jodi complete ki..."`, `"Mera kitna paisa baaki hai?"`) and mixed Hinglish speech patterns (Handoff §§5.2, 6.4, 11.1). | Expand dialect/numeral variations after Phase 4/6 speaker tests. |
| **`ta-IN`** | Tamil | **P0 Provisional 2nd Locale** *(or `kn-IN` swap)* | Aligned with Cividep India Ambur leather footwear homeworker evidence (80 women surveyed in Ambur, Tamil Nadu; >10,000 cluster estimate) and the fictional Ambur stitcher persona Lakshmi (Handoff §§4.1, 6.1; Playbook §3, §6 `M0`). **Swap rule:** Retained unless speaker/device confirmation in `M1`–`M2` shows stronger consenting speaker access for `kn-IN`. | Confirm speaker access in `M1`–`M2` and lock prior to `M3`/`M4` dictionary & voice build; validate utterances and browser STT/TTS in `M4` & `M6`. |
| **`kn-IN`** | Kannada | **P0 Explicit Swap Option** *(otherwise P1)* | Explicitly retained as the immediate P0 swap option if team consenting-speaker testing access is stronger for Kannada than Tamil (Playbook §3, §6 `M0`). Already has a documented code-mixed test baseline (`"Ivattu 30 pieces complete aagide, payment pending ide"`, Handoff §5.2, §11.2). | Confirm speaker access in `M1`–`M2` and lock prior to `M3`/`M4` if swapped in for `ta-IN`; otherwise promote to P1 only after verification. |
| **`en-IN`** | English (India) | **P0 Fallback & Developer/Judge Baseline** | Provides reliable fallback UI/text/speech baseline for judges and users when regional-language browser TTS/STT voices are unavailable, plus standard loanword handling (`pieces`, `payment`, `pending`, `correction`, `advance`, `Friday`). | Maintain parity with server reconciliation schema. |
| **`te-IN`** | Telugu | **DEFERRED (P1+)** | Listed in Activity 2 six-locale vision, but no Phase 0 speaker validation, domain glossary, or browser voice verification is established. Deferred to protect P0 voice quality, financial correctness, and Docker reliability (Handoff §7; Playbook §3). | Implement and test individually only after P0 gates pass and consenting `te-IN` speaker testing is secured. |
| **`mr-IN`** | Marathi | **DEFERRED (P1+)** | Listed in Activity 2 six-locale vision, but no Phase 0 speaker validation, domain glossary, or browser voice verification is established. Deferred to protect P0 scope (Handoff §7; Playbook §3). | Implement and test individually only after P0 gates pass and consenting `mr-IN` speaker testing is secured. |

### 2.2 Explicit Scope & Badge Prohibition Rule

- **Strictly prohibited:** Displaying any `"6 languages supported"` badge, marketing pill, or language-picker claim implying `te-IN`, `mr-IN`, or unverified `kn-IN`/`ta-IN` live speech works end-to-end when unbuilt or untested (Playbook §3, §6 Phase 3; Handoff §11.1).
- In the Welcome/Settings language picker:
  - Only show selectable options for languages that actually have implemented UI dictionaries and deterministic parser/fallback behavior (`hi-IN`, `en-IN`, and the single chosen P0 second locale — `ta-IN` or swapped `kn-IN`).
  - Any deferred languages mentioned in roadmap/About text must be explicitly labeled **`Planned / Not Yet Validated`**.
  - Unreviewed human translations in implemented dictionaries must be marked honestly in build notes and UI disclosures (Playbook §6 Phase 3).

---

## 3. Speaker & Device Access Tracking

Per Handoff §§4.3, 16 and Playbook §3, **zero user interviews, pilots, usability studies, or live microphone voice benchmarks have been executed to date**. Consenting speaker access and target hardware availability are **PENDING** team confirmation.

### 3.1 Access & Hardware Readiness Table

| Item | Scope / Target | Status | Required Confirmation / Evidence Before Advancing |
|---|---|---|---|
| **Consenting `hi-IN` (Hindi / Hinglish) Speaker** | Canonical order, progress+expense bundle, delivery reconciliation, payment, query, self-correction, sewing/household noise | **PENDING** (team confirmation required) | Confirm speaker availability & consent; record test logs in Phase 4/6 using synthetic data only (no real private worker financial data). |
| **Consenting `ta-IN` (Tamil) Speaker** | Provisional 2nd locale — Ambur footwear/stitching vocabulary, numbers, code-mixed utterances, balance query | **PENDING** (confirm in `M1`–`M2`; lock `ta-IN` vs `kn-IN` prior to `M3`/`M4`) | Confirm whether a consenting Tamil speaker is available to validate glossary + live mic flow; if unavailable and Kannada speaker is available, trigger explicit swap to `kn-IN`. |
| **Consenting `kn-IN` (Kannada) Speaker** | Swap option if stronger than `ta-IN` — `"Ivattu 30 pieces..."` and canonical work terms | **PENDING** (team confirmation required) | Confirm team speaker availability; update `DECISIONS.md` if swapped in for `ta-IN`. |
| **Consenting `en-IN` (Indian English) Speaker** | Judge/fallback verification across clean & noisy capture | **PENDING** (team confirmation required) | Confirm at least one team member / independent tester executes full cycle on actual mic hardware. |
| **Target Inexpensive / Everyday Android Device** | Chrome/Android WebView mic permission, `SpeechRecognition`, `speechSynthesis` locale voices, `MediaRecorder` codec, 360px/390px layout | **PENDING** (hardware model, Android version, and browser version not supplied) | Record exact device model, OS version, browser name/version, `window.isSecureContext`, and observed STT/TTS capability. |
| **Target Desktop / Laptop Judge Hardware** | `http://localhost:3000` Docker cold-start test, desktop Chrome/Edge/Firefox capability behavior, fallback verification | **PENDING** (team/independent tester hardware not confirmed) | Record OS, browser, mic presence, permission behavior, and clean-clone results by independent tester (Playbook §3, §6 Phase 6). |
| **Consenting `te-IN` / `mr-IN` Speakers** | P1 future expansion only | **DEFERRED** (`PENDING` only if promoted post-P0) | Not targeted for P0; do not claim support without dedicated validation. |

### 3.2 Mandatory Live-Test Evidence Log Schema (Phases 4 & 6)

When speaker/device testing runs, automated parser unit tests and Playwright headless browser mocks **MUST NOT** be counted as microphone evidence (Playbook §4 `kaamgawah-voice-transactions`, §6 Phase 4). Every real microphone test run must log:
- **Environment:** Device model, OS, browser + version, secure context (`localhost` vs HTTPS), provider (`browser` vs optional), locale code (`hi-IN` / `ta-IN` / `kn-IN` / `en-IN`).
- **Condition:** Quiet room vs realistic sewing-machine / household background audio; clean vs code-mixed vs self-correction vs missing-field prompt.
- **Outcome:** Consent recorded (`yes`), synthetic dataset only (`yes`), raw transcript observed, expected vs observed critical fields (`quantity`, `unit`, `rate_paise`, `amount_paise`, `date`, `intent`), number of attempts, latency, TTS voice observed (`available` vs `unavailable`), and pass/fail with denominator (e.g., `x/y` utterances — never extrapolated into the proposed 3-month pilot's 95% accuracy target).

---

## 4. Separate Coverage Matrix (Zero Fake Passes)

Per Playbook §3 and §6 Phase 0, **UI Dictionaries**, **Deterministic Parser & Glossary**, **Live Browser STT**, and **Browser TTS** are tracked independently because browser API availability or UI translation does **not** prove working regional-language speech recognition or speech synthesis on target devices (Handoff §9.2; Playbook §4).

Allowed status values in Phase 0:
- `PLANNED`: Scheduled for implementation in Phases 3–4 using deterministic/local project code; not yet built or human-reviewed.
- `REQUIRES_DEVICE_CHECK`: Dependent on client browser engine, OS voice packs, network service, and hardware microphone/audio testing on target Android/desktop devices; runtime status cannot be assumed ahead of testing.
- `DEFERRED`: Intentionally excluded from P0 launch scope to protect core reliability and deadline; only reconsidered after P0 acceptance gates pass.

| Locale | Language | UI Dictionaries | Deterministic Parser & Glossary | Live Browser STT (`SpeechRecognition`) | Browser TTS (`speechSynthesis`) |
|---|---|---|---|---|---|
| **`hi-IN`** | Hindi / Hinglish | `PLANNED` *(Phase 3; mark unreviewed until speaker check)* | `PLANNED` *(Phase 4; Hinglish + Devanagari/transliterated numbers & domain glossary)* | `REQUIRES_DEVICE_CHECK` *(browser/network dependent; test Android + desktop)* | `REQUIRES_DEVICE_CHECK` *(verify OS/browser `hi-IN` voice pack availability)* |
| **`ta-IN`** | Tamil *(provisional P0 2nd locale)* | `PLANNED` *(`M3`; subject to pre-`M3`/`M4` lock & native-speaker review)* | `PLANNED` *(`M4`; requires speaker-confirmed Ambur piecework terms)* | `REQUIRES_DEVICE_CHECK` *(verify browser `ta-IN` recognition support on target devices)* | `REQUIRES_DEVICE_CHECK` *(verify `ta-IN` voice presence in `speechSynthesis.getVoices()`)* |
| **`kn-IN`** | Kannada *(P0 swap option if stronger than `ta-IN`)* | `DEFERRED` *(upgrades to `PLANNED` immediately if swapped in prior to `M3`/`M4`)* | `DEFERRED` *(upgrades to `PLANNED` if swapped; mixed-language fixture documented)* | `REQUIRES_DEVICE_CHECK` *(evaluate during `M1`–`M2` speaker/device check if swap candidate)* | `REQUIRES_DEVICE_CHECK` *(evaluate `kn-IN` voice availability if swap candidate)* |
| **`en-IN`** | English (India) | `PLANNED` *(`M3`; canonical fallback & dev/judge baseline)* | `PLANNED` *(`M4`; Indian English units, rupees, dates & loanword patterns)* | `REQUIRES_DEVICE_CHECK` *(verify `en-IN` / `en` recognition on Chrome/Edge/Firefox)* | `REQUIRES_DEVICE_CHECK` *(verify `en-IN` / `en` fallback voice selection)* |
| **`te-IN`** | Telugu | `DEFERRED` *(P1+ only after P0 gates pass)* | `DEFERRED` *(P1+ only; no speaker-validated glossary yet)* | `DEFERRED` *(do not claim or expose as active)* | `DEFERRED` *(do not claim or expose as active)* |
| **`mr-IN`** | Marathi | `DEFERRED` *(P1+ only after P0 gates pass)* | `DEFERRED` *(P1+ only; no speaker-validated glossary yet)* | `DEFERRED` *(do not claim or expose as active)* | `DEFERRED` *(do not claim or expose as active)* |

**Runtime Truth Contract (`docs/voice-capabilities.md` in `M4` & `GET /api/capabilities`):**
- Backend `GET /api/capabilities` reports only what the server actually supports (`keyless_mode: true`, `speech_provider`, `upload_stt_configured: false`, `llm_parser_configured: false` when keys are absent, supported deterministic parser locales, and zero secret values).
- Client capability detection inspects browser `SpeechRecognition` / `speechSynthesis` / `MediaRecorder` / `isSecureContext` **at runtime** and displays honest availability per capability rather than hardcoding green checkmarks.

---

## 5. Minimal Keyless Browser Route & Truthful Fallback

### 5.1 Browser Capability & Environment Checks

Before offering live speech capture or playback, the frontend voice adapter (Phase 4) must run explicit runtime checks:

1. **Secure Context Check (`window.isSecureContext`):**
   - `http://localhost:3000` (and `127.0.0.1`) is treated as a secure context by standard browsers for local Docker evaluation.
   - Remote HTTP IP addresses or unencrypted non-HTTPS live URLs commonly block `getUserMedia` and `SpeechRecognition` (Handoff §9.2, §12.3). Any optional hosted live link **must** use HTTPS (Handoff §14.4).
   - If `!window.isSecureContext`, transition cleanly to `Unsupported` (explaining mic capture requires `localhost` or HTTPS) and keep the deterministic touch/text form active.
2. **Live STT Capability Check (`SpeechRecognition`):**
   - Check `window.SpeechRecognition || window.webkitSpeechRecognition`.
   - API presence proves only constructor existence — **not** that the selected locale (`hi-IN`, `ta-IN`, `kn-IN`, `en-IN`) works or that the browser's underlying cloud/device recognition service is reachable offline (Handoff §9.2; Playbook §3, §4).
   - Handle `not-allowed` / `service-not-allowed` (permission denied), `no-speech`, `audio-capture` (no mic), `network` (offline/service blocked), and `aborted` without crashing.
3. **Browser TTS Capability Check (`speechSynthesis`):**
   - Check `'speechSynthesis' in window` and inspect `speechSynthesis.getVoices()` (handling asynchronous `voiceschanged` events safely).
   - Select a matching voice for the active locale (`hi-IN`, `ta-IN`/`kn-IN`, `en-IN`).
   - **No silent wrong-language playback:** If no voice matches the selected locale (or `speechSynthesis` is missing/muted), show the clear localized text response and visibly indicate `"Speech playback unavailable for this language"` rather than silently reading Hindi/Tamil text through an unintelligible wrong-locale voice (Handoff §11.2; Playbook §4, Phase 4).
4. **Media Capture Capability Check (`MediaRecorder` + `getUserMedia`):**
   - Check `Boolean(navigator.mediaDevices?.getUserMedia)` and `typeof MediaRecorder !== 'undefined'`.
   - Request audio constraints `{ audio: { echoCancellation: true, noiseSuppression: true } }` where supported, while explicitly noting browser echo/noise suppression depends on device drivers and does **not** guarantee filtering of loud sewing machines or household chatter (Handoff §11.2; Playbook Phase 5).
   - Detect supported recording container/codec via `MediaRecorder.isTypeSupported(...)` (e.g., `audio/webm;codecs=opus`, `audio/webm`, `audio/mp4`, etc.) before enabling consent-gated local blob capture.
5. **Docker Boundary Rule:**
   - Microphone and audio playback happen strictly in the user's browser. **Never** add Docker `--device /dev/snd` or container audio privileges to `docker-compose.yml` (Playbook §6 Phase 4).

### 5.2 Voice State Machine & Runtime Hygiene

State machine (Handoff §8.3; Playbook §3, §4):

```text
Idle -> Permission/Listening -> Understanding -> Clarifying -> Confirming -> Saving -> Saved
  |            |                   |             |            |           |
  |            +--> Error / Cancelled / OfflineQueued          |           |
  +--> Unsupported / OfflineQueued  +--> Error / Cancelled / OfflineQueued
```
*(Full 11-state diagram and `Unsupported` / `OfflineQueued` transition matrix in `docs/design-system.md` §8.2.)*

Mandatory lifecycle and safety invariants:
- **Push-to-Talk Default:** Capture starts only on an explicit user tap/press on the Speak control. No passive background listening or covert continuous recording (Handoff §11.2; Playbook §3).
- **Pause Recognition During TTS:** Whenever `speechSynthesis` is actively reading back a confirmation or balance summary, `SpeechRecognition` must be stopped/paused first so the microphone never transcribes the app's own spoken output (Handoff §8.3, §11.2; Playbook §4, Phase 4).
- **Track & Listener Cleanup:** On user Cancel, timeout, error, or route navigation/component unmount, explicitly call `recognition.abort()`/`stop()`, stop every `MediaStreamTrack` (`stream.getTracks().forEach(t => t.stop())`), cancel active `speechSynthesis.cancel()`, and detach event handlers so the OS microphone indicator turns off immediately (Playbook §3, §4).
- **Session IDs Against Stale Callbacks:** Assign a monotonic/UUID `voiceSessionId` per capture attempt; ignore any late `onresult`, `onend`, `onerror`, or async parse/transcribe callback whose `voiceSessionId` does not match the active session (Playbook §4, Phase 4).
- **Shared-Device Privacy & Audio Controls:** Never auto-play private earnings or balances on page load. Spoken playback occurs only after explicit user action or within an active user-initiated session, with visible **Stop**, **Mute**, and **Replay** buttons always accessible (Handoff §8.2, §15.3; Playbook §4 `kaamgawah-accessible-ui`, Phase 4).
- **Honest Visual Feedback:** Show subtle waveform animation **only** while an active capture stream is genuinely open, paired with `prefers-reduced-motion` support. Never show a decorative or fake waveform as proof of transcription (Handoff §8.2; Playbook §3).

### 5.3 Permanent Keyless Deterministic Fallback & Labeled Sample Controls

The prototype must remain 100% operable end-to-end when keys are absent, the browser lacks `SpeechRecognition`, microphone permission is denied, or the user prefers quiet/private input (Handoff §§2, 9.2; Playbook §3, Phases 3–4):

1. **Deterministic Transcript Parser (`POST /api/voice/parse`):**
   - Runs locally in the FastAPI backend without API keys or external calls.
   - Must parse documented Hinglish/Hindi, chosen second-locale, and English utterance variations (numbers, units, rates, totals, expenses, deliveries, payments, queries, relative dates in `Asia/Kolkata`, self-corrections), not merely exact hardcoded demo sentences (Playbook §3, Phase 4).
   - Strictly non-mutating: returns the frozen draft structure (`intent`, `locale`, `resolved_order_id`, `expected_order_version`, `candidate_orders`, `operations`, `projected_summary`, `query_answer`, `missing_fields`, `uncertain_fields`, `clarification_prompt`, `warnings`, `requires_confirmation`, `source: "worker_reported"`) for visual/spoken review.
2. **Structured Touch / Text Form (Permanent Accessibility Route):**
   - Uses the exact same shared draft-review card (`Confirm` / `Correct` / `Cancel`) and atomic confirmation endpoint (`POST /api/events/confirm`) with unique `idempotency_key` and `order_version` checks (Playbook Phase 3).
   - Not a throwaway stub: permanently accessible via typing/tapping on every core workflow (`create_order`, `update_progress` + `record_expense`, `record_delivery`, `record_payment`, `query_balance`, `query_summary`, `correct_draft`, and receipt preview if route exists).
3. **Sample Utterance Quick-Controls (Optional Demo Aid):**
   - Any prefilled sample buttons used for judge convenience on unsupported browsers **must** carry the exact visible label: **`Sample input — not live speech`** (Playbook §3, Phase 3; Handoff §9.2).
   - Clicking a sample fills/submits text to the parser/review form transparently; it **must never** simulate microphone animation, emit fake `"Listening..."` states, or pretend live speech recognition succeeded (Handoff §0, §5.2).

---

## 6. Explicit Offline Audio Blob Limitation & Recovery Contract

### 6.1 Core Technical Limitation

**Browser live `SpeechRecognition` does NOT automatically transcribe queued prerecorded audio blobs** (Playbook §3, §4 `kaamgawah-voice-transactions`, §6 Phase 0 & Phase 5).
- Web Speech API `SpeechRecognition` captures directly from the live browser microphone stream and typically depends on browser-vendor network speech services. There is no standard browser API to feed an offline `Blob` / `MediaRecorder` file back into `SpeechRecognition` upon reconnect.
- Therefore, unless a real upload-capable backend STT provider is configured and verified (`POST /api/voice/transcribe`), **offline-recorded audio cannot be auto-transcribed by browser-only keyless mode**.

### 6.2 Truthful Pending-Queue & Recovery Contract (Phase 5)

If Phase 5 implements offline pending capture via IndexedDB + minimal PWA app-shell cache:

1. **Consent & Capture Guardrails:**
   - Do **not** persist raw audio silently by default (Handoff §11.3; Playbook §4, Phase 5). Prompt for explicit user consent before saving an offline audio recording locally.
   - Check `MediaRecorder` supported MIME type (`isTypeSupported`) and enforce sensible duration and storage size bounds with clear user errors.
   - Disclose browser storage limits honestly: IndexedDB storage can be evicted by the OS/browser and is not permanent backup (Handoff §11.3; Playbook Phase 5).
2. **Pending Queue Item Contract:**
   - Store structured metadata: `queue_item_id` (unique client ID), `locale`, `order_id` (if active), `capture_date` (UTC timestamp), `state` (`pending_input` / `needs_review` / `upload_failed`), `retry_count`, and optional consent-gated local audio blob (plus optional user-typed draft text).
   - **Financial truth invariant:** Queued items are strictly **`Pending input (never confirmed earnings)`**. They must never add to accepted work, received cash, net earned, or outstanding balance until recovered, parsed, freshly reviewed, and explicitly confirmed against current order version via `POST /api/events/confirm` (Playbook §3, Phase 5).
3. **Reconnect Recovery Paths:**
   - **Path A — Configured Upload-Capable STT Backend (`POST /api/voice/transcribe`):** Only if a real optional STT provider is configured and reachable, upload blob on explicit user retry/reconnect, display returned transcript for fresh review/edit, validate against current order state, and require explicit confirmation before saving.
   - **Path B — Keyless Browser-Only Mode (Default Phase 0/4/5):** Because `POST /api/voice/transcribe` returns an explicit unavailable/unconfigured state (`"Voice provider key not set"` / upload STT unavailable), provide:
     - **In-browser audio playback** of the queued recording alongside a **manual transcript text input** or **structured draft fields**, **OR**
     - **Live re-dictation** via active `SpeechRecognition` while connected,
     - **Explicit limitation notice** stating browser offline recordings require playback + manual entry or re-dictation without a server transcription key,
     - **Delete / Cancel / Retry** actions per queue item, plus an explicit audio retention rule (clear local audio blob once confirmed or deleted by the worker).
4. **Service Worker Caching Boundary:**
   - If a minimal service worker is included in Phase 5, cache **only** versioned static app-shell assets.
   - **Never** cache confirmed financial mutations or indiscriminately serve stale financial API totals as live truth, and **never** allow a service worker to silently replay financial write requests in the background without fresh user review and server idempotency (Playbook Phase 5).
5. **Honest Unavailable Fallback (If Offline Blob Capture Is Deferred or Unsupported):**
   - If `MediaRecorder` / IndexedDB blob capture is unsupported on a target browser or omitted within the hackathon time budget, show an **honest unavailable state** (e.g., `"Offline audio recording is unavailable in this browser/mode; enter an offline text note or retry when online"`) and document the gap clearly in `docs/BUILD_STATE.md` and `README.md` (Handoff §7 P0, §11.3; Playbook Phase 5).

---

## 7. Optional External Provider Policy

### 7.1 Provider Decisions in Phase 0

| Provider / Tool | Role / Status | Policy & Grounded Evidence |
|---|---|---|
| **Wispr Flow** | Hackathon builder dictation tool (`UNVERIFIED` as app backend) | Used by participants/team for dictating Round 1 submissions (Handoff §1.2, §9.2). Earlier research noted its Voice Interface API may be partner-restricted; **no public Wispr backend STT/TTS API is assumed**, no Wispr key is invented, and no Wispr backend call is required to build or start the prototype (Handoff §9.2; Playbook §3, Phase 4). |
| **Sarvam AI** | `UNVERIFIED` candidate only | Discussed in earlier research as a potential Indian-language speech provider; **not selected in Phase 0** because API credentials, current pricing, code-mixing behavior, retention terms, and official docs have not been supplied (Handoff §9.2, §16; Playbook §3, Phase 0). |
| **BHASHINI** | `UNVERIFIED` candidate only | Discussed in earlier research; **not selected in Phase 0** — actual API access, credentials, SLAs, and locale verification have not been established (Handoff §9.2, §16; Playbook §3). |
| **AI4Bharat Open Models** | `UNVERIFIED` candidate only | Discussed in earlier research; **not selected in Phase 0** and **must not** be added as mandatory Docker model-weight downloads or GPU dependencies that risk cold-start failure (Handoff §9.2; Playbook §3). |
| **Phase 0 Selected Optional Provider** | **NONE (`SPEECH_PROVIDER=browser`)** | **Zero optional external STT/TTS or LLM providers are selected in Phase 0.** Default cold start is 100% keyless without `.env` (Handoff §2, §9.1–9.2; Playbook §6 Phase 0 & Phase 4). |

### 7.2 Architecture & Cost/Outage Policy (If Optional Provider Enabled Later)

If the team supplies verified documentation and credentials in Phase 4+, at most **one** optional STT or LLM adapter may be wired behind clean provider boundaries (`transcribe(audio, locale)`, `speak(text, locale)`, `parse(text, context)` — Handoff §9.2; Playbook Phase 4):

- **Server-Side Keys Only:** Configure lazily via optional environment variables listed with empty placeholders in `.env.example` (e.g., `SPEECH_PROVIDER=browser`, `OPTIONAL_SPEECH_API_KEY=`, `OPTIONAL_LLM_API_KEY=`). Never embed keys in frontend bundles or require `.env` at startup.
- **Strict Untrusted-LLM Boundary:** Any optional LLM extraction output is untrusted JSON validated strictly against backend Pydantic schemas and active workspace orders. **Never** give an LLM SQL access, direct mutation power, or financial calculation authority (all paise arithmetic stays deterministic in FastAPI — Handoff §5.2, §10.2; Playbook §3, §4).
- **Failure & Quota Resilience:** Enforce request timeouts, cancellation propagation, HTTP 429/5xx error handling, and instant fallback to deterministic parser + touch/text review when a key is missing, expired, or rate-limited.
- **Pitch-Deck Cost & Outage Formula (Handoff §9.3; Playbook §6 Phase 7):**
  - Do **not** fabricate per-minute provider pricing.
  - Illustrative workload assumption (not observed usage): `100 workers × 4 utterances/day × 10 seconds × 26 working days ≈ 1,733 input audio minutes/month` before retries or TTS output. Multiply by a verified vendor rate only if an actual rate sheet is checked.
  - Primary cost/outage mitigation: keyless deterministic parsing + browser `SpeechRecognition` / `speechSynthesis` + accessible touch/text passbook.

---

## 8. Linguistic, Disambiguation & Error-Recovery Rules

### 8.1 Initial Domain Glossary (Hinglish Baseline & Second-Locale Targets)

All terms below map spoken worker vocabulary to canonical structured intents (`create_order`, `update_progress`, `record_delivery`, `record_payment`, `record_expense`, `query_balance`, `query_summary`, `clarify`, `correct_draft`, `confirm`, `cancel`) and deterministic fields.

| Canonical Concept | Hinglish / Hindi (`hi-IN`) Expressions | English (`en-IN`) & Common Loanwords | Tamil (`ta-IN`, Provisional P0) | Kannada (`kn-IN`, Swap Option) | Ledger / Parser Semantics |
|---|---|---|---|---|---|
| **Pair** *(unit)* | `jodi`, `jode`, `pair` | `pair`, `pairs` | `PENDING speaker confirmation` *(slot: jodi / pair colloquial Ambur usage)* | `PENDING speaker confirmation` *(swap slot: jatha / jodi / pair)* | Confirmed integer unit `pair`; never mix silently with `piece` or `dozen`. |
| **Piece / Batch Units** | `piece`, `pieces`, `nag`, `darjan`, `bundle` | `piece`, `pieces`, `dozen`, `bundle` | `PENDING speaker confirmation` *(slot: piece / urupadi / dozen / bundle)* | `pieces` documented (`"Ivattu 30 pieces..."`); rest `PENDING` | `dozen`/`bundle` conversions require explicit factor confirmation (Playbook §3). |
| **Stitching** *(work type)* | `silai`, `silne`, `sila`, `stitching` | `stitching`, `stitch` | `PENDING speaker confirmation` *(slot: thaiyal / stitching in Ambur footwear)* | `PENDING speaker confirmation` *(swap slot: holige / stitching)* | Maps to `work_type: "stitching"` on `create_order`. |
| **Thread / Expense** | `dhaga`, `dhage`, `kharch`, `kharcha`, `material` | `thread`, `expense`, `spent`, `cost` | `PENDING speaker confirmation` *(slot: nool / selavu / thread)* | `PENDING speaker confirmation` *(swap slot: daara / kharchu)* | Maps to `record_expense`; reduces `net_earned` and `net_cash`, **never** contractor payment due (Playbook §3). |
| **Pending / Remaining** | `baaki`, `baki`, `pending`, `kitna baaki`, `dena baaki` | `pending`, `remaining`, `balance`, `due`, `outstanding` | `PENDING speaker confirmation` *(slot: baaki / meedhi / pending)* | `pending` documented (`"...payment pending ide"`); rest `PENDING` | **Polysemy rule:** With unit (`baaki 65 jodi`) -> remaining progress delta; with money/question (`kitna paisa baaki hai?`) -> `query_balance`. |
| **Rework / Correction** | `correction`, `sudhaar`, `wapas`, `rework`, `theek karne` | `correction`, `rework`, `returned` | `PENDING speaker confirmation` *(slot: thirutham / correction / return)* | `PENDING speaker confirmation` *(swap slot: correction / vaapas)* | Maps to `rework_qty` in `record_delivery`; potential value (`₹270` in canonical oracle) stays conditional, **never** confirmed earnings. |
| **Accepted / Rejected / Unaccounted** | `accept`, `pass`, `liya`, `reject`, `kharab`, `hisaab nahi`, `kam` | `accepted`, `rejected`, `unaccounted`, `missing` | `PENDING speaker confirmation` | `PENDING speaker confirmation` | Must satisfy `accepted + rework + rejected + unaccounted == delivered` (unaccounted computed as remainder, never negative). |
| **Advance / Payment** | `advance`, `peshgi`, `mile`, `mila`, `payment`, `paise mile` | `advance`, `payment`, `received`, `paid`, `refund` | `PENDING speaker confirmation` *(slot: advance / munpanam / kaiyil vandhadhu)* | `PENDING speaker confirmation` *(swap slot: advance / haNa bandide)* | `advance` is a `Payment` (increases `received_paise` / creates separate `advance_or_credit` if overpaid), **never** an expense or hidden deduction (Handoff §10.3). |
| **Rate vs. Total Cues** | `prati jodi`, `ek jodi ke`, `per pair`, `hisab se`, `ke bhaav` vs. `kul`, `total` | `per pair`, `each`, `@`, `rate` vs. `total`, `worth` | `PENDING speaker confirmation` | `PENDING speaker confirmation` | Explicit unit-rate cue sets `rate_paise`; total amount cue requires clarification or exact division check, never silent assumption. |
| **Confirmation / Correction Cues** | `haan`, `sahi hai`, `theek hai`, `save karo` vs. `nahi`, `galat`, `badlo`, `cancel` | `yes`, `confirm`, `save` vs. `no`, `wrong`, `cancel`, `change` | `PENDING speaker confirmation` | `PENDING speaker confirmation` | Ambiguous words (`shayad`, `"maybe"`, silence, noise) **never** confirm. |

*Note on unverified Tamil/Kannada slots:* Do not hardcode machine-translated Tamil or Kannada strings as validated spoken variants without Phase 0/4 native-speaker review (Playbook §6 Phases 3–4).

### 8.2 Rate-vs-Total & Quantity-vs-Rupee Disambiguation

1. **Quantity vs. Rupee Separation:**
   - Attach numbers to `quantity` only when accompanied by piecework unit cues (`jodi`, `pair`, `pieces`, `dozen`, `bundle`) or delivery/progress verbs (`mili`, `complete`, `de di`, `accept`, `correction`).
   - Attach numbers to `rate_paise` / `amount_paise` only when accompanied by currency/money cues (`rupaye`, `rs`, `₹`, `paisa`, `mile`, `kharch`) or rate prepositions (`prati`, `per`, `each`, `ke hisab se`).
   - Convert rupee inputs to integer paise deterministically on the server (`₹18 = 1800 paise`).
2. **Rate vs. Total Disambiguation:**
   - `"100 jodi, 18 rupaye prati jodi"` -> `quantity: 100`, `rate_paise: 1800` -> server computes `order_expected_paise = 180000` (`₹1,800`).
   - If a worker says `"100 jodi, 1800 rupaye"` without `"prati"` or `"total"`, **do not guess** whether `₹1,800` is the batch total or an implausible per-pair rate — flag `uncertain_fields` and ask narrowly: `"Was ₹1,800 the total for 100 pairs (₹18 per pair), or something else?"`.
3. **Noise / Number Uncertainty:**
   - If audio noise causes missing or uncertain rate/amount (e.g., sewing machine masks `"18"` vs `"80"`), trigger `Clarifying`: ask `"I heard 100 pairs. Was the rate 18 or 80 rupees?"` **only** if both candidates were actually produced by the recognizer/alternatives; otherwise ask the worker cleanly for the rate alone without repeating already captured fields (Handoff §11.2).
4. **Delta vs. Cumulative Progress:**
   - `"Aaj 35 jodi complete ki"` / `"35 today"` / `"Baaki 65 jodi bhi complete ho gayi"` -> incremental delta (`+35`, `+65`), keeping cumulative total within `assigned_qty` (`100`).
   - `"35 so far"` / `"ab tak 35"` -> cumulative progress statement; if ambiguous against existing logged progress, clarify before creating a draft (Handoff §10.3; Playbook §3).
5. **Relative Dates & Unknown Dates:**
   - Resolve relative deadlines (`"Friday ko dena hai"`) in `Asia/Kolkata` via an injectable test clock and read back the exact resolved calendar date in confirmation (Playbook §3, §6 Phase 4).
   - Utterances such as `"Jab paise milenge"` explicitly record `payment_due: null` (unknown) — **never** invent a date or trigger an overdue warning (Handoff §10.3, §11.2).

### 8.3 Reply-Language Stability Under Code-Mixing

- **Sticky Selected Language:** Once the user chooses `hi-IN`, `ta-IN` (or `kn-IN`), or `en-IN`, all prompts, read-backs, error messages, and balance replies remain in that selected language unless the user explicitly switches language in Onboarding/Settings or explicitly asks to change language (Handoff §11.1; Playbook §3, Phase 4).
- **Loanword Immunity:** English loanwords embedded in regional speech (`pieces`, `complete`, `payment`, `pending`, `correction`, `advance`, `order`, `Friday`, `rate`) **must not** cause the app to switch its reply language to English.
- **Documented Code-Mixed Case (Handoff §5.2, §11.2):**
  - Input: `"Ivattu 30 pieces complete aagide, payment pending ide."`
  - Behavior: Extract `update_progress` (+30 completed pieces) for the active selected order; retain the active selected reply language (e.g., Kannada when Kannada is active); recognize `"payment pending ide"` as **not** recording a received rupee amount, and ask/confirm clearly before recording any payment.
- **No Unfounded Intent Fabrication:** Unrecognized grammar or unsupported operations lead to narrow clarification or touch/text fallback — never guess a mutation intent (Playbook §3).

### 8.4 Self-Correction Replacement & Clarification Rules

1. **Draft Replacement (Never Additive):**
   - If the worker corrects mid-sentence (`"100 nahi, 120 jodi"`) or during draft read-back (`"Nahi, 800"` after misheard `₹1,800`), the parser sets `intent: "correct_draft"` (or updates the active draft) by **replacing** the target draft field (`100 -> 120`, `1800 -> 800`) and recalculating preview totals. **Never** sum `100 + 120 = 220` (Handoff §5.2, §11.2; Playbook §6 Phase 4).
   - Post-confirmation mistakes use the explicit server correction route (`POST /api/events/{id}/correct`), superseding the prior event cleanly in the ledger while preserving audit history and worker deletion controls (Playbook §3).
2. **Narrow Clarification:**
   - Retain all already extracted valid fields in draft state (`Clarifying`). Ask **only** for the missing or ambiguous field:
     - Multiple active open orders (`"Aaj 20 complete ki"`): retain `+20`, ask which order/contractor alias via spoken + tappable choices (Handoff §11.2).
     - Invalid delivery breakdown (`delivered 100`, `accepted 90`, `rework 20` -> sum `110 > 100`): explain totals exceed delivered quantity, block save, retain draft for correction (Handoff §10.3, §11.2).
     - Missing optional fields (`payment_due`, contractor alias): ask once politely and allow skipping / `"unknown"` (Handoff §6.4, §11.1).
3. **Atomic Multi-Action Review & Explicit Confirmation Safety:**
   - Multi-event utterances like `"Aaj 35 jodi complete ki aur dhage ke liye 40 rupaye kharch hue"` produce one reviewed atomic bundle (`progress +35` and `expense ₹40`); both persist together on confirm or neither saves (Playbook §3, §6 Phase 2).
   - Critical fields (`quantity`, `unit`, `rate_paise`, `amount_paise`, exact dates) must be read back visually and vocally (when TTS available).
   - Silence, timeouts, background speech, `"maybe"`, or unrelated remarks **never** confirm or save. Spoken confirmation (`"Haan, sahi hai"`) applies **strictly** to the currently displayed draft and active `order_version` (Handoff §8.3; Playbook §4).
   - Queries (`query_balance`, `query_summary`) never mutate state and always speak strictly from server-derived summaries (no LLM math).

### 8.5 The 2-Failure Fallback Rule

- Maintain a consecutive failure counter per active voice capture/clarification cycle (`failureCount`).
- **Failure #1** (recognition error, `no-speech`, noisy unparseable text, or unresolved field mismatch): stay in `Clarifying`, preserve valid captured fields, and ask **one** short, narrow question (plus visual hint).
- **Failure #2** (second consecutive failure on the same step): automatically stop looping voice prompts and present:
  1. **Large tappable visual choices** (min ~48 CSS px targets — e.g., open order chips, unit chips, common corrections),
  2. **Pre-filled editable touch/text draft form** preserving any valid fields already captured, and
  3. **Explicit Cancel** (discards draft with zero database writes).
  - Never trap the user in endless `"Sorry, please repeat"` voice loops (Handoff §5.2, §11.2; Playbook §3, §4, §6 Phase 5).

---

## 9. Milestone Traceability & Exit Dependencies

| Milestone | Voice & Localization Deliverables | Verification Gate |
|---|---|---|
| **`M0: Scope & Contracts`** *(current)* | This `docs/voice-localization-plan.md`; freeze P0 locale scope (`hi-IN`, provisional `ta-IN` / `kn-IN` swap, `en-IN`), state machine, fallback rules, and keyless policy. | Confirm consenting speaker availability (`hi-IN` and `ta-IN` or `kn-IN`) and target Android/desktop test hardware in `M1`–`M2` (`PENDING` -> locked prior to `M3`/`M4`). |
| **`M3: Passbook UI`** | Localized UI dictionaries (`hi-IN`, chosen `ta-IN`/`kn-IN`, `en-IN`), Indian number/currency formatting, large labeled counts, permanent touch/text draft review, labeled `"Sample input — not live speech"` controls; no 6-language badge. | UI walkthrough across 360px/390px mobile & desktop; unreviewed translations honestly marked. |
| **`M4: Multilingual Voice`** | Live `SpeechRecognition` + `speechSynthesis` adapters, secure-context/track/TTS-pause hygiene, deterministic `POST /api/voice/parse`, Hinglish + 2nd-locale glossary, self-correction, narrow clarification, 2-failure fallback, `docs/voice-capabilities.md`. | Parser unit/integration tests + separate real human mic logs (or honest `NOT RUN` if hardware/speaker unavailable). |
| **`M5: Resilience & Controls`** | Failure hardening (denied mic, noise, timeouts, unavailable TTS), consent-gated IndexedDB pending audio queue + playback/manual-entry/re-dictation recovery (or honest unavailable state), audio deletion/retention UI, static-only PWA shell cache. | Queue refresh, reconnect/no-duplicate save, cancel, and deletion tests. |
| **`M6: QA & Cold-Start`** | Consenting speaker tests in quiet + sewing/household noise, code-mixing, local numerals, and corrections; final audit confirming README/deck match tested reality without fake 6-language or accuracy claims. | Real observed logs with denominators; independent clean-clone keyless Docker startup verification. |
