# KaamGawah — Bolti Passbook: Requirements & Traceability Specification

**Project Name:** KaamGawah — Bolti Passbook  
**Tagline:** Every piece counts. Every rupee matters.  
**Hackathon & Track:** Scaler × Wispr Flow — India Runs on Voice | Round 1 Track `05 — Everyday Access`  
**Document Status:** `BASELINE SPECIFICATION` (Planning only; zero application code built, executed, or validated)  
**Working Submission Deadline:** `30 November 2026, 11:59 PM IST` (per supplied authenticated dashboard instructions; see §1.2)  
**Primary Sources:** `KaamGawah_Hackathon_Master_Handoff.md` (§§1–2, 7, 12, 16) and `KaamGawah_Antigravity_Development_Playbook.md` (§§1, 3, 6)

> **Scope Separation Notice:** This specification strictly separates **(a) binding organizer submission mandates** pasted from the team's Round 2 dashboard (`ORG-*`), **(b) recommended essential engineering & functional gates** derived from the finalized Round 1 baseline and architectural contract (`P0-*`), **(c) secondary enhancements** (`P1-*`), **(d) post-hackathon finale scope** (`P2-*`), and **(e) explicit non-goals and disallowed claims** (`EXCL-*`). Engineering recommendations never upgrade themselves into organizer mandates.

---

## 1. Authority, Governance Conflicts & Open Verification Gates

### 1.1 Source-of-Truth Precedence

1. **Explicit User Instructions:** Authorizes proceeding with **KaamGawah — Bolti Passbook** based on the finalized Round 1 Idea, Prompt, and Impact baseline without blocking on an unavailable separate Round 2 brief.
2. **Supplied Organizer Rules (`ORG-*`):** Verbatim Round 2 dashboard constraints in `KaamGawah_Hackathon_Master_Handoff.md` §2 (superseded only by verified newer official portal instructions).
3. **Master Handoff Baseline:** `KaamGawah_Hackathon_Master_Handoff.md` (terminology, canonical piecework workflow, research bounds, numeric oracle, F01–F18 test suite).
4. **Engineering Contracts & Playbook Refinements:** `KaamGawah_Antigravity_Development_Playbook.md` §§3–6 (domain invariants, single-container Docker contract, state machine, verification discipline).
5. **Adapted Skills & Reference Guidance:** Supporting engineering guidance (`kaamgawah-*` skills); advisory only and non-binding where superseded by items 1–4.

### 1.2 Deadline Conflict (Authenticated Dashboard vs. Public Portal)

| Source | Stated Date / Window | Authority & Handling |
|---|---|---|
| **Authenticated Round 2 Dashboard (Supplied Text)** | **30 November 2026, 11:59 PM IST** (`27–30 November` heading; `"You can submit only once, by 30 Nov, 11:59 pm"`) | **Active Planning Baseline.** Used for backward milestone scheduling (`M0`–`M8`). |
| **Public Organizer Webpage (`hackos.scaler.com/wispr/`)** | **29 November** (also cited in Round 1 Activities 2 & 3 dashboard text; Activity 2 noted 20 November unlock for Activity 3) | **Recorded Conflict.** Preserved explicitly; never silently overwritten. |
| **Required Action** | Live re-verification before final submission | Team lead / builder must check the live authenticated dashboard in **`M8: Final Readiness`** prior to single submission (`ORG-11`). |

### 1.3 Separate Round 2 Problem Statement Compatibility

| Item | Status | Governance Decision |
|---|---|---|
| **Compatibility with Separate Round 2 Brief** | **`UNVERIFIED`** | Earlier research and the public webpage indicated Round 2 might issue a common problem statement independent of Round 1. No separate Round 2 problem statement was present on the team's dashboard beyond the build rules in Master Handoff §2. Under explicit user authorization, **this gate does not block build progression**. Engineering uses a **modular architecture** (decoupled voice adapter, intent parser, deterministic ledger, UI) so transferable components can be re-evaluated if a separate statement appears. Compatibility remains **`UNVERIFIED`** until checked on the live portal during `M8: Final Readiness`. |

### 1.4 External Dependencies & Unresolved Operational Inputs

| Open Item | Needed By | Current Status |
|---|---|---|
| Team name, member names, and team lead identity (sole portal submitter) | `M7` / `M8` | `PENDING` (not supplied in source docs) |
| Public GitHub repo URL, YouTube channel upload access, optional hosting approval | `M7` / `M8` | `PENDING` (requires explicit team authorization before publishing/uploading) |
| Actual Round 1 submitted revisions, AI check feedback, and scores | Informational | `UNVERIFIED` (not supplied in source docs) |
| Consenting test speakers & physical Android/mic hardware (`hi-IN` + `ta-IN` or `kn-IN`) | `M4` / `M6` | `PENDING` (`ta-IN` provisional for Ambur, or `kn-IN` if team speaker testing is stronger) |
| Optional external STT/LLM provider selection, API keys, pricing, retention & tested coverage | `M4` (if used) | `PENDING` (no provider selected; Wispr Flow is builder dictation tool, not assumed backend API) |
| Independent clean-clone tester (friend/teammate outside primary build environment) | `M6` / `M8` | `PENDING` (self-test cannot substitute for independent verification) |
| Trademark / domain availability and field/pilot partner commitments | Post-Round 2 | `UNVERIFIED` (zero field interviews, pilot data, or confirmed partners exist) |

