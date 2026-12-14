---
name: 3-sync
description: "One account, the solves API and automatic sync between devices."
related:
  - 2-local-timer.md
  - 4-v1-release.md
  - ../architecture/local-first-sync.md
---

# Stage 3: sync

## Scope

- One user, created with a console command: no sign-up page yet.
- Login from the web app.
- API resources for solves, each owned by a user, even with a single user.
- Sync as described in the local-first note: push pending solves, pull the others, no duplicates.

## Done when

A solve made on the phone shows on the computer, and a solve made offline syncs once the network is back.
