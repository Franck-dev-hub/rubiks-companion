---
name: dev-commands
description: "Castor commands for daily work: checks, fixes, dependencies, migrations."
related:
  - ../install/installation.md
---

# Dev commands

```bash
castor                         # list every task
castor ci                      # the checks of a push, 2 minutes at most
castor ci:full                 # every test and the image builds, before a release
castor lint:all --fix          # apply the automatic fixes, then lint
castor backend:composer require foo/bar
castor frontend:pnpm add foo
castor backend:migrate         # apply pending migrations
castor backend:migrate-diff    # generate a migration from entity changes
castor tests:e2e               # the Playwright tests, on the running dev stack
castor reset                   # wipe the dev database and replay every migration
```

## Demo data

Solves, cubes and training live in the browser, so the database fixtures never fill them.\
In dev and preprod, Settings, "Demo data" loads a year of history for one of four cubers, from occasional to pro, and removes it.\
A release candidate shows it, a release never does.
