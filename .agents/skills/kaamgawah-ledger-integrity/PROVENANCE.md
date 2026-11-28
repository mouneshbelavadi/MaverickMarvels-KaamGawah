# Provenance: kaamgawah-ledger-integrity

## Authorship and Origin

- **Skill name:** `kaamgawah-ledger-integrity`
- **Authorship:** Project-authored specifically for **KaamGawah — Bolti Passbook** from the project's master handoff.
- **Playbook source:** Materialized verbatim from `KaamGawah_Antigravity_Development_Playbook.md`, Section 4 (`### Skill: kaamgawah-ledger-integrity`, fenced block lines 235–252; skill content lines 236–251), prepared 28 November 2026 (IST).
- **Master handoff reference (Appendix C):**
  - Original filename: `KaamGawah_Hackathon_Master_Handoff.md`
  - Original file SHA-256: `c4c2e7e35f50350de7e660806d8649ee977cde6e776c5ec720faf3e76570854b`

## Non-Derivation and Upstream Attribution Clarifications

- **Not derived from an external financial-accuracy skill:** Per Playbook Section 4 ("Provenance and decisions") and Appendix A ("Adaptation record"), this ledger and reconciliation skill is project-authored from the KaamGawah master handoff and is **not** an upstream skill export, nor is it derived from or falsely attributed to any external financial-accuracy skill.
- **Unrelated upstream repositories in the Playbook:** While the Playbook also documents three upstream open-source repositories reviewed for other skills (`nextlevelbuilder/ui-ux-pro-max-skill` under MIT, `anthropics/skills` `webapp-testing` under Apache-2.0, and `docker/skills` under Apache-2.0), `kaamgawah-ledger-integrity` was not adapted from those upstream repositories. Per Playbook Appendix B, third-party upstream license notices do not relicense the user's master handoff or project-authored modules.
- **Local authoring guidance:** Local Codex `skill-creator` (and `ui-ux-design-pro`) guidance informed general skill structure and review only; neither is a runtime dependency.
- **Authority:** No external skill or upstream default supersedes the supplied hackathon rules.

## Scope and Legal Liability Notice

- This skill governs server-authoritative ledger integrity, exact integer-paise arithmetic, physical quantity conservation, corrections/supersession, idempotency, and verification tests for KaamGawah.
- **Ledger records do not establish legal liability.** Consistent with `SKILL.md` and the master handoff (Appendix C, "The central distinction"), KaamGawah reports worker-owned recorded facts and calculated discrepancies (using neutral explanations such as "according to your records" and "needs clarification"); it is not employer payroll, payment processing, legal adjudication, proof that work occurred, or a guarantee of wage recovery.

## Original-Code Line Count and Packaging Status

- **Excluded from KaamGawah's ~300+ original implementation code line count:** Per Playbook Section 3, Section 4, and Appendix C (Section 2 / 2.1), materialized `.agents/skills/` files are agent guidance and provenance records rather than application implementation code, and must not be counted toward or used to pad KaamGawah's ~300+ lines of substantive original project code.
- **No vendored scripts or global side effects:** This directory contains no vendored third-party scripts, runtime dependencies, or global editor/CLI installations.
