---
name: local-first-sync
description: "Solves are written on the device first, then synced to the API."
related:
  - ../roadmap/2-local-timer.md
  - ../roadmap/3-sync.md
---

# Local-first sync

1. A solve is written to IndexedDB on the device, with an id (UUID) generated there.
2. The app sends the solves not yet acknowledged to the API, whenever it is online.
3. The API stores a solve once: sending the same id again changes nothing.
4. On start and on reconnection, the app fetches the solves recorded on other devices since its last sync.

A solve never changes once recorded, except its penalty and its deletion.\
The last write of a penalty or a deletion wins.

## Why

Solves are timed anywhere, often without network, and the timer must never wait for the server.\
Since solves are almost immutable, conflicts are rare and need no merge logic.

- Server first, the app calling the API on each solve: a lost network means a lost solve.
- One device only, no sync: the history would differ between the phone and the computer.

## Revisit if

- Solves become editable in other ways, such as notes or a corrected scramble: concurrent edits would then need a real merge.
