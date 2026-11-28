---
name: kaamgawah-keyless-docker
description: Build and verify KaamGawah one-command startup, routing and SQLite persistence without secrets. Use for Docker or startup-affecting changes.
---

Use root docker-compose.yml, overriding upstream filename preferences. Prefer one app: Node builds React; Python serves UI/API. Map 3000:8000, bind 0.0.0.0 and avoid competing default Compose files.

Pin versions, use multi-stage builds and non-root runtime. Exclude secrets, local databases/audio and development artifacts. Retain necessary distributed licenses. Public dependency installs require no registry token.

No mandatory env_file/secret expansion or provider network initialization at boot. Main screen, health and full touch/text ledger work without .env. First-build internet downloads differ from runtime keylessness/offline operation.

Initialize/migrate a writable named SQLite volume without resetting data. Local readiness must not depend on cloud services. SPA deep routes work; API errors stay API errors.

Verify in a clean isolated checkout without credentials. Open UI, check health, save, restart and confirm persistence/fallback. Record results; never delete existing user volumes to pass a test.

Adapted from docker/skills foundations, Compose and build strategies (Apache-2.0); see playbook attribution and modifications.
