---
name: spaced-repetition
description: "Leitner boxes decide when a trainer case comes back, from its time and its failures."
related:
  - algorithm-sets.md
  - ../roadmap/4-trainer.md
  - ../roadmap/8-learning-path.md
---

# Spaced repetition

Each case of a set sits in one of five Leitner boxes, per user.

| Box | Back after | State shown |
|---|---|---|
| 0 | the same session | new, never drilled |
| 1 | 1 day | learning |
| 2 | 3 days | learning |
| 3 | 7 days | known |
| 4 | 21 days | known |

- An attempt solved under the case's target time moves it up one box.
- A failed attempt, or one over the target, sends it back to box 1.
- The target is the user's own average on the set, so it follows their progress.
- A session shows the cases due first, then the new ones.

## Why

- SM-2, the Anki model: finer, but its ease factor is hard to explain, and it was made for remembering a card, not for a time.
- Leitner boxes: a learner sees why a case comes back, and the box is the state shown on the set.
- The time of each attempt fits as the pass or fail of a box move.

## Revisit if

- Cases come back too often or too seldom in use: change the delays first, then the model.
- The learning path (stage 8) needs a finer measure of how well a case is known.