---

## 2. Delivery Milestones & Scope Contingency

### 2.1 Milestone Architecture (`M0`–`M8`)

| Milestone | Descriptive Label | Core Objective & Exit Gate |
|---|---|---|
| `M0` | **M0: Scope & Contracts** | Requirements traceability, design direction, frozen data/API/paise/date invariants, numeric oracle, and contingency plan (documentation only; no application code). |
| `M1` | **M1: Foundation & Docker** | Reproducible repo layout, pinned locks, root `Dockerfile` + `docker-compose.yml` (`3000:8000`, `0.0.0.0`, non-root, named SQLite volume), `.env.example`, `README.md`, branded KaamGawah shell on `/`, `/api/health`, `/api/capabilities`, SPA/API routing split. Verified keyless cold boot. |
| `M2` | **M2: Ledger & Reconciliation** | Versioned SQLite migrations, authoritative event ledger, integer-paise arithmetic, atomic bundle confirmation, idempotency keys, optimistic order versioning, superseding corrections, quantity conservation, IST relative dates, and executed unit invariants matching the canonical numeric oracle. |
| `M3` | **M3: Passbook UI** | Mobile-first & desktop-responsive passbook UI (`Speak`, `Work`, `Earnings`, `Settings`), measured color contrast, localized dictionaries (`en-IN`, `hi-IN`, chosen South Indian locale), live API wiring, permanent keyless touch/text draft review & confirmation flow, and viewport/accessibility checks. |
| `M4` | **M4: Multilingual Voice** | Capability-checked browser mic & TTS adapters, explicit voice state machine, non-mutating intent/entity parser, active-order clarification, spoken read-back, self-correction replacement, optional guarded provider adapter (if credentials supplied), and live human speech verification log. |
| `M5` | **M5: Resilience & Controls** | Recovery from denied mic, unsupported STT/TTS, noise, two-failure fallback, optional IndexedDB pending queue & static app-shell cache (honest blob/offline limits), worker privacy/deletion/synthetic-reset controls, and minimal receipt preview + consented share (`P1-02`). |
| `M6` | **M6: QA & Cold-Start** | Full `F01`–`F18` functional verification, consented live speech trials, WCAG 2.2 AA layout/keyboard/screen-reader audit, clean no-`.env` Docker cold-start test, secret/public-safety scan, and independent fresh-clone verification (`ORG-10`). |
| `M7` | **M7: Submission Assets** | Final `README.md` with honest limitations & original-code count (`ORG-06`), authorized public GitHub push (`ORG-02`), `<= 180s` working YouTube demo (`ORG-07`), selectable-text PDF pitch deck covering all 4 topics (`ORG-08`), and optional HTTPS live link only if safe (`ORG-09`). |
| `M8` | **M8: Final Readiness** | Live dashboard deadline/brief recheck, logged-out verification of GitHub/YouTube/PDF/optional URL on exact release commit, judge-path rehearsal, manifest & `docs/submission-checklist.md`, and single submission handoff to team lead (`ORG-11`). |

### 2.2 Contingency Cut Order (Preserving `P0` & Organizer Gates)

Work backwards from **30 November 2026, 11:59 PM IST**, reserving explicit blocks for `M6` cold-start/QA, `M7` video/PDF creation, and `M8` verification. If schedule compresses, cut in strict reverse priority:

1. **Already Deferred (`P2-*`):** Verified contractor acknowledgment, multi-user auth, collective insights, payment/payroll integrations.
2. **Optional Deliverable (`ORG-09`):** Omit self-hosted live link (explicitly zero penalty; never delay required deliverables).
3. **Optional `P1` Enhancements:** Cut `P1-06` (audio file import), `P1-01` (reduce from 6 locales to validated `hi-IN` + 1 South Indian locale + `en-IN`), `P1-03` (external STT/LLM provider adapter), `P1-05` (work-hour logging & hourly calculation), `F15` (multi-step rework transfer; retain single delivery + correction boundary), and `P1-02`/`F18` (consented receipt share, or retain minimal preview only).
4. **Offline Audio Blob Queue (`P0-10` edge):** If upload-capable STT is absent, omit background blob transcription, keep honest unsupported/re-dictation fallback, and document the gap.
5. **Non-Negotiable Core (Never Cut):** Exact integer-paise financial logic, genuine live voice + keyless touch/text fallback, keyless `docker compose up --build` on port `3000`, `~300+` original substantive LOC, independent clone test, `<= 180s` YouTube video, and selectable-text 4-topic PDF.

---

## 3. Binding Organizer Obligations (`ORG-*`)

> **Authority:** Direct Round 2 dashboard instructions preserved in `KaamGawah_Hackathon_Master_Handoff.md` §2 and §2.1. Failure on `ORG-02`–`ORG-08` or `ORG-11` blocks valid Round 2 evaluation.

