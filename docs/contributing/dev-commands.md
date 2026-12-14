---
name: dev-commands
description: "Castor commands for daily work: checks, fixes, dependencies, migrations."
related:
  - ../install/installation.md
---

# Dev commands

```bash
castor                         # list every task
castor ci                      # every CI check, Docker builds included
castor lint --fix              # apply the automatic fixes, then lint
castor backend:composer require foo/bar
castor frontend:pnpm add foo
castor backend:migrate         # apply pending migrations
castor backend:migrate-diff    # generate a migration from entity changes
castor reset                   # wipe the dev database and replay every migration
```
