# KaamGawah — Bolti Passbook: Accessibility & UI Quality Audit

**Release-Candidate Revision Audited:** `1074b93` (`main`)  
**Standard Targeted:** WCAG 2.2 AA (`4.5:1` normal text, `3:1` large text / UI focus / boundaries), `>= 48px` touch targets, `320px–1280px` & `200%` text-scale reflow, reduced-motion, keyboard-only modal management, native Indic rendering (`en-IN`, `hi-IN`, `ta-IN`).

> **Verification Boundary:** All automated contrast, geometry, focus-trap, focus-restore, sticky-topbar non-obscuration, DOM ARIA landmark, reduced-motion, and multi-viewport reflow assertions below were verified in headless Playwright Chromium. **Live Android TalkBack and Windows NVDA manual screen-reader navigation sessions were `NOT RUN` and remain a documented release gap.**

---

## 1. Defects Identified & Fixed in `M6`

| Area | Defect Observed in Pre-QA Audit | Root-Cause Fix Applied | Verification |
|---|---|---|---|
| **Modal Keyboard Focus Trap & Restore** | `SharedDraftReview`, `BatchSwitcherModal`, and `ReceiptPreviewModal` set initial focus only; `Tab`/`Shift+Tab` could leave dialogs and closing did not restore trigger focus; background `.kg-rail`/`.kg-topbar` stayed reachable. | Added [useModalFocus.ts](../../frontend/src/utils/useModalFocus.ts) (`Tab`/`Shift+Tab` wrap, `Escape`, focus capture & `requestAnimationFrame` restore on close); hoisted `BatchSwitcherModal`/`SharedDraftReview` outside `<AppShell>` in [App.tsx](../../frontend/src/app/App.tsx) and applied `aria-hidden`/`inert` on `.kg-shell` while open; moved focus to dialog on `SharedDraftReview` step switch & first `[aria-invalid="true"]` field on validation failure. | Verified in `phase6_qa_e2e.py` (`18` forward Tabs + `Shift+Tab`, `.kg-shell[aria-hidden="true"]`, `Escape` focus restore to `"Create your first work batch"` button). |
| **Sticky Topbar Focus Obscuration** | `html { scroll-padding-top: 6rem; }` (`96px`) was smaller than the wrapped 2-row mobile/tablet `.kg-topbar` (`>= 137px`). | Raised `--kg-topbar-clearance` to `10.5rem` in [tokens.css](../../frontend/src/styles/tokens.css) and applied `scroll-padding-top/bottom` + `scroll-margin-top/bottom` on focusable elements in [app.css](../../frontend/src/styles/app.css). | Verified in `phase6_qa_e2e.py` at `360px`: focusing main `"Add Progress + Expense"` button keeps `aRect.top >= hdrRect.bottom - 2`. |
| **Tap Targets (`.kg-lang-btn`)** | Header/rail language buttons lacked `min-width: var(--kg-tap-min)`. | Added `min-width: var(--kg-tap-min)` in [app.css](../../frontend/src/styles/app.css). | `phase6_qa_e2e.py` checked every visible `button, nav a, .kg-lang-btn` at `360px` (`height >= 47.5px` and `width >= 47.5px`). |
| **Persistent Live Regions & Landmark Naming** | `.kg-saved-banner` only rendered on `/` & `/work` (silent on `/earnings` & `/settings`) and mounted conditionally; 6 `role="region"` containers lacked `aria-label`. | Hoisted `.kg-saved-banner` into a persistent `<div role="status" aria-live="polite" aria-atomic="true">` inside [App.tsx](../../frontend/src/app/App.tsx) (also surfacing `POSSIBLE_DUPLICATE_PAYMENT` warnings cleanly); added explicit `aria-label` or `role="status"` to all regions across [VoiceCapturePanel.tsx](../../frontend/src/components/VoiceCapturePanel.tsx), [PendingQueuePanel.tsx](../../frontend/src/components/PendingQueuePanel.tsx), [SettingsScreen.tsx](../../frontend/src/screens/SettingsScreen.tsx), [SpeakHomeScreen.tsx](../../frontend/src/screens/SpeakHomeScreen.tsx). | `phase6_qa_e2e.py` verified `unnamed_regions === 0`. |
| **Stale Phase Text & Untranslated Strings** | Residual `"arrives in Phase 4"` / `"in M1"` text in copy dictionaries + `"Free storage:"`, `"Save voice transcript"`, `"min"` hardcoded in English + dead `PassbookEmptyCard.tsx`. | Updated copy dictionaries ([strings.ts](../../frontend/src/i18n/strings.ts), [passbookCopy.ts](../../frontend/src/i18n/passbookCopy.ts), [SettingsScreen.tsx](../../frontend/src/screens/SettingsScreen.tsx), [SpeakHomeScreen.tsx](../../frontend/src/screens/SpeakHomeScreen.tsx)), localized all 3 labels in [resilienceCopy.ts](../../frontend/src/i18n/resilienceCopy.ts), deleted dead `PassbookEmptyCard.tsx`. | Typecheck + Playwright Hindi/Tamil checks. |
| **Main Bundle Chunk Warning (`578 kB`)** | Vite warned on single `>500 kB` JS bundle chunk. | Split non-home routes & modals via `React.lazy` in [App.tsx](../../frontend/src/app/App.tsx) + Rolldown function `manualChunks` in [vite.config.ts](../../frontend/vite.config.ts). | `vite build` output cleanly split (`233.88 kB` index, `218.25 kB` react, `4.46–44.36 kB` route chunks; **0 warnings**). |

---

## 2. Automated Measurement Summary

| Audit Check | Method | Result | Notes |
|---|---|---|---|
| **Color Contrast (Warm Light `#FAF8F4` / `#FFFFFF` / Deep Teal `#0F5C53`)** | Programmatic luminance ratio audit in M3 + semantic border/icon pairing inspection | `PASS` (`7.12:1`–`15.30:1` primary text; `>= 4.5:1` / `6.42:1+` pills & muted text) | Color is always paired with icons/borders/labels (solid `bg`/`border` confirmed vs dashed conditional). |
| **Responsive Reflow & Long Indic Wrapping (`320px`, `360px`, `390px`, `768px`, `1280px`)** | `smoke_e2e.py`, `phase3_ui_e2e.py`, `phase4_voice_e2e.py`, `phase5_resilience_e2e.py`, `phase6_qa_e2e.py` | `PASS` | `document.documentElement.scrollWidth <= window.innerWidth` across `en-IN`, `hi-IN`, and `ta-IN`. |
| **`200%` Text-Size Zoom** | `html { font-size: 200% }` on `/work` at `360px` (`phase3_ui_e2e.py`) and `ta-IN` `320px` (`phase6_qa_e2e.py`) | `PASS` | Zero horizontal overflow or clipped interactive buttons. |
| **Reduced Motion (`prefers-reduced-motion: reduce`)** | `page.emulate_media(reduced_motion="reduce")` (`phase6_qa_e2e.py`) | `PASS` | `transitionDuration` measured `0s` / `0.00001s` (`<= 0.01ms`). |
| **Manual TalkBack / NVDA Screen-Reader Walkthrough** | Physical Android / Windows desktop screen reader testing | **`NOT RUN`** | Deferred pending device/human accessibility session (`ADR`/Playbook disclosure). |