| ID | Binding Obligation (Dashboard Rule) | Verification Criterion | Owning Milestone | Required Verification Evidence Type | Current Status |
|---|---|---|---|---|---|
| `ORG-01` | **Working prototype scope** | Deliver a working prototype demonstrating core functionality rather than a full production platform (full version deferred to finale). | `M1: Foundation & Docker` (shell) through `M6: QA & Cold-Start` (verified loop) | End-to-end functional execution trace (`F01`–`F14`, `F16`–`F17`; `F15` conditional / `F18` in `P1-02`) + screen/video proof of working core flow | `NOT STARTED` |
| `ORG-02` | **Public GitHub repository** | Repository URL is public and accessible while logged out; contains all build/source files and zero secrets, `.env`, DB artifacts, raw audio, or real worker data. | `M7: Submission Assets` (verified `M8: Final Readiness`) | Logged-out HTTP/browser verification of public repo URL + `git status`/history secret & PII scan report | `PENDING` |
| `ORG-03` | **Root `docker-compose.yml` & one-command startup** | `docker-compose.yml` exists at repository root and builds/starts the app via `docker compose up --build` with zero hidden setup or mandatory `env_file`. | `M1: Foundation & Docker` (re-verified `M6: QA & Cold-Start`) | `docker compose config` validation output + clean-clone `docker compose up --build` execution log | `NOT STARTED` |
| `ORG-04` | **Exposed app port `3000` showing real UI** | `docker-compose.yml` publishes host port `3000` (e.g., `3000:8000`), and opening `http://localhost:3000` loads the actual branded **KaamGawah — Bolti Passbook** app UI (never a default server page, placeholder, white screen, or stack trace). | `M1: Foundation & Docker` (full UI `M3: Passbook UI`; re-verified `M6: QA & Cold-Start`) | HTTP `200` probe on `http://localhost:3000` & `GET /api/health` + rendered DOM/screenshot evidence | `NOT STARTED` |
| `ORG-05` | **Keyless / no-`.env` startup + `.env.example`** | App starts and opens its main screen without `.env`, secret keys (OpenAI/Google/etc.), or AI account login. Missing optional keys trigger clear unavailable messaging (`"key not set"` or equivalent) while keyless workflows operate. If env vars exist, root `.env.example` provides placeholders only. | `M1: Foundation & Docker` (degradation `M4`/`M5`; cold start `M6: QA & Cold-Start`) | Clean-checkout Compose boot with no `.env` and unset optional keys + `.env.example` inspection + UI state capture showing graceful fallback | `NOT STARTED` |
| `ORG-06` | **Substantive original code (`~300+` lines)** | At least `~300+` lines of original substantive project code authored during the hackathon, explicitly excluding `.agents/skills/`, vendored files, dependencies, lockfiles, compiled builds, and boilerplate padding. | `M1`–`M5` (audited `M6: QA & Cold-Start`; documented `M7: Submission Assets`) | Reproducible LOC audit output scoping authored `frontend/src`, `backend/app`, and `backend/tests` files (with exclusions itemized) | `NOT STARTED` |
| `ORG-07` | **Demo video on YouTube (`<= 180s`, public/unlisted)** | Public or unlisted YouTube video, strict max duration **3 minutes (`<= 180` seconds)**, showing actual working product (voice workflow + real responses; sample fallback labeled if shown). | `M7: Submission Assets` (re-verified `M8: Final Readiness`) | Public/unlisted YouTube URL + verified runtime `<= 180s` + logged-out incognito playback check record | `NOT STARTED` |
| `ORG-08` | **Selectable-text PDF pitch deck covering all 4 topics** | Exported PDF opens cleanly and contains **extractable/selectable text** (not rasterized slide images) covering all 4 required topics: **(1) Problem & solution**, **(2) Who it is for & potential scale**, **(3) Dependencies & cost/outage fallback**, **(4) Launch plan**. | `M7: Submission Assets` (re-verified `M8: Final Readiness`) | PDF artifact + SHA-256 hash + automated text-extraction log (`pdftotext`/`pypdf`) confirming all 4 topics + page-by-page visual review | `NOT STARTED` |
| `ORG-09` | **Optional live link (bonus only; non-blocking)** | Self-hosted unauthenticated URL where anyone can try the app (HTTPS required for browser mic; synthetic-only or isolated sessions). Small bonus if working; zero penalty if omitted; must not delay `ORG-02`–`ORG-08`. | `M7: Submission Assets` (only after `ORG-02`–`ORG-08` safe; checked `M8: Final Readiness`) | Second-device logged-out HTTPS browser & mic verification record, OR explicit `OMITTED (OPTIONAL)` log | `PENDING` |
| `ORG-10` | **Independent clean-clone verification** | A teammate or friend other than the primary builder clones the repo from scratch (public URL once published) and verifies `docker compose up --build`, port `3000` UI, and core keyless workflow without undocumented setup. | `M6: QA & Cold-Start` (clean local checkout) & `M8: Final Readiness` (public repo at release commit) | Signed/recorded tester log capturing tester identity/OS/Docker version, commit SHA, commands run, and observed pass/fail outputs | `NOT RUN` |
| `ORG-11` | **Single submission by team lead before deadline** | Round 2 permits **one submission only** by `30 November 2026, 11:59 PM IST` (after rechecking live portal date conflict and `UNVERIFIED` separate-brief status). Only the team lead presses Submit after `M8` sign-off. | `M8: Final Readiness` | Completed `docs/submission-checklist.md` + release manifest (`READY`) + live portal recheck note + team-lead submission confirmation | `PENDING` |

