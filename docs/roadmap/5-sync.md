---
name: 5-sync
description: "The solves API and automatic sync between devices."
related:
  - 4-trainer.md
  - 6-progress-views.md
  - ../architecture/local-first-sync.md
---

# Stage 5: sync

## Scope

- Accounts, sign-up and login come from the base, already in place: see `docs/base/options.md`.
- The solves on a device join the account that logs in: until then, every account of a browser shares them.
- API resources for solves, each owned by a user.
- Sync as described in the local-first note: push pending solves, pull the others, no duplicates.

## Done when

A solve made on the phone shows on the computer, and a solve made offline syncs once the network is back.
