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

- A page that connects to the GAN 356 i 3 over Web Bluetooth.
- Moves shown live, and the cube state drawn as a flat net.
- Disconnection and reconnection handled.
- The cube driver behind an interface, so another cube is a new driver.
- The smart cube as a second timing source: the scramble is checked against the cube state, the timer starts on the first move after it and stops when the cube is solved.
- The moves of each solve recorded with it.

## Done when

The screen follows the cube, and a solve times itself, on a computer and on an Android phone.

## To check first

- Which library: `gan-web-bluetooth` has had no release since 2024, `smartcube-web-bluetooth` covers more brands, and cubing.js, already a dependency, has a `bluetooth` module.\
  The choice must handle the GAN Gen2 protocol and its MAC address, and goes into the cube driver note.
- How `connectGanCube` gets the MAC address the GAN encryption needs: a callback, or `watchAdvertisements` behind a Chrome flag.
- Testing on the phone before prod HTTPS exists: Web Bluetooth needs a secure context, and a LAN address over HTTP is not one.\
  Options: Chrome's `unsafely-treat-insecure-origin-as-secure` flag, or a USB port forward to `localhost`.
