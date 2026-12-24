---
name: scramble-generator
description: "Random-state scrambles from cubing.js, loaded on first use and run in a worker."
related:
  - timing-source.md
  - ../roadmap/2-local-timer.md
  - ../roadmap/7-v1-release.md
---

# Scramble generator

Scrambles come from cubing.js (`randomScrambleForEvent('333')`): random-state, as in WCA competitions.\
The library is loaded on first use and solves in a web worker, so the page never freezes.\
The next scramble is prepared while the current one is solved.

cubing.js is under MPL-2.0 or GPL-3.0-or-later, both compatible with the AGPL of this project.

## Angular build

cubing.js finds its worker through its "esbuild workaround", which `setSearchDebug` puts first.\
The worker chunk then imports `main.js`, so the entry point is `src/boot.ts`: it loads `main.ts`, owned by the base, only when a `document` exists.

## Why

A random-state scramble gives every cube state the same chance, which a random sequence of moves does not.

- A random-move generator (25 moves, no face twice in a row): a few lines, but biased states, and not what competitions use.
- Generating scrambles on the API: no offline solves, and a server call before each solve.

## Revisit if

- The stage 7 PWA must work offline from a cold start: its service worker must then precache the cubing.js chunks and the worker.
- The lazy chunks (about 1 MB) prove too slow to load on a phone.
- A cubing.js or Angular update breaks the worker: check for `document is not defined` or an HTML response for a `.js` file in the console.
