# Attribution and Modification Notice — `kaamgawah-keyless-docker`

## Prominent Notice of Modification (Apache License, Version 2.0, §4(b) & §4(c))

**`SKILL.md` in this directory is a modified, concise rewritten adaptation created for the KaamGawah — Bolti Passbook project.** It is not an unmodified copy of the upstream Docker skills repository, nor does this notice relicense KaamGawah's original project materials/handoff or imply endorsement by Docker, Inc.

Pursuant to **Apache License, Version 2.0, Section 4(b) and Section 4(c)**, this notice preserves upstream copyright, attribution, and provenance details and summarizes the KaamGawah-specific changes made to the upstream guidance. The full Apache License 2.0 text (`Copyright 2026 Docker, Inc.`) is retained alongside this file in [`LICENSE.txt`](./LICENSE.txt).

---

## Upstream Provenance

- **Upstream Repository:** [https://github.com/docker/skills](https://github.com/docker/skills)
- **Upstream Copyright & License:** `Copyright 2026 Docker, Inc.` — Apache License, Version 2.0 ([`LICENSE` at pinned commit](https://github.com/docker/skills/blob/19943770ff36bcc38582d7df221e9c3679072705/LICENSE))
- **Pinned Commit:** `19943770ff36bcc38582d7df221e9c3679072705`
- **Inspection Date:** 28 November 2026 (IST), as recorded in `KaamGawah_Antigravity_Development_Playbook.md` (Section 4 & Appendix A)
- **Review Scope:** Review was scoped to the three `SKILL.md` files listed below; it does not constitute a security certification of the entire upstream repository, and no upstream scripts, installers, or runtime packages are bundled here.

### Reviewed Upstream Files and SHA-256 Hashes

1. **`skills/docker-project-foundations/SKILL.md`**
   - Source: [https://github.com/docker/skills/blob/19943770ff36bcc38582d7df221e9c3679072705/skills/docker-project-foundations/SKILL.md](https://github.com/docker/skills/blob/19943770ff36bcc38582d7df221e9c3679072705/skills/docker-project-foundations/SKILL.md)
   - SHA-256: `b405014be9fe2bdc8b697174078aef613644f3266c5a87ac4c729fe514a9c612`
2. **`skills/docker-compose-patterns/SKILL.md`**
   - Source: [https://github.com/docker/skills/blob/19943770ff36bcc38582d7df221e9c3679072705/skills/docker-compose-patterns/SKILL.md](https://github.com/docker/skills/blob/19943770ff36bcc38582d7df221e9c3679072705/skills/docker-compose-patterns/SKILL.md)
   - SHA-256: `2d4288a29773e0b3bf0c5fc4b4c65ebee9fbb47c3d1f20aa2eb857e13b4212f8`
3. **`skills/docker-build-strategies/SKILL.md`**
   - Source: [https://github.com/docker/skills/blob/19943770ff36bcc38582d7df221e9c3679072705/skills/docker-build-strategies/SKILL.md](https://github.com/docker/skills/blob/19943770ff36bcc38582d7df221e9c3679072705/skills/docker-build-strategies/SKILL.md)
   - SHA-256: `4217f5a94c765d2a10897be31699ed5f7c5539d7834d5b8b045ce7ddc9f96131`

---

## Summary of KaamGawah Modifications and Project Overrides

The upstream Docker project foundations, Compose patterns, and build strategy guidance were rewritten and narrowed to enforce KaamGawah's hackathon and runtime rules (no upstream default supersedes supplied project rules):

1. **Mandatory Root `docker-compose.yml`:** Overrides upstream Compose filename preferences (such as `compose.yaml`); requires `docker-compose.yml` at the repository root and avoids competing default Compose files so `docker compose up --build` behaves deterministically.
2. **Single-Container Runtime (No Separate DB Container):** Consolidates the runtime into a single application container built via multi-stage build (Node builds the React UI; Python/FastAPI serves both static UI and API on one origin, mapping host port `3000` to container `8000` and binding `0.0.0.0`), removing unnecessary database containers, Redis, or external services. SQLite persistence uses a writable named volume initialized/migrated without resetting user data.
3. **Keyless Startup Without `.env`:** Prohibits mandatory `env_file`, secret expansion, private registry tokens for public dependency installs, or provider network initialization at boot. The main screen, readiness/health checks, and full touch/text ledger must operate without `.env`, API keys, or AI login (distinguishing first-build internet downloads from runtime keylessness/offline operation).
4. **No Source Bind Mounts for Judging:** Excludes development source bind mounts from the judge/release Compose setup; enforces pinned versions, non-root runtime, `.dockerignore` exclusions (secrets, local databases/audio, dev artifacts), retention of required distributed licenses, SPA deep-route handling with JSON API errors, and clean isolated-checkout verification without credentials.

---

## Exclusion from Original-Code Counts

This packaged skill folder (`.agents/skills/kaamgawah-keyless-docker/SKILL.md`, `LICENSE.txt`, and `NOTICE.md`) and any referenced upstream skill files or scripts are **third-party/adapted skill packaging artifacts and MUST be excluded from KaamGawah's substantive original-code line counts** (per `KaamGawah_Antigravity_Development_Playbook.md` Sections 3, 4, 6 Phase 7, and Appendix A). Upstream repository scripts are not bundled into the application runtime.
