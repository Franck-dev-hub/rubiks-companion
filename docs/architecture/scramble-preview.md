---
name: scramble-preview
description: "The flat net cubing.js ships for each puzzle, recoloured from the scramble in the cube's own colours."
related:
  - scramble-generator.md
  - theme.md
  - ../roadmap/3-events.md
---

# Scramble preview

The app recolours the flat net cubing.js ships for each puzzle, from the puzzle state of the scramble.\
Each face takes the cube's own colours, or the theme's sticker colours when the user kept the standard ones.\
A tap shows it large, in 2D or, for a 3x3x3, in 3D: the choice is the one of the smart cube's view.\
The clock has none: its net shows hands, not faces.

How a sticker gets its colour, in `scramble-net.ts`:

- The solved net names each sticker by its piece slot and orientation, and fills it with its face's colour.
- After the scramble, a slot holds another piece, twisted: the sticker shows that piece's solved sticker, turned back by the twist.
- A square-1 slot holds the shapes of both a corner and an edge: the shapes its piece does not cover are left out, so each piece keeps its true shape.

## Why

The user picks the colour of each face, and the preview must look like the cube in hand.

- cubing.js `twisty-player`: a ready 3D and 2D view, but it takes no colour scheme of the user's, and it weighs on the first screen.
- Drawing each net by hand: one drawing per puzzle to keep, when cubing.js already has them all.
- No preview: the scramble text alone, harder to check before a solve.

## Revisit if

- A cubing.js release lets `twisty-player` take a colour per face.
- A cubing.js release changes its net's sticker names or default fills: the tests of `scramble-net.ts` catch it.
- The clock needs a preview: draw its dials from the pattern.
