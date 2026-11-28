# KaamGawah — Bolti Passbook: Provisional UI/UX Design System

> **DOCUMENT STATUS: PROVISIONAL DESIGN DIRECTION — NOT USER-VALIDATED OR ACCESSIBILITY-SIGNED-OFF**
>
> - **User & Field Validation:** **UNVALIDATED / NOT RUN.** Zero worker interviews, field pilots, usability tests, or speech benchmarks have been conducted (see `KaamGawah_Hackathon_Master_Handoff.md` §4.3, §16; `KaamGawah_Antigravity_Development_Playbook.md` §3).
> - **Contrast & Accessibility Audit:** **UNVERIFIED / PENDING IMPLEMENTATION.** Proposed color hex tokens are initial candidates only. **Do not claim WCAG 2.2 AA pass** until contrast ratios, 320 px reflow, 200% text resize, keyboard traversal, and manual screen-reader checks are measured on rendered screens in Phases 3–6.
> - **Localization Copy Review:** **PENDING.** Native-script strings for Hindi and the selected second language (provisional Tamil for Ambur, or Kannada if team testing makes it stronger) require review by real speakers before claiming language coverage.
> - **Round 2 Problem Statement Compatibility:** **UNVERIFIED.** Proceeding on the finalized Round 1 KaamGawah baseline per user clarification in `KaamGawah_Antigravity_Development_Playbook.md` §1; planning deadline is **30 November 2026, 11:59 PM IST** (authenticated dashboard), while the public organizer site (`29 November`) remains noted as a conflict to recheck before submission.

---

## 1. Authority & Scope Separation

This specification translates the product, accessibility, voice, and visual guidance from `KaamGawah_Hackathon_Master_Handoff.md` (§§6.1–6.2, 8, 11, 16) and `KaamGawah_Antigravity_Development_Playbook.md` (§3, §4 `kaamgawah-accessible-ui`, §6 Phases 0 & 3) into one implementation contract for Phases 1–6.

### Mandatory Organizer Rules vs. Design & Engineering Recommendations

| Category | Rules & Commitments | Source Grounding |
|---|---|---|
| **Mandatory Organizer Constraints** | Prototype must boot cleanly via `docker-compose.yml`, expose the **actual application main screen** on the mapped port (proposed `3000:8000`) — **never** a default server page or marketing splash — and open without requiring `.env`, API keys, or external AI logins. Missing-key, unsupported-browser, denied-microphone, and service-error states must degrade gracefully. Keep original code substantive (~300+ lines). | Master Handoff §0, §2, §2.1; Playbook §3 |
| **Approved Concept Baseline** | Retain the exact name **KaamGawah — Bolti Passbook** and tagline **"Every piece counts. Every rupee matters."** Worker-owned personal piecework passbook; no employer login or mandatory contractor integration; deterministic server arithmetic; explicit review and confirmation before writing records. | Master Handoff §0, §3.2, §5.1, §6.3; Playbook §1, §3 |
| **Provisional Design Recommendations** | 4-tab navigation (`Speak`, `Work`, `Earnings`, `Settings`), warm off-white / deep teal / neutral ink / amber / muted-red tokens, `~18px` body scale, `~48px` target sizing, desktop shell layout, and detailed state transitions. Subject to real measurement and team refinement during Phases 1–6. | Master Handoff §8, §16; Playbook §3, §4, §6 |

---

## 2. Worker, Workflow & Device Context

### 2.1 Primary Users & Work Reality

- **Target Beneficiaries:** India's informal home-based piece-rate workers, starting with **footwear stitching and garment piecework** across rural, semi-urban, and urban India (embroidery, handicrafts, and papad-making are later post-validation expansions; daily-wage payroll is explicitly out of MVP scope).
- **Fictional Demo Persona:** **Lakshmi**, a footwear stitcher in Ambur, Tamil Nadu. Lakshmi and her example figures (`100 pairs @ ₹18/pair`) are **synthetic/illustrative** — never present them as real user data or validated market wages.
- **Desk Research Context & Limits:**
  - WIEGO cites ~74 million home-based workers in India (44 million women, 30 million men) as a broad occupational category — **not** an addressable piece-rate market figure.
  - Cividep's local Ambur survey (80 women, non-random) found 98% piece-rate pay, 10% with agent-countersigned cards/diaries, 80% with no work agreement, and 97% collecting work via agents/subcontractors, alongside a local cluster estimate of >10,000 women homeworkers. These show a documentation gap in one local cluster, **not** national prevalence or validated product demand.
- **Power Imbalance & Tone:** Workers often fear losing future batches if they confront an intermediary. KaamGawah records facts privately for the worker and explains discrepancies in calm, non-accusatory wording (e.g., *"According to your records..."*, *"Needs clarification"*) — never labeling missing items as theft, adjudicating legal liability, or automatically contacting contractors.

### 2.2 Device, Environment & Social Constraints

| Constraint | Concrete UI/UX Implication |
|---|---|
| **Inexpensive / Older Android Phones** | Target `360px` and `390px` viewports and pass `320px` reflow at `200%` text zoom. Keep DOM light, avoid heavy blur/filter effects or unnecessary media assets, use modest border radii, and rely on crisp inline SVG icons with text labels. |
| **Intermittent Connectivity** | Never assume continuous broadband. App shell and existing synced read views must remain clear when offline; audio/draft queuing must require consent, stay explicitly labeled **`Pending input — not saved earnings`**, and never pretend offline speech was transcribed by magic. |
| **Sewing-Machine & Household Noise** | Home workspaces involve stitching machines and overlapping family conversation. Use push-to-talk (never covert or always-on listening), request browser echo/noise suppression where available without claiming universal denoising, always read back critical quantities/rates/amounts, ask narrow single-field clarifications, and offer touch/text selection after **two failed speech attempts**. |
| **Varied Literacy & Anti-Stereotyping** | **Explicit Rule:** Do **not** stereotype women or rural workers as unable to read or technologically inexperienced (Master Handoff §6.1; Playbook §3). Voice is both an accessibility pathway and a hands-busy shortcut while stitching. Voice, scannable large numerals, plain readable native-script text, and simple touch alternatives must work seamlessly together. |
| **Shared Household Devices** | Device ownership is frequently shared across household members. **Never autoplay spoken private financial balances on load.** Speech playback follows explicit user intent or an active voice session, exposes prominent **Stop / Mute / Replay** controls, allows scoped record deletion / synthetic demo reset, and never auto-shares receipts externally. |

