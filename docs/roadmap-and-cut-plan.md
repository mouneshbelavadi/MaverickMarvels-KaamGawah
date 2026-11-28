# KaamGawah — Bolti Passbook: Backward Schedule, Scope-Cut Hierarchy & Logistics Plan

**Project Name:** KaamGawah — Bolti Passbook  
**Tagline:** *Every piece counts. Every rupee matters.*  
**Track:** Round 1 Track 05 — Everyday Access (`Scaler × Wispr Flow — India Runs on Voice`)  
**Planning Anchor:** `28 Nov 2026, ~13:00 IST` → **Hard Submission Cutoff:** `30 Nov 2026, 11:59 PM IST` (`~59 hours` wall-clock / `58h 59m`)  
**Document Status:** Planning baseline only (`NOT STARTED` / `NOT RUN` — no application code, Docker builds, live voice tests, or submission artifacts exist yet).

---

## 1. Authority, Conflict Flags & Planning Guardrails

### 1.1 Mandatory Organizer Rules vs. Engineering Recommendations

To prevent non-essential engineering preferences from displacing submission-critical rules, every deliverable in this plan is categorized strictly:

- **Mandatory Organizer Obligations** *(Master Handoff §2 — binding unless superseded on the live portal)*:
  1. Single Round 2 submission by **30 Nov, 11:59 PM IST** (only the team lead can submit once).
  2. Public GitHub repository accessible while logged out, containing **~300+ lines of substantive original hackathon code** (excluding generated, vendored, lockfile, skill, and boilerplate files).
  3. Root `docker-compose.yml` starting the app in one command (`docker compose up --build`), exposing an app port that opens the actual KaamGawah application (not a default server page).
  4. Keyless cold startup: runs and displays the main screen **without `.env`, API keys, or AI account logins**. Optional environment variables must appear in `.env.example` with placeholders only.
  5. Demo video on YouTube (public or unlisted, playable logged out), **3 minutes or less (`≤180s`)**, showing the working product.
  6. Pitch deck PDF with **selectable/extractable text** (judges read the text, not just pictures) covering four topics: (a) Problem & solution, (b) Who it is for & potential scale, (c) Dependencies (voice/AI/services) & cost/outage fallback, (d) Launch & growth plan.
  7. Optional live link only if self-hosted reliably (small bonus if working; **zero penalty** if omitted).
  8. Independent clean-clone verification by a friend/teammate before submission.
- **Engineering & Product Recommendations** *(Master Handoff §§6–15; Playbook §§3–6)*:
  - Stack (`React` + `TypeScript`, `FastAPI`, `SQLite`, single runtime container mapping `3000:8000` on `0.0.0.0`), UI tokens/palette, screen taxonomy (`≤4` main tabs), deterministic server ledger in integer paise, canonical Lakshmi footwear scenario (`₹1,800` / `₹1,440` / `₹1,000` / `₹440` / `₹40` / `₹1,400` / `₹960`), test matrix `F01–F18`, and phased execution order (`Phases 0–8`).

### 1.2 Critical Conflict Flags (Must Re-Verify Live)

| Item | Observed Conflict / Gap | Planning Rule Adopted | Required Verification |
|---|---|---|---|
| **Submission Deadline (`29 Nov` vs `30 Nov`)** | Supplied Round 2 authenticated dashboard instructions state **27–30 November** and **30 Nov, 11:59 PM IST** (Master Handoff §§1.3, 2). However, the public organizer website (`https://hackos.scaler.com/wispr/`) displayed **29 November** when checked for the Playbook on 28 Nov 2026 (Playbook §1), and Round 1 dashboard text for Activities 2–3 also stated 29 Nov (Master Handoff §1.2). | Anchor primary schedule to **30 Nov 2026, 23:59 IST** per the latest authenticated dashboard wording supplied by the team, while front-loading core build milestones onto Day 1–2 so a 29 Nov shift remains survivable via Tier 1/2 cuts. | **`PENDING`:** Team lead must re-verify the live authenticated dashboard on `28 Nov 2026` during Milestone 1 and again before submission in Milestone 9. |
| **Separate Round 2 Problem Statement** | Public organizer copy described a common Round 2 problem statement; no separate Round 2 statement was supplied beyond the build instructions in Master Handoff §2. | **`UNVERIFIED`:** Under explicit user authorization (Playbook §1), proceed with **KaamGawah — Bolti Passbook** using modular architecture rather than blocking development. | **`PENDING`:** Check live authenticated portal in Milestone 1 and Milestone 9; if an official conflicting statement appears, pivot/adapt before submission. |
| **Public Wispr Backend STT API** | Wispr Flow is the participants' dictation/builder tool; earlier research noted its Voice Interface API may be restricted to partners (Master Handoff §9.2; Playbook §3). | Do not assume or depend on a public Wispr backend API; build keyless browser speech + deterministic parser first. | **`UNVERIFIED`:** Use only if official docs and credentials are actually provided. |

---

## 2. Backward Schedule from 30 November 2026, 11:59 PM IST

