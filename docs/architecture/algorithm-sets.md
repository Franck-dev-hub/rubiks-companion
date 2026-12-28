---
name: algorithm-sets
description: "The trainer's cases and algorithms, from layer by layer to full CFOP, written for this app and checked by cubing.js."
related:
  - spaced-repetition.md
  - scramble-preview.md
  - ../roadmap/4-trainer.md
---

# Algorithm sets

Each set is data in the app: its cases, each with one or more algorithms.\
A case is named by its usual name (T-perm, OLL 21) and defined by the last layer state it solves.\
Each set names the methods it serves and its level, from beginner to expert: the library filters by method and shows the level, so a newcomer sees where to start.\
A case keeps one id in every set it belongs to: the T-perm of 2-look PLL and of PLL is one case, with one box.\
A test runs every algorithm through cubing.js: it leaves solved what its step has already done, and the 41 F2L, 57 OLL and 21 PLL cases all differ.\
The names of mirror cases (Ua and Ub, Ja and Jb) are not checked by the test: a case's picture comes from its algorithm, so the picture is always right.\
The case picture is drawn by the app from that state: the last layer from above, or the cube from its corner for the first two layers, with the pieces of later steps greyed.

## Methods

A method is a way to solve at one level, so CFOP is two methods.

| Method | Sets |
|---|---|
| Layer by layer (`lbl`) | Cross, first layer, second layer, yellow cross, yellow edges, yellow corners placed, yellow corners turned |
| CFOP in 4 steps (`cfop-4look`) | Cross, F2L, 2-look OLL, 2-look PLL |
| CFOP in 2 steps (`cfop`) | Cross, F2L, OLL, PLL |
| ZZ (`zz`) | 2-look PLL, PLL |
| Roux (`roux`) | None yet |

The sets of a method are listed in the order of a solve, and numbered once a method is chosen, but for ZZ and Roux, which hold only a part of one.
A step of layer by layer also says what is done already and what to look for.

A case starts from a solved cube, so it always ends on one: a beginner would take the yellow cross for the end of the solve.
The picture and the 3D cube grey what a step of layer by layer leaves for later.

## Cross

The white cross is solved by looking, not by an algorithm, so its cases are numbers of moves, from 1 to 7.
Each drill draws a new cross of that length: the user plans it, solves it, then sees one of the shortest solutions.
`cross-solver.ts` lists every cross once, about 190,000, in under a tenth of a second: no server and no file to load.
Crosses of 8 moves are left out: only 102 exist.
Each length has its own target time, since a long cross is slower than a short one.

## Why

No site states a licence for its algorithm lists: SpeedCubeDB, AlgDb and J Perm included.

- Copying a site's list: its selection and pictures may be protected, and the app would depend on its terms.
- A move sequence alone is a method, and the common ones are shared knowledge: writing the set here, one or two common algorithms per case, takes nothing from any one source.
- The cubing.js check makes a wrong algorithm a failing test, not a learner's bad habit.

## Revisit if

- A source publishes its algorithms under an open licence, with more cases than this app holds.
- The user wants their own algorithm for a case: it goes through the same check.
