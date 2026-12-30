---
name: 8-learning-path
description: "Tell the learner what to learn next, from their own solves and training."
related:
  - 1-cube-connection.md
  - 4-trainer.md
  - 7-v1-release.md
  - ../product/positioning.md
---

# Stage 8: learning path

The app suggests what to learn next, ranked by the time it would save.\
Example: "these 6 OLL cases cost you 0.8 seconds per solve, learn them next".

## Scope

- With a smart cube: each solve split into cross, F2L, OLL and PLL, the case of each step found, and the time lost per case.
- Without a smart cube: suggestions from the trainer data only, and from the user's average of 12.
- A path of time steps, not of levels: solving alone, 3:00, 2:00, then every 15 seconds to 1:00, every 5 to 20 seconds, 17, 15, 13, 12, 11, 10, then every second.
  The current average of 12 says which step the user is at, and each step names the one thing to work on.
  The 3x3x3 comes first, the other puzzles get their own steps later.
- From zero: step by step lessons, explained and animated, for a learner who has never solved a cube (the beginner method), before any algorithm set.
  The cross and the first two layers are understood, not learnt by heart: they need lessons before drills.
- Each suggestion opens the trainer on its cases.

## Done when

A smart cube user sees which cases to learn next and why, and a manual user sees what to train next.

## To check first

- Case detection from the moves: cubing.js can tell the cube state after each move, the rest is to write.