### 2.1 Wall-Clock & Focused Effort Accounting

- **Total Wall-Clock Window:** `28 Nov 2026, 13:00 IST` → `30 Nov 2026, 23:59 IST` = **58h 59m (~59 hours)**.
- **Focused Build Effort Budget:** **~15–21 hours** across 9 milestones (Playbook §1).
  - *Arithmetic note:* Summing the individual lower bounds gives `14.5h`, whereas summing every individual upper bound gives `23.5h`. Staying inside the `15–21h` envelope assumes not every milestone hits its worst-case ceiling simultaneously; if Milestones 2–5 approach their upper bounds, trigger **Tier 1 scope cuts** immediately (Section 4) rather than stealing from QA, recording, or submission buffers.
- **Explicit Non-Build Reserves (`35.5h` explicit blocks + `0–9h` intra-milestone slack = `35.5–44.5h` total; `~38–44h` inside the `15–21h` build budget):** Two overnight rest blocks (`16.5h`), external speaker/teammate coordination (`2h`), video recording/retakes/YouTube upload/PDF verification (`2.5h`), Docker/browser debug, meal & pre-asset buffers (`5.5h` = `1.0h M1 + 0.5h M2 + 1.0h Meal + 0.5h M3 + 1.0h M4 + 0.5h M5 + 1.0h Pre-asset`), final portal submission buffer (`1h 59m`), and Day-1 early execution slack (`7.0h`). *(Check: `23.5h` max focused milestones + `35.5h` explicit non-build blocks = `59.0h`, rounded from `58h 59m` due to `1h 59m` final margin.)*

### 2.2 Backward Master Schedule Table (IST)

*Read bottom-to-top to verify how buffers protect `30 Nov 2026, 23:59 IST`; read top-to-bottom for chronological execution. Milestone IDs `M0`–`M8` align 1:1 with `docs/requirements.md`.*

| Wall-Clock Window (IST) | Milestone / Buffer Block | Handoff / Build Ref | Focused Effort | Reserved Buffer | Hard Gate / Purpose |
|---|---|---|---|---|---|
| `28 Nov 13:00 – 15:00` | **`M0`: Scope & Contracts** | `§13` Planning Gate | `1–2h` | Overflow uses Day-1 slack | Freeze requirements, data/API contracts, canonical oracle, design direction, and cut plan; check live dashboard date. |
| `28 Nov 15:00 – 22:00` | **Day-1 Buffer & Parallel Logistics Window** *(Early-Start Cushion)* | Pre-`M1` Logistics | `—` | `7.0h` slack / parallel setup | Verify authenticated portal (`29 Nov` vs `30 Nov`), initialize isolated local `.git` inside `kaamgawah/`, confirm Docker Desktop starts, recruit Hindi + Tamil/Kannada speakers & clone tester, or **pull `M1` forward into afternoon**. |
| `28 Nov 22:00 – 29 Nov 01:30` | **`M1`: Foundation & Docker** | `§9.1`, `§12.3` | `1.5–2.5h` | `1.0h` Docker/cold-build buffer | React+TS + FastAPI + SQLite single container (`3000:8000`, `0.0.0.0`), branded home shell, `/api/health`, `/api/capabilities`, keyless cold boot verified. |
| `29 Nov 01:30 – 10:00` | **Overnight Rest / Sleep Block 1** | `—` | `—` | `8.5h` rest | Prevent Day-2 fatigue defects before core ledger and UI integration. |
| `29 Nov 10:00 – 13:30` | **`M2`: Ledger & Reconciliation** | `§10`, `§12.1` | `2–3h` | `0.5h` invariant check buffer | Versioned SQLite migrations, integer paise, atomic `progress+expense` bundles, idempotency, corrections, exact canonical oracle (`1800/1440/1000/440/270/90/40/1400/960`), API tests. |
| `29 Nov 13:30 – 14:30` | **Midday Meal & Ledger Overflow Buffer** | `—` | `—` | `1.0h` buffer | Absorb any `M2` test failures before starting UI integration. |
| `29 Nov 14:30 – 18:00` | **`M3`: Passbook UI** | `§8` | `2–3h` | `0.5h` responsive/contrast buffer | ≤4 main tabs (`Speak`, `Work`, `Earnings`, `Settings`), reusable draft review card, permanent keyless touch/text workflow, `en-IN` + `hi-IN` + `ta-IN`/`kn-IN` dictionaries, contrast & `320px–desktop` checks. |
| `29 Nov 18:00 – 22:00` | **`M4`: Multilingual Voice** | `§9.2`, `§11` | `2–3h` | `1.0h` device/browser mic buffer | Capability-checked browser STT/TTS, explicit voice state machine, bilingual deterministic parser (`hi-IN` + chosen 2nd locale + `en-IN`), self-correction, narrow clarification, TTS pause/mute. |
| `29 Nov 22:00 – 30 Nov 01:00` | **`M5`: Resilience & Controls** | `§11.2`–`§11.3` | `1.5–2.5h` | `0.5h` regression buffer | Denied mic/no-speech/noise/2-failure fallback, idempotent lost-response retry, privacy/reset/delete controls, consented minimal receipt preview, offline queue (or Tier 2 honest unsupported state). |
| `30 Nov 01:00 – 09:00` | **Overnight Rest / Sleep Block 2** | `—` | `—` | `8.0h` rest | Ensure sharp QA, live speaker coordination, and crisp demo recording on final day. |
| `30 Nov 09:00 – 14:00` | **`M6`: QA & Cold-Start** | `§12` | `2–3h` | `2.0h` speaker & friend coordination | Feature freeze; `F01–F18` matrix; consenting speaker live mic logs (quiet + sewing/household noise); mobile/desktop/a11y audit; isolated cold Docker test; independent teammate clone verification. |
| `30 Nov 14:00 – 15:00` | **Pre-Asset Defect & Recording Prep Buffer** | `—` | `—` | `1.0h` buffer | Resolve release blockers from `M6`; reset synthetic demo state; verify quiet room & screen recorder. |
| `30 Nov 15:00 – 20:00` | **`M7`: Submission Assets** | `§14.1`–`§14.3` | `1.5–2.5h` | `2.5h` recording, retakes, YouTube upload & PDF text check | Finalize `README.md` & original-code count; secret/data scrub; authorized public GitHub push; record & upload `2:40–2:55` (`≤180s`) YouTube demo; export & extract-text-verify PDF deck (4 topics); optional HTTPS hosting *only if safe*. |
| `30 Nov 20:00 – 22:00` | **`M8`: Final Readiness** | `§2`, `§13` | `1–2h` | Included before final cutoff | Re-check live dashboard; audit all mandatory links logged out; verify clean clone matches exact final commit; generate `docs/submission-checklist.md` & manifest; hand off to Team Lead. |
| `30 Nov 22:00 – 23:59` | **Final Portal Submission & Emergency Margin** | `§2` | `—` | `1h 59m` submission buffer | **Internal Ready-to-Submit Lock at `22:00 IST`**. Team Lead verifies links/PDF/video and executes the **single** portal submission well before `23:59 IST`. |