### 2.3 Why Generic Design Patterns Fail This Context

1. **Why Generic Fintech / Enterprise KPI Dashboards Fail:**
   - Dense multi-column KPI grids, tiny table cells, sparklines, and English accounting jargon (*"Accounts Receivable"*, *"Gross Margin"*, *"Ledger Reconciliation"*) fail small Android screens and force workers to decode accounting conventions rather than natural piecework terms (`jodi`, `dhaga`, `baaki`).
   - Headline "Total Balance" cards in fintech apps routinely sum heterogeneous figures; in piecework, summing conditional order expectations (`₹1,800`), rework potential (`₹270`), and confirmed accepted earnings (`₹1,440`) gives a dangerously false picture of payable cash.
   - Inline save-on-blur cells cause silent financial errors on touchscreens and under interrupted speech/keyboard input.

2. **Why Glassmorphism & Decorative Visual Ornament Fail:**
   - Earlier upstream UI tool searches proposed glass/finance styling that was explicitly rejected (Playbook §4).
   - Translucent frosted cards lower text contrast on budget Android LCD panels in bright or uneven home lighting, degrade GPU compositing performance on older phones, and obscure clear boundaries between confirmed numbers and conditional figures.

3. **Why Marketing Landing Pages & Hero Splash Screens Fail:**
   - Both organizer rules (Master Handoff §2: port opens directly to the working app, not a default server page) and product UX require immediate utility without marketing fluff.
   - Homeworkers logging 35 completed pairs or ₹40 of thread between tasks cannot wade through decorative hero banners, stock rural photography, fake animated waveforms, invented partner logos, or registration walls.

---

## 3. Passbook Product Signature & Visual Hierarchy

KaamGawah should feel like a **calm personal work passbook that speaks** — structured, trustworthy, unhurried, and owned by the worker.

### 3.1 Domain Cues

Anchor visual language and copy in real piecework operations rather than banking or corporate ERP abstractions:
- **Batches & Units:** Pair (`jodi`), piece, dozen, bundle (with explicit unit conversion factors where used).
- **Materials & Costs:** Thread (`dhaga`), needles, transport, or repair supplies recorded separately from contractor payment obligations.
- **Work Diary / Passbook Entries:** Chronological worker-reported events tied to an active batch.
- **Deliveries & Piece Classification:** Clear breakdown of what left the home and how each piece was counted.
- **Worker-Controlled Receipts:** Plain summary sheet clearly stamped **`Worker-reported`** (never displaying a fake "verified" badge).

### 3.2 View Hierarchy Rules

- **One Immediate Task Per View:** Each screen prioritizes one clear primary action (e.g., speak/log an entry on `Speak`, pick or inspect an order on `Work`, understand net vs outstanding on `Earnings`).
- **Progressive Detail:** Show the essential summary first; place full chronological event logs, hourly math (only when hours exist), and receipt formatting behind clean expandable sections or subordinate detail routes.
- **Server Authority Only:** UI components render backend-calculated integer-paise summaries and validation responses. **Never build a second financial calculator in frontend UI code.**

### 3.3 Signature Component A: Large Labeled 4-Way Piece Reconciliation

Whenever a delivery is recorded or an order is inspected, display physical piece counts as **large, scannable numbers paired with plain localized labels and distinct icons/borders** (never color alone), satisfying physical conservation (`Delivered = Accepted + Correction/Rework + Rejected + Unaccounted`):

| Classification | Canonical Demo Value | Visual Role & Label Treatment |
|---|---|---|
| **Accepted** | `80 pairs` | Primary confirmed classification; check icon + solid confirmed border + `"Accepted"` label. Only accepted pieces generate confirmed earnings. |
| **Correction / Rework** | `15 pairs` | Caution classification; return/repair icon + amber border/badge + `"For correction"` label. Items returned for fixing; physical batch size does not grow. |
| **Rejected** | `0 pairs` | Permanently unaccepted classification; slash/x icon + neutral/muted border + `"Rejected"` label. Distinct from rework. |
| **Unaccounted** | `5 pairs` | Unresolved discrepancy classification; question/alert icon + muted-red dashed/outlined indicator + `"Unaccounted — needs clarification"` label. Never auto-labeled as theft. |

### 3.4 Signature Component B: Confirmed vs. Conditional Financial Separation

**Hard Rule:** Confirmed values and conditional values must live in **visually separate containers** with distinct typography weight, surface styling, and explanatory sublabels. They must **never** be summed into a single headline total.

#### Zone 1 — Confirmed / Agreed-Record Finances (Primary Passbook Zone)

- **Earned (Accepted Gross):** `accepted_qty × agreed_rate` (Canonical synthetic example: `80 × ₹18 = ₹1,440`).
- **Received:** Confirmed cash payments minus confirmed refunds (`₹1,000`). Advances are counted as payments, not hidden deductions.
- **Outstanding (Accepted-Work Balance Due):** `max(accepted_gross − received, 0)` (`₹440`).
  - *Overpayment / Advance Case:* If `received > accepted_gross`, do **not** clamp to zero silently — display `Outstanding: ₹0` alongside a separate **`Advance / Credit: ₹X`** badge.
- **Worker Expenses & Net Context (Secondary Card / `Earnings` Detail — never substituted for `Outstanding`):**
  - **Recorded Expenses:** e.g., `₹40` (thread) — reduces net earned/cash, **never** lowers contractor payment obligation.
  - **Net Earned:** `accepted_gross − recorded_expenses` (`₹1,400`; negative net can be valid and must render honestly).
  - **Net Cash Received:** `received − recorded_expenses` (`₹960`; clearly labeled distinct from Net Earned and Outstanding).
  - **Effective Hourly Income:** `net_earned / recorded_hours` shown **only** when nonzero working hours are recorded for a comparable period; otherwise explicitly display **`"Working hours not recorded"`**.

#### Zone 2 — Conditional & Informational Values (Visually Subordinated, Dashed/Outlined Surface)

Clearly badged **`Conditional — Not Confirmed Payable`**:
- **Order Expected Value:** `assigned_qty × agreed_rate` (`100 × ₹18 = ₹1,800`, conditional on full completion and acceptance).
- **Rework Potential:** `rework_qty × agreed_rate` (`15 × ₹18 = ₹270`, conditional on future acceptance after correction).
- **Unaccounted Potential:** `unaccounted_qty × agreed_rate` (`5 × ₹18 = ₹90`, pending clarification — not confirmed payable or proven wage recovery).

#### Zone 3 — Trust & Discrepancy Indicators

