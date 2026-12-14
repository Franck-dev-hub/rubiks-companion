---
name: 3-events
description: "Every WCA event, the user's cubes, sessions, and csTimer import."
related:
  - 2-local-timer.md
  - 5-sync.md
  - ../product/positioning.md
  - ../product/ux-principles.md
  - ../architecture/theme.md
  - ../architecture/i18n.md
---

# Stage 3: events

The timer covers every WCA event, not only the 3x3x3, and knows which cube each solve was made on.\
It comes before sync, so the API stores the event and the cube from the start.

## Before this stage

The design system and the mockups of each new screen, in light and dark, approved before the screen is coded: see the UX principles.\
Then, on the existing timer page:

- The colour tokens, a light and a dark theme, and the Archivo font served by the app.
- The four languages: British English, French, Spanish and Italian.
- The timer page redone with the design system.

## Scope

- The user's cubes: each one named by the user ("GAN 356 i 3", "MoYu RS3M"), with its puzzle, and marked as a smart cube when it is one.
- The cube in hand and the event picked before solving, the event setting the scramble, both recorded on each solve.
- Sessions inside each cube, named after their goal ("Training", "CFOP", "Test"), picked with the cube, and a solve movable from one session to another.
- An event on each solve, with the WCA event id (`333`, `222`, `pyram`, `sq1`, and so on), and an IndexedDB schema migration for the solves already stored.
- A random-state scramble for each WCA event, from the same cubing.js call.
- The scramble drawn as an image of the puzzle, with cubing.js `twisty-player`.
- The averages each event uses in competition: ao5, or mean of 3 for 6x6x6, 7x7x7 and blindfolded.
- Import of a csTimer export, so a cuber keeps their history.

## Done when

Two 3x3x3 cubes and a pyraminx each hold their own solves and stats, and a csTimer export shows up in them.

## To check first

- The averaging format of each event in the WCA Regulations, article 9b.
- The csTimer export format, and how its sessions map to events.