### 2.3 Critical-Path & Contingency Flow

```mermaid
flowchart TD
    M0["M0: Scope & Contracts (1-2h, 28 Nov 13:00-15:00)"] --> D1["Day-1 Buffer & Live Dashboard Check (7h slack, 28 Nov 15:00-22:00)"]
    D1 -->|"Dashboard confirms 30 Nov"| M1["M1: Foundation & Docker (1.5-2.5h + 1h buffer)"]
    D1 -->|"ALERT: Portal enforces 29 Nov"| CUT["Trigger Tier 1 + Tier 2 Cuts Immediately & Pull M1-M2 to Day 1"]
    M1 --> M2["M2: Ledger & Reconciliation (2-3h + 0.5h buffer)"]
    M2 --> M3["M3: Passbook UI (2-3h + 0.5h buffer)"]
    M3 --> M4["M4: Multilingual Voice (2-3h + 1h mic buffer)"]
    M4 --> M5["M5: Resilience & Controls (1.5-2.5h + 0.5h buffer)"]
    M5 --> M6["M6: QA & Cold-Start (2-3h + 2h coord)"]
    M6 --> M7["M7: Submission Assets (1.5-2.5h + 2.5h prod)"]
    M7 --> M8["M8: Final Readiness (1-2h, 30 Nov 20:00-22:00)"]
    M8 --> SUB["Submission Buffer & Single Portal Submit (22:00-23:59 IST, 30 Nov)"]
```

**Front-Loading Recommendation:** If `M0` completes by `15:00 IST` on `28 Nov`, start `M1` immediately in the afternoon rather than waiting until `22:00 IST`. Completing `M0–M1` (and starting `M2`) on `28 Nov` converts Day 1 slack into a **~6–7 hour safety cushion** protecting `M4–M7` and insulating against the `29 Nov` public-site date discrepancy.

---

## 3. Milestone Breakdown, Effort Budgets & Exit Gates

*(Milestone IDs `M0`–`M8` match `docs/requirements.md` and use functional engineering deliverables throughout.)*

### `M0`: Scope & Contracts
- **Focused Effort + Buffer:** `1–2h` focused (if `0.5h` final review overflows `15:00 IST`, it draws cleanly from the `7.0h` Day-1 slack block).
- **Mandatory Rules Addressed:** Separate binding Round 2 rules (`§2`) from recommendations; document `29 Nov` vs `30 Nov` conflict and `UNVERIFIED` separate-statement status without blocking build.
- **Recommended Scope:** Freeze `React+TS`, `FastAPI`, `SQLite` single-container contract (`3000:8000`), authoritative ledger rules, integer paise arithmetic, reviewed draft bundles, idempotency, single-delivery-plus-correction boundary, canonical oracle (`₹1,800` / `₹1,440` / `₹1,000` / `₹440` / `₹270` / `₹90` / `₹40` / `₹1,400` / `₹960`), design direction, language choice (`hi-IN` + provisional `ta-IN` or `kn-IN` + `en-IN`), backward schedule, and scope-cut plan.
- **Exit Gate:** Complete planning document set (`docs/requirements.md`, `docs/architecture.md`, `docs/DECISIONS.md`, `docs/design-system.md`, `docs/voice-localization-plan.md`, `docs/roadmap-and-cut-plan.md`, `docs/BUILD_STATE.md`) with zero application code and zero fabricated test claims.
- **Status:** `READY FOR SIGN-OFF` (cross-audited against all `M0` deliverables).