- **Record Source Badge:** Every order, event summary, and receipt explicitly displays **`Worker-reported`** (future/optional `Contractor-acknowledged` requires real verified consent design and is out of P0/P1 demo scope).
- **Discrepancy Flags (Non-Accusatory):**
  - Missing pieces (`5 unaccounted`), changed piece rate, unexplained deductions, duplicate-looking equal payments (warn and ask to confirm rather than auto-deleting genuine equal payments), and overdue balance (**only** when an agreed payment due date is known, elapsed in IST, and confirmed outstanding `> 0`; unknown dates are **never** marked overdue).

---

## 4. Navigation Architecture, Screen Inventory & Responsive App Shell

### 4.1 Four Main Destinations Maximum

Top-level navigation contains **at most 4 destinations**. Registration or account login is never required to reach the main screen.

| Tab / Route | Purpose & Immediate Task | Primary Action & Key Elements |
|---|---|---|
| **1. `Speak`** *(Voice Home)* | Default landing workspace after optional welcome/language selection. Fast spoken logging and quick balance check. | Large prominent **`Speak`** button; visible **Active-Batch Switcher**; 3 calm confirmed summary figures (**Earned**, **Received**, **Outstanding**); compact recent activity list; accessible touch/text entry trigger and clearly labeled **`Sample input — not live speech`** fallback (when shown). |
| **2. `Work`** *(Work Passbook)* | Chronological ledger of work orders/batches. | Order cards showing batch title/work type, contractor alias (if entered), progress (`35 / 100 pairs`), agreed rate (`₹18/pair`), due date (or `"Not set"`), payment/reconciliation status chips, and quick actions to **`Set Active`**, **`Inspect / Reconcile`**, or **`New Order`**. |
| **3. `Earnings`** | Clear financial breakdown across periods without accounting jargon. | Separates **Confirmed** (`Earned`, `Received`, `Outstanding` / `Advance/Credit`), **Expenses & Net** (`Expenses`, `Net Earned`, `Net Cash`, optional hourly rate when hours recorded), and **Conditional Values** (`Order Expected`, `Rework Potential`, `Unaccounted Potential`). Explicitly separates **selected-period cash flow** (by acceptance/payment/expense dates) from **current as-of outstanding balance**. |
| **4. `Settings`** *(Settings & Help)* | Language, audio privacy, offline queue, capability honesty, and data control. | Language selector; **Mute / Stop TTS** audio control; honest **Voice & Provider Status** (`Browser Speech`, `Key not set`, `Unavailable` — zero secrets); **Demo Workspace Badge & explicit `Reset Sample Data` control**; **Offline Pending Queue** drawer/list (play, retry, manual transcript, delete); plain-language privacy note & scoped record deletion. |

### 4.2 Subordinate Flows (Outside the 4 Main Tabs)

1. **`Welcome / Language` (Onboarding / Switcher):**
   - Clean language cards in native scripts (displaying only genuinely implemented/supported locales honestly — **no fake "6 languages ready" badge**).
   - Brief plain-language explanation of microphone use and synthetic demo mode (with `"Continue without account"` directly to `Speak`).
   - Optional voice welcome prompt in selected language (never auto-plays balances).
2. **`Shared Draft Review & Confirmation` (Unified Mutation Gate):**
   - Reused across **all** voice intents AND touch/text forms (create order, atomic progress + expense bundle, delivery classification, payment/refund, correction).
   - Shows: current voice/capture state, transcript (or labeled sample/manual text), extracted structured fields, missing/uncertain field prompts, atomic bundle summary (e.g., `+35 completed pairs` + `₹40 thread expense`), optional spoken read-back with **Stop / Mute / Replay**, and explicit **`Confirm` / `Correct` / `Cancel`** buttons.
3. **`Order Detail / Reconciliation` (Subordinate to `Work`):**
   - Full batch metadata (work type, unit, historical rate, contractor alias, delivery/payment due dates).
   - Large 4-way Piece Reconciliation block (`Accepted`, `Correction`, `Rejected`, `Unaccounted`).
   - Separate Confirmed vs Conditional financial breakdown for that batch.
   - Expandable chronological Event History with **`Correct`** (superseding correction event) and **`Preview Receipt`** triggers.
4. **`Receipt Preview` (Subordinate to `Order Detail` / Voice `"Share"`):**
   - Minimal worker-controlled summary showing batch ID/version, IST date/time, agreed terms, piece breakdown, confirmed/conditional totals, and explicit **`Worker-reported`** source badge.
   - Asks explicit user consent before triggering device share (`navigator.share`), copy-to-clipboard, or download. If native share is cancelled or unsupported, preserves the preview and offers Copy / Download without ever claiming an external message was sent.

### 4.3 Persistent Global Affordances

- **Persistent `Speak` Trigger:**
  - On `Speak`, it sits prominently in the focal workflow area. On `Work`, `Earnings`, and `Settings`, a persistent accessible **`Speak`** action remains visible (elevated bottom-bar CTA or docked trigger on mobile; top-of-rail primary button on desktop) so workers never hunt for the microphone.
  - Navigating mid-session cleanly stops active capture/TTS and ignores stale async callbacks.
- **Visible Active-Batch Switcher:**
  - Displays the currently targeted batch (e.g., `Active batch: Footwear stitching • 100 pairs @ ₹18`) with an explicit **`Switch`** button.
  - When two or more open orders exist and a spoken update omits the batch name (e.g., `"Aaj 20 complete ki"`), the system **never guesses silently** — it preserves the draft and prompts the user to pick the batch visually or by voice.

### 4.4 Responsive Mobile & Desktop Layout Rules

| Breakpoint | Layout Structure | Critical Usability Rules |
|---|---|---|
| **Mobile (`320px`, `360px`, `390px`)** | Single-column scrolling passbook + persistent top active-batch bar + fixed bottom navigation (`<= 4` items: `Speak`, `Work`, `Earnings`, `Settings`) + accessible persistent `Speak` trigger. | Zero horizontal scrolling down to `320px` width and up to `200%` text resize. Reserve `env(safe-area-inset-bottom)` clearance at bottom of scroll views so cards aren't hidden under bottom nav. **Virtual keyboard guard:** when a text input or review modal is active, hide or un-fix bottom navigation if needed so fixed bottom bars never obscure active fields or `Confirm / Correct / Cancel`. |
| **Tablet (`768px–1023px`)** | Adaptive 2-column or centered wide passbook (`max-width ~760px`) with either compact bottom bar or slim left navigation rail depending on width/orientation. | Maintain `>= 48px` controls and clear vertical flow without squishing 4-way piece counters. |
| **Desktop (`>= 1024px`)** | **Real responsive desktop app shell** — **never** a narrow mobile viewport boxed inside a default server page. Left persistent rail (`240px–280px`) housing wordmark, `Speak` primary CTA, 4 main destinations, active-batch selector, and capability/demo badge; fluid main workspace (`max-width ~1040px` readable measure) supporting a primary passbook column plus contextual active-order summary or live Draft Review side panel. | Comfortable reading line length (`55–70ch` for prose), full keyboard navigation order from rail -> active batch -> main content -> dialogs, no wasted vertical blank voids. |

