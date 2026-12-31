---
name: cstimer-format
description: "What a csTimer export holds, and how its sessions and solves map to this app's."
related:
  - scramble-preview.md
  - ../roadmap/3-events.md
---

# csTimer export format

A csTimer export is one JSON object: `session1` to `sessionN`, plus `properties`.

## Sessions

`properties.sessionData` (an object, or the same as a JSON string) holds one entry per session number:

- `name`: the user's name for it, often their cube ("GAN 356 I3").
- `opt.scrType`: the scramble type, absent for the 3x3x3: `222so`, `444wca`, `pyrso`, `mgmp`, and so on.
  Trainer types such as `pll` and `oll` are not WCA events.
- `stat` and `date`: csTimer's own counts and dates, recomputed here rather than trusted.

## Solves

Each `sessionN` is a list of solves, each one an array:

| Index | Content |
|---|---|
| 0 | `[penalty, time]` in milliseconds: penalty `0`, `2000` for a `+2`, `-1` for a `DNF` |
| 1 | The scramble, as text: several lines for the megaminx |
| 2 | The user's comment, often empty |
| 3 | The date, in Unix seconds |
| 4 | Optional, from a smart cube: the moves as one string, each move with its time in milliseconds (`L@0 R'@18`) |

## Import rules

- Each scramble goes through the same notation check as a typed one, so the file's text is never stored as is.
  A scramble the check refuses is dropped, and its solve kept without one: the time history matters more.
- A session whose scramble type has no WCA event is offered as a 3x3x3 session, left out by default.
- Each csTimer session goes to a cube of the same puzzle, by default the cube of the same name, else a new one.
  The user names the new cube, after the session by default: sessions given the same name share one cube.
- A solve already held, same event, date and time, is skipped: importing a file twice adds nothing.
- A solve's id and date come from csTimer's date, so imported solves sort with those timed in the app.
- The comment and the smart cube's moves are not imported: a solve has no field for them yet.
