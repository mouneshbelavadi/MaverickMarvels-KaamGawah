---
name: kaamgawah-accessible-ui
description: Design and review KaamGawah's mobile voice passbook, localized screens and accessible review flows. Use for product UI changes, not backend-only work.
---

Read the playbook, the current design system, and the 3 pinned workspace design skills (`ui-ux-pro-max`, `frontend-design`, and `web-design-guidelines`). Preserve working components and worker-owned records.

## Worker Context & Navigation
Before designing, state the worker's immediate task, device/context (budget Android 320px–390px and desktop 1280px–1920px), primary action, and confirmation needs. Keep the interface as calm, legible, and approachable as modern Indian payment passbooks while preserving zero-friction voice guidance (`Tap to Hear Instructions` / one-tap `Speak` / plain-language quick shortcuts). Keep **Speak** and active batch/order context visible, use four or fewer main destinations (`Speak`, `Work`, `Earnings`, `Settings`), and keep an obvious single **Log Out** action accessible in the top bar (plus Switch Person in Account settings).

## Craft, Speaking Work Journal & Multi-Viewport Balance
Apply studio-grade craft without decorative clutter:
- Use semantic Cobalt & Porcelain tokens (`#F5F7FB` canvas, `#FFFFFF` elevated cards, `#0E1A2B` deep cobalt ink Cover, `#2457C5` accessible cobalt primary `#FFFFFF` on `#2457C5` `6.47:1`, `#166534` verified emerald, `#92400E` amber caution, `Plus Jakarta Sans` + bundled offline `Noto Sans` scripts with `tabular-nums` on every rupee and piece count). Never leave raw hex colors, external font CDNs, dark mode, or heavy redundant chrome.
- **Zero dead desktop whitespace (`1280px–1920px`):** Fill workspace width cleanly from the `~208px` navigation rail (`<= 1120px` max readable container) using balanced asymmetric grids (Speak hero + compact context column; Work master-detail journal; Earnings equation strip + side-by-side Costs/Conditional grid) while collapsing cleanly to a single column down to `320px`.
- **Keep Login ultra-short:** Cobalt editorial cover + porcelain entry panel with native language picker, spoken guidance button, Name (`Speak Name`), optional phone/PIN, 1-tap saved profiles, optional default work/rate toggle, and Sample Account—no multi-word placeholder cropping.
- **Autofill-safe numeric PIN & explicit validation:** Use `type="tel"`, `inputMode="numeric"`, `autoComplete="off"`, CSS dot-masking (`-webkit-text-security: disc` on `:not(:placeholder-shown)`), and extract exact server `field_errors` so browser password managers never inject credentials and validation failures explain exactly what to fix.

## Financial Clarity & WCAG 2.2 AA Invariants
- Use semantic tokens, readable offline native-script fonts (`en-IN`, `hi-IN`, `ta-IN`, `te-IN`, `kn-IN`, `ml-IN`), concentric card radii, `>= 48px` touch targets, `@media (hover: hover)` pointer gating, and `16px+` mobile inputs. Measure contrast directly (`>= 4.5:1` text, `>= 3:1` UI borders/icons); never assume generated palettes pass.
- Separate earned, received, outstanding, and potential/conditional values through plain wording, the Earnings Equation Strip, period-filtered standing callouts, dashed border semantics, icons, and layout—never color alone. Keep Confirm/Correct/Cancel visible (`"You said"` separated from `"What we understood"`), prohibit save-on-blur for money, and require explicit user intent for TTS with Stop/Mute controls.
- Inspect real rendered mobile (`320px`–`390px`), tablet (`768px`), and desktop (`1440px`) screenshots, long native-script labels, keyboard navigation + sticky topbar clearance (`2.4.11`), `200%` text size, modal focus trap/Escape/restore, error/empty/offline states, and `prefers-reduced-motion`. Fix usability and layout defects before ornament.

Adapted from the 3 pinned upstream MIT skills (`nextlevelbuilder/ui-ux-pro-max-skill`, `anthropics/skills` (`frontend-design`), `vercel-labs/agent-skills` (`web-design-guidelines`)), the project design brief, and W3C WCAG 2.2 guidance. See `PROVENANCE.md` for attribution and code-accounting exclusion.