---

## 5. Typography, Formatting & Localization Rules

### 5.1 Type Scale & Vertical Metrics

| Role | Provisional Size | Line Height | Weight / Style | Notes |
|---|---|---|---|---|
| **Passbook Hero Numbers** *(Earned, Outstanding, Piece Counts)* | `28px–36px` (`1.75rem–2.25rem`) | `1.2` | `700`, `font-variant-numeric: tabular-nums` | Large scannable figures; never drop below `24px` for the 4-way piece reconciliation counts. |
| **Page / Section Headings (`h1`, `h2`)** | `22px–26px` (`1.375rem–1.625rem`) / `20px` | `1.3–1.35` | `600–700` | Tall enough line height so Devanagari/Tamil/Kannada upper vowel marks never clip. |
| **Body & Primary Form Labels** | **`18px` (`1.125rem`)** | **`1.55`** | `400–500` | Meets the `~18px` readability target on low-cost Android displays. |
| **Button Labels & Nav Tabs** | `16px–18px` (`1rem–1.125rem`) | `1.35` | `600` | Buttons grow in height (`min-height: 48px`) if a native-script label wraps to 2 lines. |
| **Supporting Hints / Disclaimers / Badges** | **`>= 14px` (`0.875rem`)**, prefer `15px–16px` | `1.5` | `500` | Avoid sub-`14px` micro-text anywhere on financial screens. |

### 5.2 Font Stack & Offline/License Discipline

- Use **system fonts or locally bundled open-licensed font assets** (retaining license files in the repo). **Never** rely on an external third-party font CDN as a critical runtime dependency for offline or cold-start Docker operation.
- Recommended CSS fallback stack covering Latin, Devanagari (Hindi, Marathi), Tamil, Kannada, and Telugu:

```css
--kg-font-sans:
  "Noto Sans",
  "Noto Sans Devanagari",
  "Noto Sans Tamil",
  "Noto Sans Kannada",
  "Noto Sans Telugu",
  system-ui,
  -apple-system,
  "Segoe UI",
  Roboto,
  "Kohinoor Devanagari",
  "Mangal",
  "Lohit Devanagari",
  "Tamil Sangam MN",
  "Vijaya",
  "Latha",
  "Kannada Sangam MN",
  "Tunga",
  sans-serif;
```

### 5.3 Native-Script Wrapping & Anti-Clipping Rules

- **No silent truncation:** Never apply `text-overflow: ellipsis` or `white-space: nowrap` to status badges (`Accepted`, `For correction`, `Unaccounted`), financial labels (`Outstanding`, `Rework potential`), or action buttons (`Confirm`, `Correct`, `Cancel`).
- **Auto-expanding containers:** Use `flex-wrap: wrap` and CSS Grid `minmax(0, 1fr)` so long Tamil/Kannada/Hindi phrases wrap cleanly across two lines without pushing rupee totals off-screen or overlapping neighboring icons.
- **Number-label resilience:** In summary cards, keep rupee amounts (`flex-shrink: 0`) intact or stack label above figure on `< 360px` screens so neither label nor `₹1,440` wraps mid-number (`white-space: nowrap` only on short formatted currency tokens like `₹1,440`, never on surrounding prose).

### 5.4 Plain Localized Work Vocabulary & Honest Language Scope

- **Avoid English-only accounting jargon:** Use plain everyday terms in the active language (e.g., `jodi` / pair, `pieces`, `silai` / stitching, `dhaga` / thread expense, `baaki` / pending balance, `correction` / rework, `advance`). Optional short plain-language hints (`"Money owed for accepted pairs"`) can expand on tap.
- **Language Scope Honesty:**
  - Activity 2 planned 6 locales (`hi-IN`, `kn-IN`, `ta-IN`, `te-IN`, `mr-IN`, `en-IN`).
  - Prototype priority (Playbook §3, §6 Phase 0 & Phase 3): **Hindi/Hinglish** + one team-tested South Indian language (**provisional Tamil for Ambur, or Kannada if team testing makes it stronger**) + **English fallback**.
  - UI translation, deterministic/LLM parser support, live browser `STT`, and `TTS` playback capability must be tracked and disclosed **separately**. **Do not show an unverified 6-language badge.**
- **Code-Mixing Stability:** Mixed speech containing English loanwords (`"Ivattu 30 pieces complete aagide, payment pending ide"` or `"Friday ko dena hai"`) must keep replies and UI in the user's chosen language without switching unexpectedly.

### 5.5 Number & Date Formatting

- **Currency:** Backend stores exact integer paise (`₹18 = 1800 paise`). Format display with **Indian numbering grouping** via `Intl.NumberFormat('en-IN')` (e.g., `₹1,44,000`, `₹1,800`, `₹1,440`, `₹440`, `₹40`; show 2 decimals only when non-zero paise exist, e.g., `₹18.50`). Always pair `₹` with plain spoken unit read-back (`"1,440 rupees"` / `"18 rupees per pair"`).
- **Dates & Timezone:** Store UTC in SQLite; interpret relative spoken terms (`"today"`, `"Friday"`) and display all dates in **`Asia/Kolkata` (IST)** (e.g., `Fri, 4 Dec 2026` or localized month/day). Always read back and show the resolved exact calendar date during Draft Review. If a payment date is unknown (`"Jab paise milenge"`), render explicitly as **`"Not set"`** — never invent a date or trigger an overdue warning.

---

## 6. Provisional Color Tokens & Dark Mode Policy

> **PROVISIONAL — DO NOT CLAIM WCAG PASS UNTIL MEASURED IN IMPLEMENTATION**
>
> The palette below translates the recommended light theme from Master Handoff §8.2 and Playbook §3 (*warm off-white background, deep teal/forest primary controls, neutral ink, amber caution, muted red unresolved*) into initial CSS token candidates. **Contrast ratios across every foreground/background/border/focus combination are currently UNVERIFIED and must be measured on actual rendered UI in Phases 3 and 6 before any WCAG 2.2 AA claim is made.**