### `M1`: Foundation & Docker
- **Focused Effort + Buffer:** `1.5–2.5h` focused + `1.0h` Docker daemon / Windows WSL / cold-build / local-`git` setup buffer.
- **Mandatory Rules Addressed:** Root `docker-compose.yml`, single-command `docker compose up --build`, port `3000` opening actual KaamGawah shell (not marketing or default server page), keyless startup with zero `.env` or secret values, `.env.example` with placeholders.
- **Recommended Scope:** Pin React/TypeScript & Python/FastAPI dependencies, multi-stage `Dockerfile` (Node build → Python runtime serving static UI + API on `0.0.0.0:8000`), non-root user, writable named SQLite volume, versioned schema init, `GET /api/health` (DB readiness only) & `GET /api/capabilities` (no secrets), SPA deep routes without masking `/api/*` JSON errors, real `README.md` startup commands.
- **Exit Gate:** Isolated clean cold start opens branded shell at `http://localhost:3000`, `/api/health` returns `200`, restart preserves volume, zero credentials needed. (If Docker is unavailable at run time, mark `NOT RUN` with exact verification steps—never fake pass.)
- **Status:** `NOT STARTED`.

### `M2`: Ledger & Reconciliation
- **Focused Effort + Buffer:** `2–3h` focused + `0.5h` invariant & fixture verification buffer.
- **Mandatory Rules Addressed:** Real hackathon-authored original business logic (contributes substantially to `~300+` original code lines); persistent records surviving restart.
- **Recommended Scope:** Single authoritative event ledger (`work_orders` + unified `work_events` covering `order_created`, `progress_added`, `delivery_classified`, `payment_received`, `payment_refunded`, `expense_recorded`, optional `work_time_recorded` if retained under Tier 2, plus `idempotency_records`); integer paise & exact decimal parsing; bounded values; UTC timestamps + `Asia/Kolkata` relative date resolution with injectable test clock; endpoints (`orders`, `voice/parse`, `events/confirm`, `events/{id}/correct`, `summary`, `receipt`, `demo/reset`, plus scoped `DELETE /api/orders/{id}` and `DELETE /api/events/{id}`); atomic `progress+expense` bundle commit; workspace/order version check; operation ID + payload idempotency; superseding corrections; historical rate preservation; explicit `credit/advance` & `refund` handling; explicit synthetic seed/reset.
- **Exit Gate:** Automated backend test suite runs and proves exact canonical amounts (`1800 / 1440 / 1000 / 440 / 270 / 90 / 40 / 1400 / 960`) plus rollbacks, duplicate/conflicting retries, stale version rejections, unknown-date overdue rules, and restart persistence.
- **Status:** `NOT STARTED` (`NOT RUN`).

### `M3`: Passbook UI
- **Focused Effort + Buffer:** `2–3h` focused + `0.5h` contrast, `320px` reflow & desktop layout inspection buffer.
- **Mandatory Rules Addressed:** Actual usable main screen at exposed port; keyless functional UI (no AI account login required).
- **Recommended Scope:** Welcome/language screen, `Speak` home, unified draft review card (`Confirm / Correct / Cancel`), `Work` passbook, order detail/reconciliation, `Earnings`, `Settings/help` (`≤4` main nav destinations); semantic tokens & measured contrast (provisional warm off-white / deep teal / ink); `~48px` tap targets; native-script font fallbacks; large labeled counts (`accepted / correction / rejected / unaccounted`) distinct from `earned / received / outstanding / conditional potential`; permanent keyless touch/text routes connected to real server APIs; Indian rupee grouping; dictionaries for `en-IN`, `hi-IN`, and selected `ta-IN` or `kn-IN` (unreviewed translations disclosed; no fake 6-language badge); no fake mic or auto-playing balance audio.
- **Exit Gate:** Full canonical journey completed via touch/text against live FastAPI + SQLite APIs, verified across refresh and `320px`/`360px`/`390px`/tablet/desktop/`200%` text resize screenshots; manual screen-reader checks recorded honestly as executed or pending.
- **Status:** `NOT STARTED`.

