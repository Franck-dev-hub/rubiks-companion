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

## Done when

The screen follows the cube, and a solve times itself, on a computer and on an Android phone.
