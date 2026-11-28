---
name: kaamgawah-accessible-ui
description: Design and review KaamGawah's mobile voice passbook, localized screens and accessible review flows. Use for product UI changes, not backend-only work.
---

Read the playbook, the current design system, and our global `ui-ux-design-pro` references. Preserve working components and worker-owned records.

## Worker Context & Navigation
Before designing, state the worker's immediate task, device/context (budget Android 320px–390px and desktop 1280px–1920px), primary action, and confirmation needs. Keep the interface as simple and inviting as consumer mobile apps for first-time or non-literate users while preserving zero-friction voice guidance (`Tap to Hear Instructions` / conversational helper bubbles). Keep **Speak** and active batch/order context visible, use four or fewer main destinations (`Speak`, `Work`, `Earnings`, `Settings`), and keep an obvious one-tap **Log Out** action accessible.

## Craft, Anti-Slop & Multi-Viewport Layout Balance
Apply studio-grade craft without decorative clutter:
- Use semantic design tokens (warm cotton-ivory canvas, peacock-emerald primary, multi-layer soft elevation, hairline structure, `tabular-nums` on every rupee and piece count). Never leave raw hex colors, heavy `2px` wireframe box-soup, or generic violet/terracotta AI clichés.
- **Zero dead desktop whitespace (`1280px–1920px`):** Fill workspace width cleanly from the sidebar gutter without cramped centered gaps, and balance two-column Bento splits vertically (e.g., Speak + Quick Entry paired with Active Batch + Pending Audio Queue + Sample Phrases) while collapsing cleanly to a single column down to `320px`.
- **Keep Login ultra-short:** Only language picker, spoken guidance button, Name (`Speak Name`), optional phone/PIN, 1-tap saved profiles, and Sample Account—never crowd login with work/rate preference forms.
- **Autofill-safe numeric PIN & explicit validation:** Use `type="tel"`, `inputMode="numeric"`, `autoComplete="off"`, CSS dot-masking (`-webkit-text-security: disc` on `:not(:placeholder-shown)`), and extract exact server `field_errors` so browser password managers never inject credentials and validation failures explain exactly what to fix.

## Financial Clarity & WCAG 2.2 AA Invariants
- Use semantic tokens, readable native-script fonts (6 Indic/English locales), concentric card radii, `>= 48px` touch targets, `@media (hover: hover)` pointer gating, and `16px+` mobile inputs. Measure contrast directly (`>= 4.5:1` text, `>= 3:1` UI borders/icons); never assume generated palettes pass.
- Separate earned, received, outstanding, and potential/conditional values through wording, dashed border semantics, icons, and layout—never color alone. Keep Confirm/Correct/Cancel visible and voice-accessible; prohibit save-on-blur for money; private financial playback follows explicit user intent with Stop/Mute controls.
- Inspect real rendered mobile (`320px`–`390px`) and desktop (`1280px`, `1920px`) screenshots, long native-script labels (Tamil/Malayalam/Telugu/Kannada/Hindi), keyboard navigation + sticky topbar clearance (`2.4.11`), `200%` text size, modal focus trap/Escape/restore, error/empty/offline states, and `prefers-reduced-motion`. Fix usability and layout defects before ornament.

Adapted from public MIT/open UI/UX skills (`nextlevelbuilder/ui-ux-pro-max-skill`, `anthropics/skills`, `Leonxlnx/taste-skill`, `vercel-labs/agent-skills`, `jakubkrehel/skills`), the handoff, and W3C WCAG 2.2 guidance. See `PROVENANCE.md` for attribution and code-accounting exclusion.
