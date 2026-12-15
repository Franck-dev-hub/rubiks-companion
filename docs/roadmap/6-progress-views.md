---
name: 6-progress-views
description: "A dashboard per cube, and charts that show progress, plateaus and where the time goes."
related:
  - 5-sync.md
  - 7-v1-release.md
  - ../product/ux-principles.md
---

# Stage 6: progress views

Where the app sets itself apart from the timers: views that explain progress, not only list times.

## Scope

- The Stats tab of the bottom bar, a placeholder since stage 4, opens the dashboard.
- A dashboard: pick one of the user's cubes, see its stats and charts per session, and compare the sessions of a cube or the cubes of one event.
- Beside the timer, a switch between the session's stats and the whole cube's: current and best single, ao5 and ao12, with a small bar chart of the last solves.
- The stats beside the timer are the user's choice: preset ones (ao5, ao12, ao50, ao100, mo3, best, mean) or custom ones, in place of ao5 and ao12.
- After a stop, a PB badge above the time when it is one, and a line under it: the gap to the previous solve, the new ao5 and ao12 with their change. Gains in green, losses in a neutral colour, never red: red and green already mean holding and ready.
- On hover or a long press, each stat says what it is, such as "ao5: mean of the last 5 solves, without the best and the worst".
- Time over time: every solve, with the ao5 and ao100 trend, and personal bests marked.
- Distribution of times, to see consistency.
- Plateau detection: the trend stopped dropping for a while, said in plain words.
- Practice calendar: solves and training per day.
- Trainer view: per case, how recognition and execution times drop.
- The same views on a phone and a computer, readable in light and dark themes.

## Done when

The views answer "am I improving, and where do I lose time" for each cube and for a trainer set.