### `M4`: Multilingual Voice
- **Focused Effort + Buffer:** `2–3h` focused + `1.0h` browser mic, locale voice & noise testing buffer.
- **Mandatory Rules Addressed:** Voice-first product working in real demo; keyless graceful degradation when optional keys/browser speech are absent.
- **Recommended Scope:** Capability-checked browser `SpeechRecognition` and `SpeechSynthesis` adapters (plus at most one optional server STT/LLM route behind strict timeout/schema/fallback *only* if real docs & credentials exist—otherwise Tier 1 cut); explicit voice state machine (`Idle → Permission/Listening → Understanding → Clarifying → Confirming → Saving → Saved` + `Error`, `Cancelled`, `Unsupported`, `OfflineQueued`); clean track/listener teardown, pause mic during TTS, discard stale callbacks; deterministic localized parser for `hi-IN` + chosen 2nd locale + `en-IN` handling digits, spoken numbers, work loanwords, rate vs total, delta vs cumulative, self-correction (`"100 nahi, 120"`), narrow missing-field clarification, and spoken read-back; `docs/voice-capabilities.md`.
- **Exit Gate:** Parser/state tests pass AND real live microphone test logs recorded on a supported browser for Hindi/Hinglish + selected second language (or explicitly marked `NOT RUN` until speaker test in `M6`—never faked with mocks).
- **Status:** `NOT STARTED`.

### `M5`: Resilience & Controls
- **Focused Effort + Buffer:** `1.5–2.5h` focused + `0.5h` edge-case & queue-race regression buffer.
- **Mandatory Rules Addressed:** Graceful missing-key, denied-microphone, unsupported-browser, and error states (Master Handoff §2.1); privacy/consent controls.
- **Recommended Scope:** Recover cleanly from denied mic, unsupported recognition, no speech, sewing/household noise, mid-capture order/language changes, timeout/429, and missing TTS voice; offer large visual choices/touch/text/cancel after 2 failed voice attempts while retaining known fields; idempotent retry when save response drops; mute, privacy/help, pending-data delete, scoped record delete, and explicit synthetic reset; worker-reported receipt preview with explicit consent before copy/download/native share; minimal PWA shell + IndexedDB pending queue *if feasible*, or Tier 2 cut to honest unsupported offline capture state + manual/text recovery.
- **Exit Gate:** Simulated and real failure paths retain draft control without corrupting ledger; receipt preview shows accurate server totals without auto-sending; omitted offline capture documented honestly if cut under Tier 2.
- **Status:** `NOT STARTED`.

### `M6`: QA & Cold-Start
- **Focused Effort + Buffer:** `2–3h` focused + `2.0h` external coordination buffer (consenting speakers + independent clean-clone tester).
- **Mandatory Rules Addressed:** Organizer's tip ("ask a friend to download your code from GitHub and start it"); real working prototype verification; no leaked keys, raw audio, or fake claims.
- **Recommended Scope:** Freeze feature expansion; execute traceable `F01–F18` matrix (`NOT APPLICABLE` with reason for cut optional items like `F15`); run backend tests, frontend type/build checks, and E2E flows; run consenting human speaker mic tests (`hi-IN` + chosen `ta-IN`/`kn-IN`) in quiet + realistic household/sewing noise with exact denominator/latency logs; audit keyboard, focus return, `200%` zoom, contrast, and screen-reader behavior; run isolated disposable clean no-secret Docker boot; coordinate independent tester on a separate clean machine (`git clone` → `docker compose up --build -d` → `curl -f http://localhost:3000/api/health` → browser canonical test); verify public safety & licenses.
- **Exit Gate:** Release-candidate commit passes ledger, keyless cold start, and independent clone verification (local checkout before `M7` public push, repeated on public GitHub URL if needed); release blockers (`wrong money`, `duplicate save`, `broken startup`, `deceptive voice`) all resolved.
- **Status:** `NOT STARTED`.

### `M7`: Submission Assets
- **Focused Effort + Buffer:** `1.5–2.5h` focused + `2.5h` screen recording, retakes, YouTube upload & PDF extraction verification buffer.
- **Mandatory Rules Addressed:** Public GitHub repo with `~300+` original code lines; public/unlisted YouTube demo `≤180s`; selectable-text PDF pitch deck covering all 4 mandatory topics; optional live URL only if safe & authorized.
- **Recommended Scope:**
  - *GitHub & README:* Verify commands against repo, document tested locales/browsers/limitations, privacy/synthetic reset, dependency licenses, and honest original-code line count; scrub history/tracked files for secrets, `.env`, local `.db`, or raw audio; obtain team authorization before making GitHub public.
  - *Demo Video (target `2:40–2:55`, hard cap `≤180s`):* Record actual working app (order `100 × ₹18` → confirm → `35 + ₹40` & `65` → `80/15/5` delivery → `₹1,000` payment → spoken `₹440` outstanding + correction/fallback + receipt preview); label any sample fallback clearly; upload only with team authorization; verify logged-out playback.
  - *PDF Pitch Deck (suggested 7 slides):* Export with selectable/extractable text and embedded native fonts; cover Problem & Solution, Users & bounded scale (WIEGO 74M broad category vs Cividep Ambur 80-worker study / `>10k` cluster estimate vs `100`-worker pilot target), Implemented Dependencies & cost/outage fallback (formula using `~1,733` audio min/month illustrative workload if provider rate unverified), and Launch & Growth plan; run PDF text-extraction check + visual page inspection.
