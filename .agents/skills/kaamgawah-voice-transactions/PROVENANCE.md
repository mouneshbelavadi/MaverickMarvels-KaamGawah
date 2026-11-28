# Provenance — `kaamgawah-voice-transactions`

- **Skill Name:** `kaamgawah-voice-transactions`
- **Status:** Project-authored specifically for **KaamGawah — Bolti Passbook** (materialized 28 November 2026, IST)
- **Upstream External Skill Derivation:** **None.** This skill is **not** derived from, copied from, or exported from any external upstream skill repository.

## Authoritative Sources & Integrity Hashes

1. **Embedded Skill Definition:**
   - Source: `KaamGawah_Antigravity_Development_Playbook.md` (Section 4, lines 210–231; embedded `SKILL.md` lines 213–230)
   - Source File SHA-256: `379358c18481782a1ab8418fb312329978966496ee244d16661ab44d6482d91f`
2. **Project Specification Source:**
   - Source: `KaamGawah_Hackathon_Master_Handoff.md` (also preserved in Playbook Appendix C)
   - Source File SHA-256: `c4c2e7e35f50350de7e660806d8649ee977cde6e776c5ec720faf3e76570854b`
3. **Browser API Documentation References (Playbook Section 3, lines 154–156):**
   - MDN Web Speech API (`SpeechRecognition`): <https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition>
   - MDN MediaDevices (`MediaDevices.getUserMedia()`): <https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia>
   - MDN MediaStream Recording API (`MediaRecorder`): <https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder>

## Playbook Provenance & Adaptation Record

- **Playbook Section 4 (line 183):**
  > Voice and reconciliation modules are project-authored from the handoff and browser documentation, not falsely attributed to an external financial-accuracy skill.
- **Playbook Appendix A — Adaptation Record (lines 569–570):**
  > Additional project-authored voice and ledger modules derive from the handoff; they are not upstream skill exports. The local Codex UI/UX Design Pro and skill-creator guidance also informed structure and review, but are not runtime dependencies.

## License & Upstream Attribution Notes

- Because `kaamgawah-voice-transactions` is project-authored specifically for KaamGawah from the master handoff and MDN Web API documentation, there is **no** external upstream skill commit hash, SHA-256 upstream artifact digest, or third-party upstream license (e.g., MIT or Apache-2.0) governing this skill.
- The local Codex `ui-ux-design-pro` and `create-skill` guidance informed skill structure and review only and are not runtime dependencies or upstream source exports.
- Refer to `KaamGawah_Antigravity_Development_Playbook.md` Appendices A and B for the pinned commits, SHA-256 digests, and full MIT / Apache-2.0 license texts applicable to KaamGawah's separate upstream-adapted skills.

## Original Implementation Code Count Exclusion

- Per Playbook Section 3 (line 93), Section 4 (line 185), and Appendix C (Section 0 & Section 2), this materialized skill directory (`.agents/skills/kaamgawah-voice-transactions/`, including `SKILL.md` and `PROVENANCE.md`) consists of project agent guidance/documentation and is **excluded** from KaamGawah's hackathon requirement of approximately **300+ substantive original implementation code lines** (which excludes skills, dependencies, generated files, and boilerplate padding).
