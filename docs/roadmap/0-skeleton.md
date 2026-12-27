---
name: 0-skeleton
description: "Docker, CI and tag deploy, an empty API and web app online."
related:
  - 1-cube-connection.md
  - ../deployment/release-flow.md
  - ../architecture/stack.md
---

# Stage 0: skeleton

The infrastructure of card-vault, without what this project does not need yet.

## Scope

- Symfony with API Platform and Doctrine, a `/health` route.
- Angular, one empty page.
- Dev stack in Docker: Caddy, FrankenPHP, Angular dev server, PostgreSQL.
- Castor tasks for setup, lint, tests and CI.
- GitHub Actions: checks on each pull request, images on each rc tag, `:prod` on each final tag.
- Pull deploy agent for the server, as for card-vault.

## Done when

- `castor ci:all` passes.
- A tag `v0.1.0-rc.1`, then `v0.1.0`, puts the empty app online.
