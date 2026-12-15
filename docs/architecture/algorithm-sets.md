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
A test runs every algorithm through cubing.js and checks it solves its case, up to a last turn of the U face.\
The case picture is the last layer drawn by the app from that state, as the scramble preview is.

## Why

No site states a licence for its algorithm lists: SpeedCubeDB, AlgDb and J Perm included.

- Copying a site's list: its selection and pictures may be protected, and the app would depend on its terms.
- A move sequence alone is a method, and the common ones are shared knowledge: writing the set here, one or two common algorithms per case, takes nothing from any one source.
- The cubing.js check makes a wrong algorithm a failing test, not a learner's bad habit.

## Revisit if

- A source publishes its algorithms under an open licence, with more cases than this app holds.
- The user wants their own algorithm for a case: it goes through the same check.