- **Exit Gate:** Complete reviewable repo, verified `≤180s` logged-out YouTube URL, and verified selectable-text PDF covering all 4 topics. Optional live hosting strictly skipped if it threatens buffer.
- **Status:** `NOT STARTED`.

### `M8`: Final Readiness
- **Focused Effort + Buffer:** `1–2h` rehearsal/audit + `1h 59m` portal submission buffer (`22:00–23:59 IST`).
- **Mandatory Rules Addressed:** Single Round 2 portal submission by team lead on or before `30 Nov, 11:59 PM IST`; re-confirm live dashboard rules/statement.
- **Recommended Scope:** Re-check authenticated dashboard (`29 Nov` vs `30 Nov`, separate Round 2 brief); audit every §2 compliance item on the exact final commit; verify public GitHub URL, YouTube URL (`≤180s`), and PDF text logged out; confirm independent clone verification covers the final revision (no unverified late edits after recording/testing); run final judge-path rehearsal (`1 command → real screen → supported browser mic → confirmed canonical loop → keyless fallback`); produce `docs/submission-checklist.md` and release manifest. **Do not press portal Submit automatically**—hand off cleanly to team lead.
- **Exit Gate:** `READY` verdict only if all mandatory checks pass with observed evidence; otherwise `NOT READY` with exact remaining manual/blocking steps. Team lead executes single portal submission before `23:59 IST`.
- **Status:** `NOT STARTED`.

---

## 4. Scope-Cut Hierarchy (Protecting P0 & Mandatory Deliverables)

### 4.1 Explicit Cut Order Under Time Compression

If build, Docker, or voice debugging slips past budgeted buffers, execute cuts **strictly in the numbered order below**. Never cut down into Protected P0 or Mandatory Organizer Obligations.

| Cut Order | Tier | Scope Item | Source Priority | Replacement / Honest Disclosure Behavior | Est. Time Saved | Impact on P0 / Organizer Compliance |
|---:|---|---|---|---|---|---|
| **1** | **Tier 1** *(Cut First)* | **Optional live HTTPS hosting** | Optional (`§2.4`, `§14.4`) | Omit live URL from portal form; rely on verified local `docker compose up --build` (`localhost:3000`). | `1.5–3h` | **Zero organizer penalty** (`§2`: *"Not having one never counts against you"*). |
| **2** | **Tier 1** *(Cut First)* | **Audio file import** (importing pre-existing voice note) | `P1` (`§7`) | Remove/omit file-upload voice note path; keep live browser microphone + touch/text fallback. | `1–1.5h` | **Zero impact on P0**; core live voice loop remains intact. |
| **3** | **Tier 1** *(Cut First)* | **Full 6-language validation** (`te-IN`, `mr-IN`, and whichever of `ta-IN`/`kn-IN` lacks speaker access) | `P1` (`§7`, `§11.1`) | Ship & validate `hi-IN` (Hindi/Hinglish) + 1 speaker-tested South Indian language (`ta-IN` or `kn-IN`) + `en-IN` fallback; omit or clearly label untested locales (`No 6-language badge`). | `2–4h` | **Zero penalty** when disclosed honestly (`§7 P0`: Hindi/Hinglish + ≥1 of Kannada/Tamil where available + English fallback). |
| **4** | **Tier 1** *(Cut First)* | **Multi-round rework acceptance (`F15`)** | Optional / `P1`-adjacent (`§10.3`, `§12.1`) | Keep single delivery classification per order + superseding correction path; mark `F15` as `NOT APPLICABLE` with reason in QA report & document limit in README. | `1–2h` | **Explicitly permitted for Round 2** (Playbook §3 & `M2` contract: single delivery + correction is sufficient). |
| **5** | **Tier 1** *(Cut First)* | **Optional cloud STT/LLM adapter** (e.g., Sarvam / BHASHINI / LLM extraction) | `P1` (`§7`, `§9.2`) | Rely solely on capability-checked browser Web Speech STT/TTS + deterministic localized bilingual parser + structured touch/text fallback; `.env.example` documents optional placeholder only if supported, or notes keyless-only architecture cleanly. | `1.5–2.5h` | **Zero penalty** (`§2`: app must work without keys; external provider is strictly optional). |
| **6** | **Tier 1** *(Cut Before P0)* | **Receipt share (`P1-02` / `F18`)** *(cut native share first while keeping preview, or defer both if squeezed)* | `P1` (`§7`, `§12.1`) | If cut, omit `GET /api/orders/{id}/receipt` UI/share button and mark `F18` as `NOT APPLICABLE` with documented scope note in QA report & README. | `0.5–1h` | **Zero penalty on P0**; core ledger & balance query remain complete. |
| **7** | **Tier 2** *(Cut Only Under Severe Squeeze)* | **Full IndexedDB PWA offline audio persistence** | `P0`-fallback boundary (`§7`, `§11.3`) | Replace with an **honest unsupported offline capture state** (detect `navigator.onLine` / failed speech network error, explain offline audio transcription is unavailable in this prototype, preserve active order context, offer touch/text form or retry when online). **Never claim offline transcription succeeded.** | `1.5–2h` | **Acceptable fallback** (`§7 P0` & `§11.3` explicitly permit *"clearly explained unsupported fallback"* if real offline capture is unfinished). |
| **8** | **Tier 2** *(Cut Only Under Severe Squeeze)* | **Work-time / hourly tracking (`record_time` & effective hourly rate)** | `P1` (`§7`, `§6.5`) | Omit work-hour entry UI/intent; keep explicit `"working hours not recorded"` response on earnings summaries. **⚠️ DO NOT cut `₹40` thread expense handling**, which stays in Protected P0. | `0.5–1h` | **Preserves canonical financial oracle** (`₹1,400` net earned / `₹960` net cash remain intact; `₹40` expense stays in P0 while hours are optional). |