---

## 4. Recommended Essential Engineering & Functional Gates (`P0-*`)

> **Status Note:** `P0-*` requirements represent the **recommended minimum viable product engineering baseline** needed to fulfill KaamGawah's Round 1 promise and protect financial/voice correctness. `P0-01`–`P0-03` directly support `ORG-03`–`ORG-05`; `P0-04`–`P0-11` govern core architecture, accuracy, voice, and QA.

| ID | Gate Title | Specification & Minimum Acceptance Condition | Traceability (`F*` / `ORG*`) | Owning Milestone(s) | Current Status |
|---|---|---|---|---|---|
| `P0-01` | **Single-Origin Container, Health & Capabilities API** | Node multi-stage frontend build served by Python/FastAPI at single origin (`0.0.0.0:8000` -> host `3000`), pinned dependencies/locks, non-root runtime, writable named SQLite volume (`/data`). `GET /api/health` checks SQLite DB readiness with zero external network calls. `GET /api/capabilities` exposes provider/locale/key availability without secret values. Deep SPA routes return `index.html`; unknown `/api/*` routes return structured JSON errors. | `ORG-03`, `ORG-04`, `ORG-05` | `M1: Foundation & Docker` (verified `M6`) | `NOT STARTED` |
| `P0-02` | **Accessible Mobile-First & Responsive Desktop Passbook UI** | Branded **KaamGawah — Bolti Passbook** shell (*"Every piece counts. Every rupee matters."*) with `<= 4` primary destinations (`Speak`, `Work`, `Earnings`, `Settings`). Responsive across `320px`/`360px`/`390px` mobile and desktop (not a framed phone screenshot). `~48px` tap targets, readable native-script fonts, measured WCAG 2.2 AA contrast on provisional warm-light/deep-teal tokens, 200% zoom reflow, keyboard focus visibility, reduced-motion support, and explicit UI states (`empty`, `loading`, `populated`, `invalid`, `confirming`, `saving`, `saved`, `error`, `unsupported`, `offline`, `muted`). Color never solely conveys status; no auto-playing balances on load. | `ORG-04` | `M1: Foundation & Docker`, `M3: Passbook UI` (audited `M6`) | `NOT STARTED` |
| `P0-03` | **Keyless Touch/Text Core Workflow** | Complete canonical piecework lifecycle (language selection, order creation, progress + expense entry, delivery classification, payment recording, draft correction/cancellation, balance summary) executes end-to-end via accessible touch controls and deterministic text input without `.env`, external keys, or microphone hardware. | `ORG-05`, `F01`–`F14`, `F17` | `M3: Passbook UI` | `NOT STARTED` |
| `P0-04` | **Authoritative Persistent SQLite Event Ledger** | Automatic versioned schema initialization/migrations on boot. Single authoritative server ledger persists workspace, optional contractor alias (no mandatory contractor login/contact), work orders, events (progress, delivery, payments/refunds, expenses, optional time), and superseding corrections across container restarts via named Docker volume. Drafts/pending recordings stay isolated from confirmed ledger tables. Explicit `POST /api/demo/reset` resets synthetic demo workspace only. | `F16` | `M2: Ledger & Reconciliation` (volume init `M1`) | `NOT STARTED` |
| `P0-05` | **Deterministic Paise Reconciliation Engine & Domain Invariants** | Server code exclusively owns all financial math using **integer paise** (no LLM math, no parallel UI calculator; UI and TTS read server summaries). Enforces: physical quantity conservation (`delivered = accepted + rework + rejected + unaccounted`, all `>= 0`); progress `<=` amended assigned quantity; delta vs cumulative disambiguation; preserved historical rates; distinct `order_expected`, `accepted_gross`, `received` (`payments - refunds`), `raw_balance`, `outstanding = max(raw, 0)`, `advance_or_credit = max(-raw, 0)`, conditional `rework_potential` / `unaccounted_potential` (never treated as confirmed income), `net_earned = accepted_gross - expenses`, `net_cash = received - expenses` (expenses never lower contractor due); overdue requires known date (`Asia/Kolkata` boundary via injectable clock) + positive outstanding. Neutral phrasing (`"according to your records"`, `"needs clarification"`). Single delivery + correction boundary in MVP unless rework transfer (`F15`) is explicitly implemented and tested. | `F01`, `F03`–`F10`, `F12`, `F15` (if implemented) | `M2: Ledger & Reconciliation` | `NOT STARTED` |
| `P0-06` | **Atomic Bundles, Idempotency, Corrections & Version Guards** | Parse/query routes never mutate state. Multi-event utterances (e.g., `+35 completed` + `₹40 expense`) confirm and commit in one atomic DB transaction (all or none). Unique client operation ID + DB constraint ensures identical retries return existing result (`F02`) and mismatched-payload retries return conflict. Distinct equal-value real payments prompt duplicate warning but are permitted when confirmed (`F13`). Confirmation validates workspace and order version transactionally (stale drafts require re-review). Corrections (`F11`) reference/supersede prior events while keeping audit history and counting effective values once; cancellations persist nothing (`F17`). | `F01`, `F02`, `F03`, `F11`, `F12`, `F13`, `F17` | `M2: Ledger & Reconciliation`, `M3: Passbook UI` | `NOT STARTED` |
| `P0-07` | **Real Microphone Capture & Explicit Voice State Machine** | Capability-checked browser speech recognition/capture and TTS adapters with secure-context and mic-permission handling. Explicit state machine: `Idle -> Permission/Listening -> Understanding -> Clarifying -> Confirming -> Saving -> Saved` (`Error`, `Cancelled`, `Unsupported`, `Offline queued` transitions). Releases audio tracks/listeners on cancel/navigation, ignores stale callbacks, pauses recognition during TTS, and offers Stop/Mute/Replay. No simulated live mic transcripts; sample inputs labeled **"Sample input — not live speech."** | `ORG-01` | `M4: Multilingual Voice` | `NOT STARTED` |
| `P0-08` | **Contextual Voice Memory, Clarification & Self-Correction** | Schema-validated intent extraction (`create_order`, `update_progress`, `record_delivery`, `record_payment`, `record_expense`, `query_balance`, `query_summary`, `clarify`, `correct_draft`, `confirm`, `cancel`) distinguishing quantities vs rupees, rates vs totals, and incremental vs cumulative counts. Uses active-order context without silent guessing: ambiguous active orders trigger selection prompt (`F14`); missing critical terms ask narrow questions while keeping optional payment dates unknown (`F09`); spoken self-correction (`"100 nahi, 120 jodi"`) replaces draft values (`F11`). Explicit spoken/visual read-back of critical values precedes confirmation; silence, timeouts, noise, or `"maybe"` never save. | `F09`, `F11`, `F14`, `F17` | `M4: Multilingual Voice` | `NOT STARTED` |
| `P0-09` | **Multilingual Prototype Coverage & Honest Localization Disclosure** | Validated **Hindi/Hinglish (`hi-IN`)** plus at least **one team-tested South Indian locale** (provisional **Tamil `ta-IN`** for Ambur, or **Kannada `kn-IN`** if team speaker testing is stronger) and **English (`en-IN`)** fallback. Preserves user's selected reply language under code-mixing (English loanwords do not flip language). Recognizes Indian number grouping/expressions and piecework glossary (`jodi`/pair, `silai`, `dhaga`, `baaki`). Reports UI dictionary, parser, STT, and TTS coverage separately without misleading 6-language badges. | `ORG-01` | `M3: Passbook UI` (dictionaries), `M4: Multilingual Voice` | `NOT STARTED` |
| `P0-10` | **Failure Recovery, Offline Handling & Honest Fallback States** | Recovers cleanly from denied mic, unsupported STT, unavailable TTS voice (displays localized text + unavailable audio note rather than wrong-language TTS), no speech, household/sewing noise, uncertain numbers, and provider timeout/429. After two failed voice turns, preserves known fields and offers large visual choices, text entry, or cancel. If offline queue (`IndexedDB` + versioned static shell SW) is built: persists audio only with explicit consent, marks items strictly pending (never confirmed money), and transcribes on reconnect only via a real upload-capable adapter—or honestly offers playback + manual transcript/re-dictation. SW never replays financial mutations silently. | `ORG-05` | `M5: Resilience & Controls` | `NOT STARTED` |
| `P0-11` | **Integrated Verification, Consented Human Speech Tests & Safety Hygiene** | Executed automated ledger invariants, Playwright/browser integration flows (`F01`–`F14`, `F16`–`F17`; `F15`/`F18` per scope), WCAG 2.2 AA layout/keyboard/reflow/screen-reader audit, clean no-`.env` Docker cold start, and separate consented live-mic trials (logging device, browser, locale, provider, quiet/noisy/code-mixed inputs, expected vs observed critical fields—never citing mocks or small trials as national benchmarks). Enforces zero real worker PII/audio in repo/demo/deck, clear README/limitations parity, and scoped server deletion (`DELETE /api/orders/{id}`, `DELETE /api/events/{id}`). | `ORG-02`, `ORG-06`, `ORG-10`, `F01`–`F18` | `M5: Resilience & Controls`, `M6: QA & Cold-Start` | `NOT STARTED` |

