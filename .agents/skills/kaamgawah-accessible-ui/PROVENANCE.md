# Provenance and Adaptation Record — `kaamgawah-accessible-ui`

## Upstream Source & Pinned Verification

- **Upstream project:** UI UX Pro Max (`ui-ux-pro-max-skill`)
- **Repository:** https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- **Pinned commit:** `11ca2b3bdd555649f278ee348c32a9302b24dcf1`
- **Reviewed file:** [`.claude/skills/ui-ux-pro-max/SKILL.md`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/11ca2b3bdd555649f278ee348c32a9302b24dcf1/.claude/skills/ui-ux-pro-max/SKILL.md)
  - **SHA-256:** `15729d214b411a3d410aacad357246f882ffd3c5f610f990ca4b4ea5cbed3bf8`
- **Upstream license:** MIT License — `Copyright (c) 2024 Next Level Builder` ([`LICENSE`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/11ca2b3bdd555649f278ee348c32a9302b24dcf1/LICENSE); retained verbatim in [`LICENSE.txt`](./LICENSE.txt))
- **Inspection record:** Downloaded into an isolated research folder and inspected for `KaamGawah_Antigravity_Development_Playbook.md` on 28 November 2026 (IST). Review was scoped to relevant guidance and is not a security certification of the entire upstream repository. No upstream scripts, moving-branch installers, global skill configurations, or application dependencies were bundled or installed.
- **Scope notice:** This attribution and [`LICENSE.txt`](./LICENSE.txt) apply to the upstream material and its adaptation into `SKILL.md`; they do not relicense the user's master handoff or imply upstream endorsement of KaamGawah.

## Project-Specific Adaptations

`SKILL.md` is a concise rewritten adaptation of upstream product-discovery, accessibility-priority, and visual-review guidance tailored specifically for KaamGawah (alongside the project handoff and W3C WCAG guidance). Two local design searches from the upstream skill were inspected and rejected as a validated rural-user design system (one proposed unsuitable glass/finance styling; a narrower retry still retained a marketing layout). Instead, `kaamgawah-accessible-ui` enforces the following project-specific requirements:

1. **Passbook accessibility (worker-centered design & review):**
   - Frames the UI as a calm, mobile-first personal voice passbook that preserves worker-owned records, keeps **Speak** and active batch/order context visible, and uses a short sequence, familiar work terms, large labeled counts, and progressive detail.
   - Separates **earned**, **received**, **outstanding**, and **potential** values through explicit wording and layout (color alone never carries status).
   - Keeps **Confirm / Correct / Cancel** visible and voice-accessible, prohibits save-on-blur for financial values, and requires private financial playback to follow user intent with **Stop / Mute** controls.
   - Targets WCAG 2.2 AA accessibility with readable native-script fonts, generous spacing, ~`48px` touch targets, readable body text, and semantic native controls styled consistently rather than inaccessible imitations.
   - Requires inspection across real mobile and desktop screens, long native-script labels, keyboard navigation, 200% text size, focus visibility, error/empty/loading/offline/muted states, reduced motion, and recording manual screen-reader evidence separately from automated scans.

2. **Contrast verification:**
   - Explicitly prohibits assuming any generated or provisional palette (such as warm off-white, deep teal, forest, and readable ink) is accessible; requires measuring contrast directly and ensures generic aesthetics never override accessibility requirements.

3. **4-tab navigation limit:**
   - Constrains top-level navigation to **four or fewer main destinations** (`Speak`, `Work`, `Earnings`, `Settings`) to keep navigation simple and discoverable rather than dense KPI dashboards or marketing layouts.

*Note on supporting references:* Local Codex UI/UX Design Pro and skill-creator guidance informed structure and review during playbook preparation, and are not runtime dependencies.

## Additional Synthesized Public UI/UX Skill Sources

In addition to the pinned baseline above, the updated `SKILL.md` and the companion global `ui-ux-design-pro` skill synthesize studio craft, layout balance, optical CSS polish, and web-interface audit guidance from four additional public GitHub repositories:

| Repository | Integrated Scope | Upstream Source |
|---|---|---|
| `anthropics/skills` (`skills/frontend-design`) | Anti-cliché studio art direction, `Plan -> Review -> Build -> Critique`, restraint, active-voice writing | `https://github.com/anthropics/skills` |
| `Leonxlnx/taste-skill` (`skills/taste-skill`) | Zero dead whitespace, balanced multi-column desktop proportions, real-browser screenshot gates | `https://github.com/Leonxlnx/taste-skill` |
| `vercel-labs/agent-skills` (`skills/web-design-guidelines`) | Web Interface Guidelines for accessibility, `:focus-visible`, sticky chrome clearance, autofill/form integrity, `tabular-nums` | `https://github.com/vercel-labs/agent-skills` |
| `jakubkrehel/skills` (`better-*`) | Concentric radii, multi-layer elevation, `@media (hover: hover)`, `16px+` mobile inputs, `prefers-reduced-motion`, escalation triggers | `https://github.com/jakubkrehel/skills` |

## Code Accounting Exclusion

This entire skill directory (`.agents/skills/kaamgawah-accessible-ui/`, including `SKILL.md`, `LICENSE.txt`, and `PROVENANCE.md`) consists of adapted developer guidance and third-party open-source compliance documentation. Per `KaamGawah_Antigravity_Development_Playbook.md` (Sections 2 and 4, and Appendix A), this directory is **explicitly excluded from KaamGawah's ~300+ original code line count**.