### 4.2 Protected Core — Never Cut (P0 & Mandatory Deliverables)

No schedule pressure permits cutting or faking any item below. If any of these fails, stop adding features and repair it before submission:

1. **Keyless Root `docker-compose.yml` (`3000:8000`):** Public repo, root `docker-compose.yml`, single-command `docker compose up --build`, bound to `0.0.0.0:8000` mapped to `3000:8000`, opens real KaamGawah shell directly without `.env`, secret keys, or AI login, plus `.env.example` with placeholders only.
2. **Exact Deterministic Paise Canonical Loop + `₹40` Expense + SQLite Persistence:** Server-owned authoritative ledger in integer paise; explicit draft review & confirmation; atomic `progress+expense` bundle; idempotent operation keys & corrections; exact canonical arithmetic (`₹1,800` expected, `35+65=100` completed, `₹40` expense, `80/15/0/5` delivery, `₹1,440` accepted gross, `₹1,000` received, `₹440` outstanding, `₹270` conditional rework, `₹90` unaccounted potential, `₹1,400` net earned, `₹960` net cash) persisting across Docker restarts via named volume.
3. **Real Live Mic Capture + Touch/Text Fallback:** Genuine browser mic start/stop with capability detection, denied/unsupported/error states, transcript review, read-back, self-correction, and permanent keyless touch/text forms (plus any sample buttons clearly labeled **"Sample input — not live speech"**).
4. **Public GitHub with ~300+ Original Code Lines:** Accessible while logged out, excluding vendored/generated/lockfile/skill/template padding, scrubbed of secrets, `.env`, raw audio, and real worker data.
5. **≤180s YouTube Demo:** Public or unlisted, playable logged out, target `2:40–2:55` (hard cap `3:00`), demonstrating real working app speech-to-reconciliation flow.
6. **Selectable-Text PDF Deck Covering All 4 Topics:** Extractable text (non-rasterized), honestly covering (1) Problem & solution, (2) Who it is for & bounded scale, (3) Voice/AI/service dependencies & cost/outage fallback, (4) Launch & growth plan.
7. **Independent Fresh-Clone Test:** Executed independently by a friend/teammate on a clean checkout (`docker compose up --build` with no `.env` or hidden setup) against the exact release revision prior to the team lead's single portal submission.

### 4.3 Explicit Do-Not-Build Guardrails (P2 / Out of Scope)

Do not spend any of the 59 hours on: blockchain, KYC, biometric verification, mandatory GPS, automated legal adjudication, automatic complaint filing, payment gateways, passive/covert recording, multi-user authentication/encrypted sync, NGO/collective admin dashboards, verified-contractor badges, or multi-agent LLM orchestration (Master Handoff §7).

### 4.4 Schedule Compression Trigger Checkpoints

| Checkpoint (IST) | Trigger Condition | Mandatory Action |
|---|---|---|
| **Trigger A — Portal Check (`28 Nov 15:00`)** | Authenticated dashboard confirms a **`29 Nov` cutoff** instead of `30 Nov`. | Immediately drop **all Tier 1 + Tier 2 items**, finish `M1` by `28 Nov 19:30`, `M2` by `28 Nov 23:00`, overnight sleep `28 Nov 23:00–29 Nov 06:00`, `M3–M5` (UI + live voice + core error fallback/receipt) by `29 Nov 13:00`, and reserve `29 Nov 13:00–23:59` for QA, speaker test, clean clone, `≤180s` video, PDF deck, and submission. |
| **Trigger B — End of `M2` (`29 Nov 13:30`)** | Ledger & API oracle is not yet passing all canonical tests. | Immediately execute **Tier 1 Cuts #1–#6** (no live hosting, no audio import, 2-locale + English scope, no `F15` multi-round rework, no cloud STT/LLM, trim optional receipt share). |
| **Trigger C — End of `M4` (`29 Nov 22:00`)** | Multilingual live voice loop is not yet green on a real browser. | Immediately execute **Tier 2 Cuts #7–#8** (skip IndexedDB PWA offline audio persistence in favor of honest unsupported-offline notice + touch/text fallback; omit hourly tracking while keeping `₹40` expense). |
| **Trigger D — `M6` Freeze (`30 Nov 09:00`)** | Any feature outside Protected P0 remains unstable. | Hard freeze on feature edits; fix P0/startup/correctness blockers only so `M7` (`15:00`) and `M8` (`20:00`) keep full buffers. |