---

## 5. Secondary Engineering Scope (`P1-*`)

> **Priority Rule:** Implement or retain `P1-*` features only if all `P0-*` gates and `ORG-*` submission requirements remain safe and tested.

| ID | Secondary Feature | Acceptance Condition | Traceability | Owning Milestone | Current Status |
|---|---|---|---|---|---|
| `P1-01` | **Full Six-Language Validation** | Validate Hindi (`hi-IN`), Kannada (`kn-IN`), Tamil (`ta-IN`), Telugu (`te-IN`), Marathi (`mr-IN`), and English (`en-IN`) individually across UI, parser, STT, and TTS; accurately disclose any partial or unvalidated locale gaps. | Round 1 Prompt baseline | `M4` / `M5` | `NOT STARTED` |
| `P1-02` | **Receipt Preview & User-Consented Share (`F18`)** | Render minimal summary (version/date, agreed terms, piece classifications, separated finances, explicit `"worker-reported"` label—never a fake `"verified"` badge). Share/copy/download occurs only on explicit user action; native-share cancel/failure preserves receipt without claiming external delivery. | `F18` | `M5: Resilience & Controls` (verify `M6`) | `NOT STARTED` |
| `P1-03` | **Optional Server-Side External STT/LLM Adapter** | Integrate at most one real documented STT/LLM route behind the same provider interface using server-side optional keys, strict schema validation, timeouts, and automatic fallback to deterministic keyless parsing when absent or failing. Never assume a public Wispr backend API. | `ORG-05` | `M4: Multilingual Voice` (flags `M1`) | `NOT STARTED` |
| `P1-04` | **Scoped Data Deletion & Privacy Controls** | Allow worker-initiated deletion/reset of stored prototype records and local pending audio/caches, accompanied by plain-language local-privacy and Docker-volume/backup limits. | Master Handoff §7 & §11.3 | `M5: Resilience & Controls` | `NOT STARTED` |
| `P1-05` | **Optional Work-Hours Logging & Period Summaries** | Capture optional work minutes (`WorkTime`) and compute `hourly = net_earned / recorded_hours` strictly for comparable periods with nonzero duration; otherwise explicitly output `"working hours not recorded"`. (Note: canonical `₹40` expense tracking is `P0-05`.) | `F07`, Master Handoff §7 | `M2` / `M3` | `NOT STARTED` |
| `P1-06` | **User-Selected Audio File Import** | Allow importing a user-selected audio file solely with explicit consent and a real upload-capable transcriber (or honest manual entry fallback); zero WhatsApp scraping or automated media scanning. | Master Handoff §7 | `M5: Resilience & Controls` | `NOT STARTED` |

