---
name: scramble-preview
description: "The scrambled puzzle drawn by the app from the cubing.js state, in the cube's own colours."
related:
  - scramble-generator.md
  - theme.md
  - ../roadmap/3-events.md
---

# Scramble preview

The app draws the scrambled puzzle itself, as a flat net, from the puzzle state cubing.js computes for the scramble.\
Each face takes the cube's own colours, or the theme's sticker colours when the user kept the standard ones.

## Why

The user picks the colour of each face, and the preview must look like the cube in hand.

- cubing.js `twisty-player`: a ready 3D and 2D view, but it takes no colour scheme of the user's, and it weighs on the first screen.
- No preview: the scramble text alone, harder to check before a solve.

## Revisit if

- A cubing.js release lets `twisty-player` take a colour per face.
- Drawing a puzzle other than the NxN cubes costs more than embedding `twisty-player` for it.