### 6.1 Provisional Semantic Token Table (Warm-Light Theme)

| Semantic Token | Provisional Hex *(UNVERIFIED)* | Intended UI Role | Pair / Rule Constraint |
|---|---|---|---|
| `--kg-bg-canvas` | `#F8F5EE` | Primary warm off-white page/passbook canvas | Reduces harsh glare on low-end Android LCDs. |
| `--kg-bg-surface` | `#FFFFFF` | Primary passbook card & dialog surface (Confirmed records) | Distinct elevation/border over `--kg-bg-canvas`. |
| `--kg-bg-conditional` | `#F1ECE1` | Subordinated surface for Conditional / Potential values | Paired with dashed border `--kg-border-conditional` + `"Conditional"` badge. |
| `--kg-bg-subtle` | `#EFECE4` | Input wells, secondary badges, table/list dividers | Never used for active destructive or primary CTAs. |
| `--kg-ink-primary` | `#1B2422` | Primary headings, rupee values, piece counts, body text | Target `>= 4.5:1` on canvas, surface, and conditional backgrounds. |
| `--kg-ink-secondary` | `#4A5653` | Supporting labels, metadata, units, timestamps | Target `>= 4.5:1` (never rely on faint light-gray text). |
| `--kg-border-subtle` | `#D7D0C3` | Card edges, passbook dividers | Decorative framing only; interactive control borders use `--kg-border-strong`. |
| `--kg-border-strong` | `#6B7571` | Form input outlines, secondary button borders | Target `>= 3:1` UI component contrast against canvas/surface. |
| `--kg-primary` | `#115E59` | Deep teal/forest primary actions (`Speak`, `Confirm`, active tab) | Target `>= 4.5:1` with `--kg-on-primary` white text. |
| `--kg-primary-hover` | `#0D4A46` | Hover / pressed state for primary controls | Must maintain contrast with `--kg-on-primary`. |
| `--kg-primary-soft` | `#E4F2F0` | Active batch banner tint / selected language card fill | Paired with `2px` `--kg-primary` border + check icon. |
| `--kg-on-primary` | `#FFFFFF` | Text & icons inside `--kg-primary` buttons | Measured contrast pending. |
| `--kg-accepted-bg` / `--kg-accepted-ink` / `--kg-accepted-border` | `#E8F3EC` / `#14532D` / `#2E7D4F` | `Accepted` piece badge & saved confirmation banner | Always paired with check icon + text label (`"Accepted"` / `"Saved"`). |
| `--kg-caution-bg` / `--kg-caution-ink` / `--kg-caution-border` | `#FEF4DC` / `#784304` / `#C27803` | `Correction / Rework`, `Pending offline queue`, duplicate/rate alerts | Always paired with rework/clock/alert icon + text label. |
| `--kg-unresolved-bg` / `--kg-unresolved-ink` / `--kg-unresolved-border` | `#FCECEB` / `#8A2424` / `#B84242` | Muted red for `Unaccounted`, validation/save `Error`, overdue known balance | Always paired with alert/question icon + non-accusatory text. |
| `--kg-focus-ring` | `#0B4F4A` *(with `#FFF` inner halo)* | Keyboard `:focus-visible` indicator on all controls | Minimum `2px–3px` solid outline + `2px` offset; never obscured by sticky nav. |

### 6.2 Contrast Verification Gate (Pending)

Before removing the **PROVISIONAL** label in Phase 3/6:
1. Measure every text token against its actual surface (`--kg-bg-canvas`, `--kg-bg-surface`, `--kg-bg-conditional`, status fills, primary button fill) for `>= 4.5:1` normal text and `>= 3:1` large text (`>= 24px` or `>= 18.66px` bold).
2. Measure interactive control borders, active state indicators, icons carrying meaning, and `:focus-visible` outlines for `>= 3:1`.
3. Verify visual legibility on real mobile/budget display conditions where available, not solely on high-gamut desktop monitors.

### 6.3 Dark Mode Policy

- **Dark Mode is DEFERRED.** Per Master Handoff §8.2, dark mode must **not** be implemented in Phases 1–3 until the primary warm-light palette and all semantic status pairs have passed measured contrast verification. Never ship an unverified auto-inverted dark theme that breaks amber/muted-red/teal legibility.

---

## 7. Accessibility, Privacy & Transactional Controls

### 7.1 WCAG 2.2 AA & Honest Verification Separation

- **Target Standard:** **WCAG 2.2 Level AA** (Playbook §3).
- **Automated vs. Manual Evidence:** Automated tools (e.g., axe-core, Lighthouse) catch only a subset of defects and **do not prove WCAG 2.2 AA compliance**. Phase 3 and Phase 6 reports must record **both** automated check outcomes AND manual verification results (`Keyboard navigation`, `Focus not obscured`, `Focus return from dialogs`, `320px reflow / 200% zoom`, `Target spacing`, `Manual screen-reader announcements`) independently as `PASS`, `FAIL`, `PENDING`, or `NOT RUN`. Current status: **NOT RUN**.

### 7.2 Interactive Controls & Layout Accessibility

- **Touch Targets:** Minimum **`48 × 48 CSS px`** tap area for all buttons, navigation items, batch switchers, language options, audio controls, and list row actions (primary `Speak` CTA may be `56px–72px`). Maintain at least `8px` spacing between `Confirm`, `Correct`, and `Cancel` (and between `Retry` and `Delete` in the offline queue) to reduce mis-taps.
- **Semantic Native HTML First:** Build with native `<button>`, `<a href>`, `<label>`, `<input>`, `<select>`, `<fieldset>/<legend>`, `<dialog>` (or accessible modal pattern), `<nav>`, `<main>`, and sequential `<h1>`–`<h3>` headings. Do not build custom clickable `<div>` imitations when native semantics work.
- **Unobscured Focus & Focus Return:**
  - Style `:focus-visible` clearly across mouse/touch/keyboard without disabling outlines.
  - Ensure `scroll-margin-bottom` / `scroll-padding-bottom` keeps keyboard-focused elements clear of sticky headers, fixed mobile bottom navigation, and persistent `Speak` triggers.
  - **Modal / Review Dialogs (`Shared Draft Review`, `Batch Switcher`, `Receipt Preview`):** trap keyboard focus while open, support `Cancel` / `Escape` (without writing data), announce dialog title, and **deterministically return focus to the exact element that opened the dialog** on close.