---

## 6. Finale & Future Scope (`P2-*`)

> **Deferral Rule:** Explicitly excluded from the Round 2 prototype build (`ORG-01`); reserved for post-Round-2 / finale validation only.

| ID | Future Capability | Preconditions Required Before Implementation | Target Stage | Current Status |
|---|---|---|---|---|
| `P2-01` | **Verified Contractor Acknowledgment ("Voice Handshake" Phase 2)** | Identity, mutual consent, and anti-coercion protocol design; never show simulated `"verified"` contractor badges in Round 2. | Finale / Post-Round 2 | `NOT STARTED (DEFERRED)` |
| `P2-02` | **Multi-User Authentication, Encrypted Sync & Hardened Cloud Hosting** | Formal authentication, per-user authorization isolation, encrypted storage/transit, and backup policies prior to accepting any real worker PII. | Finale / Post-Round 2 | `NOT STARTED (DEFERRED)` |
| `P2-03` | **NGO / SHG Onboarding, Collective Rate Insights & Grievance Export** | Partner validation, worker consent governance, and privacy review before aggregating rates or generating external collective workflows. | Finale / Post-Round 2 | `NOT STARTED (DEFERRED)` |
| `P2-04` | **Real Payment Rails, Payroll, Bank & Government Integrations** | Regulatory, consent, and compensation-model validation; unnecessary for a worker-owned personal passbook prototype. | Finale / Post-Round 2 | `NOT STARTED (DEFERRED)` |

---

## 7. Explicit Non-Goals & Claim Boundaries (`EXCL-*`)

| ID | Explicit Non-Goal / Prohibited Behavior | Rationale & Enforcement Rule |
|---|---|---|
| `EXCL-01` | **Employer Payroll / Factory ERP / Mandatory Contractor Participation** | KaamGawah is strictly worker-owned (`KaamGawah_Hackathon_Master_Handoff.md` §0). Workers must never require employer login, contractor sign-off, or external cooperation to track work or balances. |
| `EXCL-02` | **Legal Adjudication, Wage Enforcement & Accusatory Framing** | System reports recorded facts and calculated discrepancies (`"according to your records"`). It never adjudicates disputes, claims legal proof that work occurred, guarantees wage recovery, accuses contractors of theft, or sends unconsented contractor alerts. |
| `EXCL-03` | **Enterprise / Speculative Infrastructure Bloat** | Do not implement blockchain, KYC, biometrics, mandatory GPS, automated complaint submission, payment gateways, covert/always-on recording, complex admin KPI dashboards, multi-agent LLM loops, Redis, Kubernetes, mandatory GPUs, or bundled large local speech model weights. |
| `EXCL-04` | **LLM Financial Math, Direct SQL Access & Unreviewed Persistence** | LLMs never calculate money/quantities or execute SQL. Confirmed ledger state never mutates without explicit user confirmation of a reviewed draft. Frontend never maintains an independent calculator conflicting with server integer-paise arithmetic. |
| `EXCL-05` | **Unverified Claims, Mocked Speech & Public Secret/PII Exposure** | Never claim `"world's first"`, `"no competitors"`, `"95% achieved accuracy"`, confirmed user recovery, or validated field pilots. Never pass simulated transcripts or decorative waveforms as live mic recognition. Never treat queued audio as earned money. Never commit `.env`, API keys, DB files, raw audio, or real worker data. |
| `EXCL-06` | **Daily-Wage Construction/Domestic Payroll Mixing** | Round 2 prototype targets home-based piece-rate work (initial focus: footwear and garment piecework); daily-wage attendance/payroll models are out of scope. |
| `EXCL-07` | **Assumed Wispr Flow Backend STT API** | Wispr Flow is used by the team as a builder dictation tool; its Voice Interface API is not assumed publicly available. Do not invent keys, SDK calls, or startup dependence on Wispr backend endpoints. |