---

## 5. Team, Account & Verification Logistics Checklist *(Needed Later, Non-Blocking Now)*

These external items are **`PENDING`** or **`UNVERIFIED`** as of `28 Nov 2026, ~13:00 IST`. None blocks `M1–M3` software engineering, but coordinating people/accounts during Day-1 slack prevents `M6–M8` bottlenecks.

| # | Logistics / Verification Item | Needed By | Status | Blocking Now? | Owner / Action Required |
|---:|---|---|---|---|---|
| 1 | **Team Name, Member Names & Designated Single-Submission Lead** | `M7` (PDF Title) & `M8` (Portal Submit) | `PENDING` | **No** | Record exact team/member names for deck & README; confirm which single team-lead account holds Round 2 Submit permission (only 1 submission allowed). |
| 2 | **Authenticated Portal Deadline & Separate Round 2 Statement Re-Check** | `M1` (early check) & `M8` (final check) | `UNVERIFIED` | **No** *(proceed authorized)* | Log into `https://hackos.scaler.com/wispr/` to confirm `30 Nov, 11:59 PM IST` vs public `29 Nov` date, and verify whether any separate Round 2 statement or new rule was posted. |
| 3 | **Public GitHub Repo URL, Account & Publication Authorization** | `M6` (public clone) / `M7` (public push) | `PENDING` | **No** | Create/identify target public GitHub repo; obtain explicit team authorization before public push; ensure `kaamgawah/` initializes its own local `.git` repository (separate from any parent folder repo) and verify logged-out visibility. |
| 4 | **YouTube Channel, Upload Authorization & Capture Setup** | `M7` (`30 Nov 15:00`) | `PENDING` | **No** | Confirm team YouTube channel (public or unlisted), screen + mic recording software, and explicit authorization to upload `≤180s` demo; verify logged-out playback. |
| 5 | **Consenting Hindi/Hinglish + Tamil or Kannada Test Speakers** | Arrange in `M1–M2`; test in `M4` & `M6` | `PENDING` | **No** | Recruit consenting speakers for `hi-IN` + chosen South Indian locale (`ta-IN` provisional for Ambur, or `kn-IN` if team speaker access is stronger). Log consent, quiet vs sewing/household noise trials, and exact expected/observed fields. |
| 6 | **Android + Desktop Browser Test Devices** | `M3`, `M4` & `M6` | `PENDING` | **No** | Confirm access to at least one real Android smartphone browser and one desktop browser (plus sewing-machine/household ambient audio sample or environment for `M6` testing). |
| 7 | **Independent Clean-Clone Friend / Teammate** | `M6` (`30 Nov 09:00`) | `PENDING` | **No** | Arrange a teammate/friend on a separate clean machine (no hidden `.env`, no prior volumes) to run `git clone`, `docker compose up --build -d`, `/api/health`, and `http://localhost:3000` canonical workflow. |
| 8 | **Optional Live HTTPS Hosting Decision** | `M7` *(only after all 3 mandatory assets pass)* | `PENDING / OPTIONAL` | **No** *(Tier 1 cut #1)* | Decide whether to deploy an optional link; if yes, verify HTTPS (required for non-localhost mic access), persistent storage/cold-start plan terms, synthetic-only or isolated sessions, and explicit team approval for any paid tier. |
| 9 | **Optional External STT/LLM Provider Access** *(if any)* | `M4` *(optional)* | `PENDING / UNSELECTED` | **No** *(Tier 1 cut #5)* | Keyless browser speech + deterministic parser is baseline. Only integrate an optional server provider if real credentials, official docs, pricing, and retention terms are obtained. |
| 10 | **Pre-Deck Re-Verification of Research PDFs, URLs & Competitor Claims** | `M7` (`30 Nov 15:00`, before PDF export) | `UNVERIFIED / PENDING` | **No** | Reopen and verify exact passages/dates/sample sizes before citing in final PDF deck:<br>• `Cividep Leather Footwear Research Final Report PDF` (sample size, date, page numbers).<br>• `Cividep Ambur article` (exact passage for `>10,000` women homeworkers estimate).<br>• `Cambridge Data & Policy` article & `Hidden Homeworkers Toolkit` (method/template details).<br>• Competitor feature claims (`MechFlow`, `Grease`, `Karya AI`, `Nomisly`, `Rozi`, `PagarPulse`, `Saakh`, `Worker Chowk`, `ShiftSense`, `Stitchfloor`); never claim *"world's first"* or *"no competitors"*.<br>• Missing earlier links (Al Jazeera June 2026 coverage, Cividep Bengaluru case, HCI speech-vs-keypad studies): **do not cite or quote unless exact URLs are retrieved and reopened**. |
