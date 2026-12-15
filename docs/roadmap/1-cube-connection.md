---
name: 1-cube-connection
description: "Connect the GAN cube from Chrome, and let it start and stop the timer."
related:
  - 0-skeleton.md
  - 2-local-timer.md
  - ../architecture/cube-driver.md
  - ../architecture/timing-source.md
---

# Stage 1: cube connection

## Scope

- A Bluetooth button in the timer bar opens a panel that connects to the GAN 356 i 3 over Web Bluetooth, and asks the cube's MAC address once when Chrome cannot read it.
- Browsers without Web Bluetooth, such as Firefox, say so instead of failing.
- Moves shown live, and the cube state drawn as a flat net.
- Disconnection and reconnection handled.
- The cube driver behind an interface, so another cube is a new driver.
- The smart cube as a second timing source: the scramble is checked against the cube state, the timer starts on the first move after it and stops when the cube is solved.
- The moves of each solve recorded with it.

## Still to do

- The timer starts on the first move after the scramble: only the stop on a solved cube works.
- The moves of a solve are stored with it: the field stays empty.
- The solve page stays on "Working out the moves" when the solver fails: it should say so and offer to try again.
- The gyroscope's axes can be set, for a cube whose 3D view turns the wrong way.
- The checks of "Done when" on an Android phone.

## Done when

The screen follows the cube, and a solve times itself, on a computer and on an Android phone.