---

## 8. Functional Acceptance Test Matrix (`F01`–`F18`)

### 8.1 Canonical Synthetic Numeric Oracle Reference

All `F01`–`F18` verifications run against **synthetic data** using the fictional Ambur footwear worker persona (**Lakshmi**) at a fixed demo clock or live `Asia/Kolkata` date (no market-rate claim):

- **Order (`100 pairs @ ₹18.00/pair = 1800 paise/pair`):** Expected gross order potential = **`₹1,800`** (`180000` paise), conditional on completion and acceptance.
- **Progress + Expense Bundle:** `+35 pairs completed` + `₹40` thread expense -> **`35` complete**, **`65` remaining**, **`₹40`** expense recorded once; followed by `+65 pairs completed` -> **`100` complete**.
- **Delivery Classification (`100 delivered`):** **`80` accepted** (`₹1,440` confirmed gross earnings) + **`15` returned for correction** (`₹270` conditional potential, NOT earned/payable) + **`0` rejected** + **`5` unaccounted** (`₹90` conditional potential pending clarification, NOT confirmed payable).
- **Payment (`₹1,000` received):** Confirmed receipts = **`₹1,000`**; outstanding accepted balance = **`₹440`** (`₹1,440 - ₹1,000`).
- **Net Summaries:** **`net_earned = ₹1,400`** (`₹1,440 - ₹40`); **`net_cash = ₹960`** (`₹1,000 - ₹40`); neither alters the `₹440` payment obligation. Missing work hours -> **no hourly rate displayed** (`"working hours not recorded"`).

### 8.2 Full `F01`–`F18` Traceability Matrix

