---
name: operate
description: "Daily commands for the deploy agent: log, dry run, dumps, retry, stop."
related:
  - server-install.md
  - roll-back.md
---

# Operate

A failed release is not retried: the next release replaces it.\
A failed secret check or dump leaves the repository and the stack as they were.

| Task                        | Command                                                         |
|-----------------------------|-----------------------------------------------------------------|
| Read the log                | `tail ~/Library/Logs/rubiks-companion.deploy.log`               |
| See the decision, no change | `DRY_RUN=1 bash docker/deploy/pull-deploy.sh`                   |
| Test the Telegram messages  | `DEMO=1 bash docker/deploy/pull-deploy.sh`                      |
| List the dumps              | `ls ~/Server/backups/rubiks-companion`                          |
| Retry a failed release      | `rm ~/.local/state/rubiks-companion-deploy/failed`              |
| Run now                     | `launchctl kickstart gui/$(id -u)/rubiks-companion.deploy`      |
| Stop                        | `launchctl bootout gui/$(id -u)/rubiks-companion.deploy`        |

For the preprod, add `-preprod` after `rubiks-companion` in each command, and run the dry run with `DEPLOY_TARGET=preprod`.
