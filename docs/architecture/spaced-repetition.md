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

- A drill under the target time moves its case up one box.
- A failed drill, or one over the target, sends its case back to box 1.
- The target is the user's mean over their last 12 drills on the set, so it follows their progress.
- Until the set has 3 timed drills there is no target: every drill not failed moves its case up.
- A case that did not move up comes back once at the end of the same review.
- Boxes are not stored: they are replayed from the drills, so new delays apply to past drills.
- A day starts at midnight: a case drilled in the evening is due the next morning.
- A review shows the cases due first, then the new ones.

## Why

- SM-2, the Anki model: finer, but its ease factor is hard to explain, and it was made for remembering a card, not for a time.
- Leitner boxes: a learner sees why a case comes back, and the box is the state shown on the set.
- The time of each drill fits as the pass or fail of a box move.

## Revisit if

- Cases come back too often or too seldom in use: change the delays first, then the model.
- The learning path (stage 8) needs a finer measure of how well a case is known.
