---
name: stack
description: "Symfony, API Platform and Angular, reused from card-vault."
related:
  - proxy.md
  - ../roadmap/0-skeleton.md
---

# Stack

| Layer      | Tools                                                    |
|------------|----------------------------------------------------------|
| API        | Symfony 8.2, API Platform, Doctrine, FrankenPHP          |
| Web app    | Angular, TypeScript, Vitest, ESLint                      |
| Data       | PostgreSQL in prod, IndexedDB on each device             |
| Hosting    | Docker Compose, Caddy, nginx of the server              |
| Tooling    | Castor, GitHub Actions, Renovate                         |
| PHP checks | PHPUnit, PHPStan, PHP CS Fixer, Rector, Infection        |

The infrastructure, the shell and the design system come from tabularium-starter: see `docs/base/index.md`.\
Every version lives in `.env`: the Dockerfiles, compose files and workflows read it.

## Why

card-vault already runs this stack and its release flow on the same server.\
Reusing it means one way to build, check and deploy for both projects.

- Vue or Nuxt: one more framework to learn, for nothing this app needs. Nuxt's server rendering is useless here.
- A static app without backend: simpler, but no sync between devices and no admin.
- A native Android app: Web Bluetooth in Chrome reaches the cube with the same code as on a computer.

## Revisit if

- The app must run on iPhone: Safari has no Web Bluetooth, so a native shell with a Bluetooth plugin would be needed.
