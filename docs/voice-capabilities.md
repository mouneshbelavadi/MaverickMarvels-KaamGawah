# KaamGawah — Bolti Passbook: Voice Capability, Language Matrix & Browser Restrictions

**Last Updated:** 2026-11-30 (IST)  
**Scope (`Phase 4`):** Genuine browser Web Speech STT + user-triggered speech synthesis behind modular adapters, deterministic keyless server parser, accessible 9-state lifecycle, and complete text/touch alternatives across the 6 implemented app locales (`en-IN`, `hi-IN`, `kn-IN`, `ta-IN`, `te-IN`, `ml-IN`; `mr-IN` remains deferred).

---

## 1. Per-Locale Capability Matrix (Reported Separately)

> **Important Invariant:** Browser API presence (`window.SpeechRecognition` or `window.speechSynthesis`) never proves language or voice availability, and browser speech recognition is **not claimed offline**. Each layer is verified and reported separately below.

| Locale | UI Translation Dictionary | Deterministic Server Parser (`POST /api/voice/parse`) | Browser STT (`SpeechRecognition`) | Browser TTS (`speechSynthesis`) | Keyless Upload STT (`POST /api/voice/transcribe`) |
|---|---|---|---|---|---|
| **`en-IN`** *(English)* | `IMPLEMENTED` (Baseline) | `PASS (Automated)` — orders, progress, delivery splits, payments/refunds, expenses, field corrections, queries, navigation | Runtime `isSecureContext` + API probe; `MOCKED PASS` (incl. `Stop Listening` interim flush, `language-not-supported`, `network`, external `aborted`); **Real mic NOT RUN** | Runtime exact/primary tag (`en*`) match via `getVoices()`; `MOCKED PASS` (`0` autoplay, auto-pauses mic); OS voice dependent | `503 PROVIDER_UNAVAILABLE` (`"Voice provider key not set"`) |
| **`hi-IN`** *(Hindi / Hinglish)* | `IMPLEMENTED` *(Native speaker check pending)* | `PASS (Automated)` — Devanagari & Romanized Hinglish numbers, units, English loanwords, work/payment/expense/delivery, corrections, pending queries, navigation | Runtime probe; `MOCKED PASS` (`100 nahi, 120 jodi`, `haan save karo`, `not-allowed`/`no-speech`); **Real mic NOT RUN** | Runtime `hi*` voice match; shows honest text fallback when missing; **Real device NOT RUN** | `503 PROVIDER_UNAVAILABLE` |
| **`kn-IN`** *(Kannada / Kanglish — Master Handoff regional language)* | `IMPLEMENTED` *(Native speaker check pending)* | `PASS (Automated)` — Kannada script & Kanglish numbers, `ಜೋಡಿ`/pairs, rupees, stitching (`ಹೊಲಿಗೆ`), bundle, `"alla"`/`rate`/name corrections, confirm/cancel, pending work+balance, navigation | Runtime probe; **Real mic on target Android/desktop browser NOT RUN** | Runtime `kn*` voice match; honest fallback when OS voice missing | `503 PROVIDER_UNAVAILABLE` |
| **`ta-IN`** *(Tamil / Tanglish)* | `IMPLEMENTED` *(Native speaker check pending)* | `PASS (Automated)` — Tamil digits/numbers, units, work/payment/delivery/corrections/queries, navigation | Runtime probe; **Real mic NOT RUN** | Runtime `ta*` voice match; honest fallback when OS voice missing | `503 PROVIDER_UNAVAILABLE` |
| **`te-IN`** *(Telugu)* & **`ml-IN`** *(Malayalam)* | `IMPLEMENTED` *(Native speaker check pending)* | `PARTIAL` — UI labels, digits/basic number words `0..1000`, localized badges, confirm/cancel chips, tab/language navigation (`work`/`payment`/`correction` verb sets limited vs `hi-IN`/`kn-IN`/`ta-IN`) | Runtime probe; **Real mic NOT RUN** | Runtime `te*` / `ml*` voice match; honest fallback when OS voice missing | `503 PROVIDER_UNAVAILABLE` |
| **`mr-IN`** *(Marathi — early planning)* | `NOT IMPLEMENTED` (`DEFERRED`) | `NOT IMPLEMENTED` (`DEFERRED`) | Not advertised | Not advertised | `—` |

---

## 2. Visible & Screen-Reader Lifecycle States

[`VoiceCapturePanel.tsx`](../frontend/src/components/VoiceCapturePanel.tsx) and [`voiceStateMachine.ts`](../frontend/src/voice/voiceStateMachine.ts) expose all 9 required workflow stages visibly (localized per locale) and via live-region screen-reader attributes (`role="status"`, `aria-live="polite"`, and `role="alert"` on errors/failures):

1. **Ready:** `status: "idle"` / `workflowStage: "idle"` (`Ready to speak or type` · `Ready`)
2. **Listening:** `status: "requesting_permission" | "listening"` (`Checking microphone access...` / `Listening now...`)
3. **Processing:** `status: "processing"` / `workflowStage: "captured"` (`Understanding what you said...`)
4. **Clarification:** `status: "clarifying"` / `workflowStage: "needs_clarification"` (single-question disambiguation keeping person/batch context visible)
5. **Read-back:** `status: "reviewing_draft"` / `workflowStage: "ready_for_read_back"` (person, batch, rate, unit, entry amount/quantity, resulting balance + explicit `Read Summary` bar)
6. **Confirmation:** `workflowStage: "awaiting_confirmation" | "confirmed"` / `status: "confirming"`
7. **Saving:** `status: "saving"` / `workflowStage: "saving"` (`Saving to passbook...`)
8. **Success:** `status: "saved"` / `workflowStage: "saved"` (`Saved to passbook`)
9. **Failure:** `status: "error_recovery"` / `workflowStage: "validation_failed" | "save_failed"` with localized `role="alert"` explanation (`not_allowed`, `no_speech`, `language_not_supported`, `audio_capture`, `network`, `aborted`, `insecure_context`, `unsupported`)

