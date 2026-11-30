# Provenance and Adaptation Record — `kaamgawah-accessible-ui`

## Pinned Upstream Design Skills (3 Selected Sources)

All UI/UX redesign decisions in KaamGawah ("Speaking Work Journal") draw strictly from the three pinned upstream skills recorded in `../TOP3-SOURCE-MANIFEST.json`:

| Skill | Upstream Repository | Pinned Commit | License Note | Key Files Inspected (SHA-256) |
|---|---|---|---|---|
| `ui-ux-pro-max` | `https://github.com/nextlevelbuilder/ui-ux-pro-max-skill` | `11ca2b3bdd555649f278ee348c32a9302b24dcf1` | MIT License (`LICENSE.txt` retained verbatim in this directory) | `SKILL.md` (`15729D21...`), `references/pro-rules.md` (`B64961A5...`), `references/quick-reference.md` (`94515B8B...`) |
| `frontend-design` | `https://github.com/anthropics/skills` | `e4bb5d960d87126ff3b3a8af1a104b7db67560ba` | Upstream `LICENSE.txt` included unchanged in `.agents/skills/frontend-design/` | `SKILL.md` (`B8009AE6...`), `LICENSE.txt` (`EB3D7B54...`) |
| `web-design-guidelines` | `https://github.com/vercel-labs/agent-skills` | `5a37a6329fbad3666c3207392a6a7c0110e92efb` | Upstream README declares MIT (original README retained) | `SKILL.md` (`5A9D26E3...`), `references/command.md` (`D9D63639...`) |

- **Scope notice:** This attribution and [`LICENSE.txt`](./LICENSE.txt) apply to the upstream skill materials and their adaptation into `SKILL.md`; they do not imply upstream endorsement of KaamGawah or bundle third-party runtime dependencies or external font CDNs.
- **Offline Typography Attribution:** Display and multilingual script rendering bundle self-hosted MIT/OFL `@fontsource-variable/plus-jakarta-sans` and `@fontsource/noto-sans` (`latin`, `devanagari`, `tamil`, `telugu`, `kannada`, `malayalam`) packages locally via Vite so offline and containerized Docker environments never depend on remote CDNs.

## Project-Specific Adaptations

1. **Cobalt & Porcelain Speaking Work Journal (replaces earlier dark/glass/green drafts):**
   - Frames the UI as a calm, mobile-first personal voice passbook that preserves worker-owned records, keeps **Speak** and active batch/order context visible, and uses plain-language work labels, bundled Indic fonts, and progressive master-detail / equation views.
   - Separates **earned**, **received**, **outstanding**, and **potential** values through explicit wording, an Earnings Equation Strip, period-filtered standing callouts, dashed border semantics, icons, and layout (color alone never carries status).
   - Keeps **Confirm / Correct / Cancel** visible and voice-accessible (`"You said"` separated from `"What we understood"`), prohibits save-on-blur for financial values, and requires private financial playback to follow user intent with **Stop / Mute** controls.
   - Enforces WCAG 2.2 AA contrast verified directly across all 17 foreground/background/border combinations (`>= 4.5:1` text, `>= 3.0:1` UI borders and focus ring), `>= 48px` touch targets, `@media (hover: hover)`, and `16px+` mobile inputs.

2. **4-tab Navigation & Workspace Restraint:**
   - Constrains top-level navigation to **four destinations** (`Speak`, `Work`, `Earnings`, `Settings`) with a single consolidated top-bar **Log Out** control, eliminating duplicate chrome, repetitive badge spam, and exposed internal storage tags (`vN`, Zone numbering).

## Code Accounting Exclusion

This entire skill directory (`.agents/skills/kaamgawah-accessible-ui/`, including `SKILL.md`, `LICENSE.txt`, and `PROVENANCE.md`) and `.agents/skills/{ui-ux-pro-max,frontend-design,web-design-guidelines}` consist of adapted developer guidance and third-party open-source compliance documentation, excluded from KaamGawah's original application line count.