- **Color-Never-Alone:** Every financial status, 4-way piece category, voice state, and discrepancy warning combines distinct text wording, consistent inline SVG icon, and border/pattern cues so color-vision deficiency or low-contrast screens never hide meaning.
- **Motion & Waveform Honesty (`prefers-reduced-motion`):**
  - Show a subtle microphone activity indicator/waveform **only while genuine audio capture is active** (`Permission/Listening`). A static or looped decorative waveform must never imply speech is being captured or recognized.
  - Respect `@media (prefers-reduced-motion: reduce)` by halting pulse/waveform animations and transitions, leaving clear static state badges and text status instead.

### 7.3 Transactional Safety Controls

- **Unified Confirmation Gate (`Confirm / Correct / Cancel`):**
  - Every mutation (`create_order`, `update_progress` + `record_expense` bundle, `record_delivery`, `record_payment`, `correct_event`) passes through `Shared Draft Review & Confirmation`.
  - **`Confirm`**, **`Correct`**, and **`Cancel`** remain clearly visible, accessible by touch/keyboard and by voice command.
- **No Save-on-Blur for Money or Quantities:** Leaving an input field never persists a financial event or order change automatically.
- **Explicit Assent Only:** Silence, timeout, background noise, `"maybe"`, or tapping outside a modal never triggers `Confirm`.
- **Correction by Replacement:** Voice self-correction (`"100 nahi, 120 jodi"`) or clicking `Correct` replaces the reviewed draft field (never adding `120` onto `100`). Confirming a correction on an already-saved ledger event creates a superseding correction reference preserving history without double-counting.
- **Idempotency & Stale-Version UX:**
  - Each confirmation attempt carries one client `operation_id` (mapped to API `idempotency_key`) and the active `order_version` (mapped to API `expected_order_version`).
  - If a network failure interrupts `Saving`, retain the draft and retry with the **same `operation_id` / `idempotency_key`** so the server prevents duplicate money.
  - If the server reports a stale version (`409 STALE_VERSION`), block silent save, refresh the batch state, highlight what changed, and require a fresh user review before confirming.

### 7.4 Privacy, Audio Controls & Honest Sample Labeling

- **No Autoplay Financial Audio:** Never speak private balances or earnings automatically on page load or tab switch (protects privacy on shared household devices).
- **User-Controlled Playback (`Stop / Mute / Replay`):** Audio read-back runs only after user action or inside an active voice session. Provide always-accessible **Stop** (interrupt current speech), **Mute** (persistent silence mode while keeping visual text intact), and **Replay** (re-hear read-back or summary on demand).
- **Echo-Loop Guard:** Automatically pause/suspend microphone recognition while TTS playback is active so the app never listens to itself.
- **Consented Offline Audio & Deletion:** Ask explicit permission before persisting raw audio blobs in browser storage (`IndexedDB`), impose size/duration bounds, disclose browser eviction limits, and provide clear **Delete** and **Reset Demo Data** controls.
- **Truthful Sample Labeling:** Any clickable sample utterance or prefilled fallback button used in demos or browser-unsupported setups **must** carry the exact visible label:
  > **`"Sample input — not live speech"`**
  Never present simulated transcripts or synthetic test data as live speech recognition or real worker earnings.

---

## 8. Complete UI/Data & Voice State Matrix

### 8.1 UI & Data State Matrix (All 11 Required States)

| State | Trigger / Entry Condition | Visual UI & Copy Behavior | Audio / TTS Behavior | Ledger & Safety Rules |
|---|---|---|---|---|
| **1. `empty`** | First visit, cleared workspace, or new order with no events yet. | Calm passbook welcome card explaining one immediate action (*"Speak or add your first work batch"*), optional labeled synthetic demo loader (`"Load sample workspace"`), zero fabricated balances (`₹0` only if workspace truly has 0 confirmed records, clearly labeled empty). | Silent on load. Optional tap-to-hear onboarding prompt in chosen language (if not muted). | Zero writes; no fake orders or balances hardcoded. |
| **2. `loading`** | Fetching `/api/orders`, `/api/summary`, `/api/capabilities`, or order details. | Calm structural skeleton matching passbook cards (`aria-busy="true"`), readable `"Loading your passbook..."` status; avoids flashing `₹0` as if confirmed empty before response arrives. | Silent; does not interrupt existing audio unless user stops. | Read-only fetch; navigation away cancels obsolete UI updates. |
| **3. `populated`** | Server returns confirmed orders/events and calculated summaries. | Displays Active-Batch context, large 4-way piece counts, separated Confirmed (`Earned`, `Received`, `Outstanding` / `Advance`) vs Conditional (`Order Expected`, `Rework`, `Unaccounted`) zones, and `Worker-reported` badge. | Silent by default until user triggers **`Replay` / `Speak`** query. | All numbers come strictly from server-derived integer-paise summaries. |
| **4. `invalid`** | Draft/form breaks business rules (`accepted + rework + rejected > delivered`, negative payment, progress `> assigned`, missing rate/qty). | Retains all user inputs; displays localized field-level explanation next to the invalid field + summary alert (`role="alert"` / `aria-invalid="true"`); **`Confirm` disabled/blocked** until corrected. | Spoken clarification asks only for the invalid/uncertain field if inside an active voice session (if not muted). | Server & client block mutation; ledger stays untouched. |
| **5. `confirming`** | Parsed speech or touch/text form produces a reviewable draft (single event or atomic bundle e.g. progress + expense). | Opens `Shared Draft Review` showing source transcript/input, structured fields, calculated preview, missing optional fields (`"Not set"`), and clear **`Confirm` / `Correct` / `Cancel`** buttons (`>= 48px`, spaced apart). Focus moves into dialog. | Optional read-back of exact quantities, unit, rate, date, and rupee amounts (pauses mic; respects Mute/Stop/Replay). | **Zero DB writes before explicit `Confirm`.** Silence, `"maybe"`, timeout, or backdrop click does not confirm. |
| **6. `saving`** | User taps **`Confirm`** or speaks explicit confirmation for the current reviewed draft. | Shows calm saving progress on `Confirm` (`"Saving to passbook..."`), sets `aria-busy="true"`, prevents double-submission taps, keeps draft intact until server responds. | Mic paused; no conflicting read-back triggered while write is in flight. | Sends unique `operation_id` + `order_version` atomically. |
| **7. `saved`** | Server confirms `200/201` persistence of event or atomic bundle. | Marks **`Saved`** only after server confirmation; refreshes authoritative server balances/piece counts; displays accessible status announcement (`role="status"`) with a direct **`Correct`** link. Focus returns safely after dialog closes. | Short spoken confirmation (only if voice session active & not muted). | Confirmed event stored in SQLite; subsequent retry with same `operation_id` returns existing record without duplication. |
| **8. `error`** | Network timeout/loss during save, server `500`, `409` stale version conflict, duplicate-ID payload conflict, or voice provider timeout/429. | Retains entire user draft (never clears input!); displays plain localized cause + recovery actions: **`Retry Save`** (same `operation_id`), **`Review Updated Batch`** (on stale conflict), **`Switch to Touch/Text`**, or **`Cancel`**. | Speaks brief non-technical error hint only during active voice session & when unmuted. | No partial commits; atomic bundle rolls back fully on failure; draft preserved locally until resolved or cancelled. |
| **9. `unsupported`** | Browser lacks `SpeechRecognition` / `MediaRecorder` / selected locale TTS voice, non-HTTPS remote context blocks mic, or optional key unset (`"Voice provider key not set"`). | Honest, non-blocking banner in `Speak` and `Settings` explaining what is unavailable; touch/text structured forms and clearly labeled **`"Sample input — not live speech"`** buttons remain 100% functional. | **Never** silently play an English/wrong-language TTS voice pretending it matches Tamil/Kannada/Hindi; show text with `"Voice playback unavailable in this language"`. | Full ledger, reconciliation, queries, and receipt preview work seamlessly via touch/text. |
| **10. `offline`** | Network disconnected (`offline` event or unreachable API). | Distinct persistent offline badge (*"Offline — cannot sync with passbook server"*). Allows reading cached shell/last synced summary clearly marked stale/cached; blocks pretending server saves succeeded; exposes local pending queue (`Pending input — not saved earnings`) if consented audio capture is available. | Discloses offline limit clearly; if local playback of queued audio is supported, plays only on user tap. | Queued recordings/drafts remain local pending input — **never counted in Earned, Received, or Outstanding**. Reconnect requires fresh draft review before `Saving`. |
| **11. `muted`** | User toggles **`Mute`** (or hits **`Stop`**; recommended privacy default for passive browsing on shared devices). | Visible `"Audio muted"` indicator with single-tap **`Unmute`** toggle (`>= 48px`) in `Speak` / `Settings` / review bar; all transcripts, read-back text, alerts, and summaries remain prominently rendered visually. | All automatic/session `SpeechSynthesis` playback suppressed cleanly (also avoids unnecessary mic-pause churn). | Visual confirmation and transactional state behavior remain completely unchanged. |

