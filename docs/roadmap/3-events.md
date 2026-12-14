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
  - ../architecture/scramble-preview.md
  - ../architecture/cstimer-format.md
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
- A cube's look: an icon of 9 squares painted by the user, and the colour of each face, standard by default.
  A colour is picked from the palette or typed as hex or RGB.
  Every puzzle has its faces: 6 for the NxN cubes, skewb and square-1, 4 for the pyraminx, 12 for the megaminx, and the 2 sides of the clock.
- The cube in hand and the event picked before solving, the event setting the scramble, both recorded on each solve.
- Sessions inside each cube, named after their goal ("Training", "CFOP", "Test"), picked with the cube, and a solve movable from one session to another.
  A cube may have no session left: its next solve opens a default one.
- An event on each solve, with the WCA event id (`333`, `222`, `pyram`, `sq1`, and so on), and an IndexedDB schema migration for the solves already stored.
- A random-state scramble for each WCA event, from the same cubing.js call.
- Three scramble modes in the settings: generated, typed by the user, or none for a plain timer.
- The scramble drawn as an image of the puzzle, in the cube's own colours: see the scramble preview note.
  A tap on it shows it large, over the timer, to check the scramble before a solve. A tap or Escape closes it.
- Inspection with or without its countdown: without it, as in competition, only the calls at 8 and 12 seconds show.
- The average each event is ranked on (WCA Regulations 9b): mean of 3 for 6x6x6, 7x7x7, 4x4x4 and 5x5x5 blindfolded, ao5 for the others, 3x3x3 blindfolded included.
- Fewest moves and multi-blind left out: their result is a move count or a score, not a time.
- The last 3 solves under the timer, each with `+2`, `DNF` and a menu to see its scramble, move or delete it.
- The whole session in a history sheet, grouped by day, with a column of dates to jump through once it spans 3 days.
- A deleted solve or session comes back with "Undo", a deleted cube only after a confirmation.
- Import of a csTimer export, so a cuber keeps their history.

## Done when

Two 3x3x3 cubes and a pyraminx each hold their own solves and stats, and a csTimer export shows up in them.

## To check first

- Drawing the scramble preview from the cubing.js puzzle state, for the puzzles other than the NxN cubes.