| Test ID | Scenario / Input | Expected Result / Assertion | Linked Req IDs | Implementing Milestone(s) | Verification Milestone & Evidence Type | Current Status |
|---|---|---|---|---|---|---|
| `F01` | Create order `100 × ₹18` (prior to confirm) | Non-mutating draft shows `₹1,800` potential; zero DB mutation before explicit confirmation. | `P0-05`, `P0-06` | `M2`, `M3` | `M6: QA & Cold-Start` (API unit test + browser E2E DB check) | `NOT RUN` |
| `F02` | Confirm twice with identical idempotency key | Exactly one confirmed event saved; second retry returns original event without duplicate money/quantity. | `P0-06` | `M2`, `M3` | `M6: QA & Cold-Start` (API idempotency unit test + retry UI check) | `NOT RUN` |
| `F03` | Progress `+35`; expense `₹40` (atomic bundle) | `35` complete, `65` remaining, `₹40` expense saved once; invalid part rolls back whole bundle. | `P0-05`, `P0-06` | `M2`, `M3` | `M6: QA & Cold-Start` (atomic rollback unit test + E2E bundle test) | `NOT RUN` |
| `F04` | Add remaining `65` completed | Cumulative total reaches `100` complete (not a duplicate order or `> 100`). | `P0-05` | `M2`, `M3` | `M6: QA & Cold-Start` (ledger unit test + UI E2E) | `NOT RUN` |
| `F05` | Deliver `100`, accept `80`, rework `15` | `5` calculated unaccounted; confirmed accepted gross = `₹1,440` (`144000` paise). | `P0-05` | `M2`, `M3` | `M6: QA & Cold-Start` (reconciliation unit test + UI check) | `NOT RUN` |
| `F06` | Payment `₹1,000` received | Received = `₹1,000`; accepted outstanding = `₹440`; conditional rework (`₹270`) and unaccounted (`₹90`) shown distinctly outside payable balance. | `P0-05` | `M2`, `M3` | `M6: QA & Cold-Start` (ledger oracle assertion + UI/TTS summary check) | `NOT RUN` |
| `F07` | Net summary query | `net_earned = ₹1,400`, `net_cash = ₹960`; omits hourly figure when working hours are unrecorded. | `P0-05`, `P1-05` | `M2`, `M3` | `M6: QA & Cold-Start` (summary invariant test + query E2E) | `NOT RUN` |
| `F08` | Payment exceeds accepted value | `outstanding = ₹0`; overpayment surfaced explicitly as separate `advance_or_credit` (never hidden by clamping). | `P0-05` | `M2`, `M3` | `M6: QA & Cold-Start` (overpayment/refund unit test + UI display check) | `NOT RUN` |
| `F09` | Missing payment deadline | Order saved with explicitly unknown `payment_due`; never flagged overdue. | `P0-05`, `P0-08` | `M2`, `M4` | `M6: QA & Cold-Start` (date-boundary unit test + parser test) | `NOT RUN` |
| `F10` | Overdue known due date + positive balance | Alert cites agreed IST date and recorded balance neutrally (`"according to your records"`), with zero accusation. | `P0-05` | `M2`, `M3` | `M6: QA & Cold-Start` (injected clock IST test + UI copy inspection) | `NOT RUN` |
| `F11` | Correction from `100` to `120` | Draft self-correction replaces `100` with `120` (`₹2,160` at `₹18`), or confirmed correction supersedes prior event cleanly with zero double count. | `P0-06`, `P0-08` | `M2`, `M3`, `M4` | `M6: QA & Cold-Start` (parser replacement + supersession ledger test) | `NOT RUN` |
| `F12` | Invalid quantities or rate | Negative/oversized inputs, unit mismatch, progress `> assigned`, or `accepted + rework + rejected > delivered` block persistence and prompt clarification. | `P0-05`, `P0-06` | `M2`, `M3` | `M6: QA & Cold-Start` (negative validation unit suite + UI error test) | `NOT RUN` |
| `F13` | Two equal genuine payments | Suspicious duplicate-looking payment triggers review warning, yet distinct confirmed events with separate operation IDs remain permitted. | `P0-06` | `M2`, `M3` | `M6: QA & Cold-Start` (repeated-payment unit + UI flow test) | `NOT RUN` |
| `F14` | Multiple active orders | Ambiguous update utterance prompts explicit order selection rather than silently mutating an arbitrary order. | `P0-08` | `M3`, `M4` | `M6: QA & Cold-Start` (context disambiguation parser + UI E2E) | `NOT RUN` |
| `F15` | Rework acceptance *(conditional scope)* | If rework lifecycle implemented: transfers physical items from rework without enlarging batch or double-counting; if single-delivery boundary retained for Round 2: mark **`NOT APPLICABLE`** with documented scope reason. | `P0-05` | `M2` *(optional)* | `M6: QA & Cold-Start` (transfer unit test OR documented `NOT APPLICABLE` scope note) | `NOT RUN` |
| `F16` | Restart app container | Confirmed events and recalculated balances survive `docker compose down` / `up` via Docker named SQLite volume. | `P0-04`, `ORG-03` | `M1`, `M2` | `M6: QA & Cold-Start` (container restart persistence check + independent clone check) | `NOT RUN` |
| `F17` | Cancel draft | Cancelling reviewed draft returns clean state and leaves zero confirmed ledger writes. | `P0-06`, `P0-08` | `M2`, `M3`, `M4` | `M6: QA & Cold-Start` (cancel flow unit + browser E2E test) | `NOT RUN` |
| `F18` | Share receipt *(secondary `P1-02`)* | Shows minimal worker-reported preview and requires explicit consent before copy/download/share; zero auto-send (`NOT APPLICABLE` with reason only if `P1-02` cut under contingency). | `P1-02` | `M5` | `M6: QA & Cold-Start` (browser preview/consent check + native share fallback test) | `NOT RUN` |

---

## 9. Research Evidence Grounding & Claim Boundaries

All copy in the application (`M3`), `README.md`, `<= 180s` demo (`ORG-07`), and selectable-text pitch deck (`ORG-08`) must obey the following verified source limits from `KaamGawah_Hackathon_Master_Handoff.md` §4 & §15:

| Claim / Figure | Grounded Fact & Source | Mandatory Boundary / Prohibited Overclaim |
|---|---|---|
| **74M home-based workers in India (44M women, 30M men)** | WIEGO national broad category (`wiego.org`) | **Not** the piece-rate serviceable addressable market (SAM) or user pipeline. |
| **98% piece-rate; 10% countersigned card; 80% no work agreement; 97% collect via agents** | Cividep India Ambur leather study (non-random field study described as `80` women in Round 1 baseline) | **Local Ambur finding only**; never generalize as national prevalence across India. |
| **> 10,000 women homeworkers in Ambur cluster** | Cividep local cluster estimate (`cividep.org/ambur-leather-workers/`) | **Local field estimate**, not an official census or committed pipeline (verify exact passage before deck export). |
| **100-worker 3-month pilot; 10,000 later target; 80% completion; `< 20s` entry; 95% accuracy; 50% time / 30% discrepancy reduction; 70% retention** | Proposed Round 1 Activity 3 evaluation targets | **Unvalidated hypotheses/targets only**; never present as achieved results or live user metrics. |
| **`100 × 4 × 10s × 26 ≈ 1,733` audio min/month** | Illustrative workload assumption before retries/TTS (Master Handoff §9.3) | **Formula assumption only**; pair only with verified current provider rates if pricing is quoted. |
| **Firsthand validation, partnerships, recovered wages** | Zero field interviews, usability tests, speech benchmarks, NGO contracts, or wage recoveries completed | **Disclose explicitly as absent** (`NOT CONDUCTED` / `UNVERIFIED`); never invent partners, awards, or recoveries. |