### 8.2 Voice State-Machine Flow & All 11 Transitions

```mermaid
flowchart TD
    Idle["Idle"] -->|"Tap Speak (supported)"| Listening["Permission / Listening"]
    Idle -->|"Capability missing or no HTTPS"| Unsupported["Unsupported"]
    Idle -->|"Offline + consented queue"| Queued["Offline queued"]

    Listening -->|"Utterance ended / Stop"| Understanding["Understanding (Transcribing)"]
    Listening -->|"Mic denied / timeout / no speech"| Error["Error"]
    Listening -->|"Network lost + queue consented"| Queued["Offline queued (OfflineQueued)"]
    Listening -->|"Cancel or navigate away"| Cancelled["Cancelled"]

    Understanding -->|"Complete valid mutation draft"| Confirming["Confirming"]
    Understanding -->|"Balance / summary query"| Idle
    Understanding -->|"Ambiguous batch or missing/uncertain field"| Clarifying["Clarifying"]
    Understanding -->|"Parse fail / invalid input / timeout"| Error
    Understanding -->|"Cancel"| Cancelled

    Clarifying -->|"User speaks follow-up"| Listening
    Clarifying -->|"User taps choice / after 2 failed tries"| Confirming
    Clarifying -->|"Cancel"| Cancelled

    Confirming -->|"Explicit Confirm (tap or clear assent)"| Saving["Saving"]
    Confirming -->|"Self-correction or tap Correct"| Confirming
    Confirming -->|"Re-dictate correction"| Listening
    Confirming -->|"Silence / maybe / timeout"| Confirming
    Confirming -->|"Cancel"| Cancelled

    Saving -->|"Server 200/201 confirmed"| Saved["Saved"]
    Saving -->|"Network / 409 conflict / validation error"| Error

    Saved -->|"Acknowledge / auto-settle"| Idle
    Error -->|"Retry voice"| Listening
    Error -->|"Edit manually"| Confirming
    Error -->|"Dismiss"| Idle
    Cancelled -->|"Cleanup complete"| Idle
    Queued -->|"Reconnect + user triggers review (upload adapter)"| Understanding
    Queued -->|"Reconnect + manual transcript / re-dictate"| Confirming
    Queued -->|"User deletes queued item"| Idle
    Unsupported -->|"User switches to structured touch/text or labeled sample"| Confirming
    Unsupported -->|"User dismisses or changes settings"| Idle
```

*(Note: `Understanding` is the canonical state identifier in `architecture.md`/`DECISIONS.md` and displays UI copy `"Understanding what you said..."`; `Offline queued` maps to API/enum token `OfflineQueued`.)*

#### Detailed Voice State Transition Matrix (All 11 States)

