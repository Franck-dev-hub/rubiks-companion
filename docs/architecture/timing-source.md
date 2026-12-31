---
name: timing-source
description: "The timer starts and stops on signals from a timing source, manual or smart cube."
related:
  - cube-driver.md
  - ../roadmap/2-local-timer.md
  - ../roadmap/1-cube-connection.md
---

# Timing source

The timer knows two signals only: start and stop.\
A timing source sends them, and each solve records which source timed it.

| Source       | Start                                     | Stop                     |
|--------------|-------------------------------------------|--------------------------|
| `manual`     | Release of the space bar or the screen    | Any key or touch         |
| `smart-cube` | First move after the checked scramble     | Cube state solved        |

The manual source arms only after a hold of 300 ms, so a short tap starts nothing.\
It stops on the key or touch going down, not up: the time ends when the hand leaves the cube.

The cube starts the timer only on a generated scramble, in 3x3x3 and 3x3x3 one-handed.\
Blindfolded, the time includes the memorisation, so the start stays manual.\
A move of the scramble never starts it: the cube must be in the exact scramble state.\
With inspection on, the move that reaches the scramble starts the inspection and the next move starts the timer.\
An inspection the cube started ends as a DNF, recorded with a time of 0, after 17 seconds without a move.\
Holding then releasing the space bar still starts the timer, cube connected or not.\
One option of the cube panel, off by default, lets the cube start and stop the timer: off, everything is by hand.\
No start, by the cube or by hand, while a panel covers the timer.

A connected 3x3x3 records the moves of each solve while the timer runs, whoever started or stopped it, option on or off.\
Each move keeps its time in whole milliseconds since the start of the timer.\
A time typed by hand has no signal, and its solve is marked `typed`.\
A solve is `smart-cube` only when the cube started and stopped the timer, else `manual`: a hand on either end keeps the device's time.

A solve timed by the cube uses its clock, fitted to the device's by linear regression over the solve's moves, as csTimer does.\
GAN clocks drift and Bluetooth adds a varying delay: the fit removes both.\
With too few moves to fit, every move falls back on the device's clock together, so the last one gives the solve's time.

## Why

Most users have no smart cube, and the app must be just as useful to them.\
Keeping the timer unaware of the source lets the smart cube plug in later without touching it.

## Revisit if

- A source needs more than start and stop, such as a split per phase: the signals would then carry the phase.
