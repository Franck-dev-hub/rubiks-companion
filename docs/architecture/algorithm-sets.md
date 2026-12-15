---
name: algorithm-sets
description: "The trainer's OLL and PLL cases and algorithms, written for this app and checked by cubing.js."
related:
  - spaced-repetition.md
  - scramble-preview.md
  - ../roadmap/4-trainer.md
---

# Algorithm sets

Each set (2-look OLL, 2-look PLL, OLL, PLL) is data in the app: its cases, each with one or more algorithms.\
A case is named by its usual name (T-perm, OLL 21) and defined by the last layer state it solves.\
Each set names the methods it serves (CFOP, ZZ, Roux) and its level, from beginner to expert: the library filters by method and shows the level, so a newcomer sees where to start.\
A case keeps one id in every set it belongs to: the T-perm of 2-look PLL and of PLL is one case, with one box.\
A test runs every algorithm through cubing.js: it leaves the first two layers solved, the 21 PLL cases differ, and each OLL case orients what its name says.\
The names of mirror cases (Ua and Ub, Ja and Jb) are not checked by the test: a case's picture comes from its algorithm, so the picture is always right.\
The case picture is the last layer drawn by the app from that state, as the scramble preview is.

## Why

No site states a licence for its algorithm lists: SpeedCubeDB, AlgDb and J Perm included.

- Copying a site's list: its selection and pictures may be protected, and the app would depend on its terms.
- A move sequence alone is a method, and the common ones are shared knowledge: writing the set here, one or two common algorithms per case, takes nothing from any one source.
- The cubing.js check makes a wrong algorithm a failing test, not a learner's bad habit.

## Revisit if

- A source publishes its algorithms under an open licence, with more cases than this app holds.
- The user wants their own algorithm for a case: it goes through the same check.