| Voice State | Entry Triggers | Visual & Spoken Cue | Valid Transitions Out | Safety & Cleanup Invariants |
|---|---|---|---|---|
| **1. `Idle`** | Initial app state, after `Saved`, after `Cancelled`, after read-only query response (`query_balance` / `query_summary`). | Ready `Speak` button (`>= 56px` on `Speak` view), current active batch badge, no active waveform. | `-> Permission/Listening` (tap Speak); `-> Unsupported` (no mic/API/HTTPS); `-> Offline queued` (offline + consented capture). | All mic tracks released; stale async session callbacks ignored; active TTS stopped if user taps `Speak`. |
| **2. `Permission/Listening`** | User taps `Speak` (initial turn or clarifying follow-up). | Explicit `"Listening..."` badge, active timer/stop button, subtle waveform **only while actually capturing audio** (static indicator under `prefers-reduced-motion`). | `-> Understanding` (speech end / Stop); `-> Error` (permission denied, no speech, hardware error); `-> Offline queued` (offline capture saved with consent); `-> Cancelled` (user cancels or navigates). | **Push-to-talk default** (never covert/always-on); assign fresh `session_id`; pause if TTS begins; release `MediaStream` tracks immediately on exit. |
| **3. `Understanding`** *(UI: `"Understanding..."`)* | Audio/speech buffer ends or user reviews a queued recording when online. | `"Understanding what you said..."` indicator with transcript preview as available + `Cancel` button. | `-> Confirming` (valid draft extracted); `-> Idle` (read-only query answered from server summary, spoken if unmuted); `-> Clarifying` (ambiguous batch, missing critical fields, uncertain numbers); `-> Error` (timeout, noise-only, unsupported intent); `-> Cancelled`. | Never mutates ledger; validates against active `session_id` (ignores obsolete callbacks); LLM output (if used) treated as untrusted schema input without SQL/arithmetic privileges. |
| **4. `Clarifying`** | Missing critical field (rate, quantity), uncertain number (`"18 or 80?"`), or multiple open orders match utterance (`"Aaj 20 complete ki"`). | Preserves already-extracted fields visually; asks **one narrow question**; shows large tap chips (e.g., open order buttons, `"Not set"` for unknown payment date). **After 2 failed attempts:** automatically switches focus to visual choice pills + touch/text form + `Cancel`. | `-> Permission/Listening` (spoken answer); `-> Confirming` (field resolved via voice or tap); `-> Cancelled` (user cancels). | Never guesses a batch silently; never loses previously captured fields in the draft. |
| **5. `Confirming`** | Structured draft ready (including atomic bundles like progress + expense) or user triggers `Correct`. | Unified `Shared Draft Review` card showing exact quantities, unit, rate, resolved IST date, and rupee preview + **`Confirm` / `Correct` / `Cancel`**. Reads back critical figures when unmuted. | `-> Saving` (explicit tap `Confirm` or unambiguous spoken assent matching current draft); `-> Confirming` (spoken self-correction `"100 nahi, 120"` replaces field & refreshes read-back); `-> Permission/Listening` (re-dictate); `-> Cancelled` (tap/say `Cancel`). | **Mic paused during TTS read-back.** Silence, timeout, `"maybe"`, or unrelated utterance **never** confirms or silently replaces the draft. |
| **6. `Saving`** | Explicit confirmation received inside `Confirming`. | `Confirm` disabled (`aria-busy`), `"Saving..."` indicator, no duplicate taps allowed. | `-> Saved` (server HTTP 2xx); `-> Error` (network drop, `409` stale version, validation failure). | Submits client `operation_id` + `order_version`; atomic server transaction commits all bundle items or none. |
| **7. `Saved`** | Server confirms persistence of event/bundle. | Green/teal confirmed banner (`"Saved to passbook"`) with server-updated balance/counts + accessible **`Correct`** pathway; spoken confirmation if unmuted. | `-> Idle` (user dismisses, taps `Speak` for next turn, or navigates). | Marked `Saved` **only after** server response; never falsely triggered while offline. |
| **8. `Error`** | Mic permission denied, no speech detected, noise failure, network/API failure, stale version (`409`), provider timeout. | Plain localized explanation + retained draft + contextual buttons (`Retry Speak`, `Edit Manually`, `Retry Save` with same `operation_id`, `Cancel`). | `-> Permission/Listening` (retry voice); `-> Confirming` (switch to touch/text edit or retry save); `-> Idle` (dismiss). | Releases mic tracks; retains draft and `operation_id` on save failures so retries cannot double-count. |
| **9. `Cancelled`** | User taps `Cancel`, presses `Escape`, says `"Cancel"`, or switches primary route mid-draft. | Brief `"Cancelled — nothing saved"` status (`role="status"`), draft cleared safely after confirmation. | `-> Idle` (automatic settle). | Stops recognition & TTS immediately, releases mic tracks, invalidates `session_id`, guarantees zero DB writes. |
| **10. `Offline queued`** | User speaks/captures while offline (only when recorder supported and user consents to local audio/draft storage). | Queued card in `Speak` / `Settings` stamped **`Pending input — not saved earnings`** with queue ID, locale, batch context, IST timestamp, and actions (`Play`, `Retry` when online, `Enter/Correct text`, `Delete`). | `-> Transcribing/Understanding` (online + upload-capable adapter triggered by user); `-> Confirming` (manual transcript / re-dictation); `-> Idle` (user deletes item). | **Browser live `SpeechRecognition` is NOT a generic blob transcriber:** if no upload STT adapter is configured, honestly offer local audio playback + manual text entry or re-dictation when online rather than faking offline transcription. Never auto-saves on reconnect without fresh `Confirming` review. |
| **11. `Unsupported`** | Browser lacks `SpeechRecognition` / `MediaRecorder`, insecure non-HTTPS origin blocks mic, or optional STT/LLM keys unset. | Honest status badge (*"Live voice unsupported in this browser — use text entry or sample input"* / *"Voice provider key not set"*); touch/text workflow + labeled **`"Sample input — not live speech"`** buttons stay accessible. | `-> Confirming` (user enters via structured touch/text form or labeled sample); `-> Idle` (user switches screen/settings). | Never crashes, blocks startup, or hides core ledger actions behind missing speech APIs. |

---

## 9. Remaining Design Validation Gates (Implementation & QA Backlog)

Every item below remains **PENDING / NOT RUN** at baseline sign-off and must be verified with recorded evidence before claiming validation:

1. **Contrast Measurement (`UNVERIFIED`):** Run automated + manual contrast checks on rendered warm-light tokens (`--kg-*`) across all buttons, badges, conditional cards, and focus rings in Phase 3/6.
2. **Native-Script Typography & Reflow (`NOT RUN`):** Inspect rendered screenshots at `320px` (200% zoom), `360px`, `390px`, `768px`, and `>= 1024px` desktop widths with Hindi and Tamil/Kannada strings to confirm zero horizontal scroll, zero clipping, and clear keyboard/bottom-bar clearance.
3. **Accessibility Audit (`NOT RUN`):** Execute manual keyboard traversal, modal focus-return verification, `prefers-reduced-motion` toggle verification, and manual screen-reader testing (separate from automated axe/Lighthouse scans).
4. **Language & Speaker Review (`PENDING`):** Review localized strings, unit terms, and spoken read-backs with real speakers for Hindi/Hinglish and the chosen second language (Tamil or Kannada), then test live noisy microphone input in Phases 4–6.
5. **Field Usability (`UNVALIDATED`):** Worker interviews, paper-vs-voice timing comparisons, and pilot usability metrics remain post-hackathon research goals — never represent desk research or hackathon testing as real worker validation.