### Acoustic Echo & Self-Command Prevention
- Calling `speakLocalizedText` ([`speechAdapter.ts`](../frontend/src/voice/speechAdapter.ts)) invokes `onBeforeSpeak` (`pauseMicForSpeechOutput` in `VoiceCapturePanel`, cancelling active name recognition in `LoginScreen`) and `cancelActiveRecognitionSessions()`, resetting listening state via `PAUSE_MIC_FOR_SPEECH` so UI never remains stuck at `Listening now...`.
- While `isSpeechSynthesisActive()` is true (`speechSynthesisPlaying` or `window.speechSynthesis.speaking`), `recognition.onresult` drops any incoming recognition event so synthesized prompts/read-backs cannot trigger commands.
- Starting live recognition calls `stopAllSpeechSynthesis()` immediately before `recognition.start()`.
- `controller.stop()` (`Stop Listening`) keeps listeners active until `recognition.stop()` flushes final/interim results (`onend` or 650ms fallback timer) rather than silently discarding spoken words; `controller.cancel()` aborts immediately and detaches handlers so stale delayed callbacks never corrupt newer sessions.

---

## 3. Initial Microphone Activation & Browser Restrictions

1. **Explicit User Gesture Required for Initial Activation:** Modern browsers only allow `SpeechRecognition.start()` inside an explicit click/tap (`Tap to Speak` or `Speak Name`). KaamGawah never starts the microphone automatically on load.
2. **Secure Origin Requirement (`isSecureContext`):** Browsers block `SpeechRecognition` and `getUserMedia` over plain HTTP on remote/LAN IP addresses. Voice capture requires `https://` or `http://localhost` / `http://127.0.0.1`; insecure contexts honestly show `micUnavailableInsecure` and enable typing/touch entry immediately.
3. **One-Time Permission Prompt & Persistent Refusal (`not-allowed` / `service-not-allowed`):** On first tap, the browser prompts the user for microphone access. If denied or blocked at OS/site level, subsequent taps fail immediately until changed in browser site permissions; KaamGawah transitions cleanly to `error_recovery`, suggests touch/text entry after 2 failures, and saves nothing silently.
4. **Online Dependency of Browser STT (Not Claimed Offline):** Desktop and mobile Chromium (`SpeechRecognition` / `webkitSpeechRecognition`) generally stream captured audio to vendor speech servers rather than running fully offline. When offline or unreachable, `network` errors occur; KaamGawah never claims browser STT works offline and falls back to offline typing, touch entry ([`SharedDraftReview.tsx`](../frontend/src/components/SharedDraftReview.tsx)), and consented local audio queueing ([`pendingQueue.ts`](../frontend/src/voice/pendingQueue.ts)).
5. **Browser Engine & OS Language Pack Variance:**
   - Firefox Desktop and several embedded WebViews do not expose `SpeechRecognition` (`unsupported`).
   - Supporting `hi-IN`, `kn-IN`, or `ta-IN` accents/mixed speech depends on the browser vendor's installed speech service (`language-not-supported` surfaces an honest localized fallback message).
   - `window.speechSynthesis.getVoices()` frequently omits Indian-language TTS voices on fresh Linux/container/Windows installs; KaamGawah checks language tags (`hi*`, `kn*`, `ta*`, `te*`, `ml*`, `en*`) and discloses missing voices (`ttsVoiceMissingNote`) rather than speaking Hindi or Kannada text through an English voice.
6. **Device Focus Interruptions & Hardware Locks:** Incoming phone calls, Bluetooth handoffs, backgrounded tabs, locked mobile screens, or other apps holding the mic emit `audio-capture` or external `aborted` events. Listener teardown on cancel/unmount prevents zombie mic sessions.

---

## 4. Automated vs. Real Microphone Verification Evidence

| Evidence Category | Status | Scope & What It Proves |
|---|---|---|
| **Keyless Backend Parser & Integration Tests (`backend/tests/test_voice_parser.py`, `test_phase2_clarification_flow.py`, `test_phase3_integration.py`)** | `PASS` | Deterministic parsing across numbers/digits, rupees/paise, contractor names, pairs/pieces/dozens/bundles, EN/HI/Hinglish/KN/Kanglish/TA/Tanglish, field corrections (quantity/rate/name/unit/work), confirm/cancel/uncertain assent, pending work + payment queries, and navigation. |
| **Browser UI + State Machine Tests (`tests/phase4_voice_e2e.py`, `MOCKED_BROWSER_SPEECH_API`)** | `PASS (MOCKED)` | Headless Chromium with explicit mock `SpeechRecognition` & `SpeechSynthesis`: `0` autoplay, TTS pausing active mic + dropping echoed results, `Stop Listening` interim flush, `language-not-supported`/`network`/`aborted`/`not-allowed`/`no-speech` error recovery, 2-failure fallback, `"theek hai"` non-commit vs `"haan save karo"` save, `"Kannada dalli"` switch, `role="status"` / `role="alert"` badges, and `320px` reflow. |
| **Real Microphone Input on Target Browser/Device (Numbers, Rupees, Names, Pairs, Corrections)** | **`NOT RUN`** | Requires live Chrome/Edge on localhost/HTTPS with physical microphone & consenting Hindi/Hinglish and Kannada/Tamil speakers on target desktop/Android hardware per [`live-voice-and-speaker-protocol.md`](qa/live-voice-and-speaker-protocol.md). |
