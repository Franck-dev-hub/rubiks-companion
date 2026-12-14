---
name: 1-cube-connection
description: "Connect the GAN cube from Chrome and show its moves live."
related:
  - 0-skeleton.md
  - 2-local-timer.md
  - ../architecture/cube-driver.md
---

# Stage 1: cube connection

## Scope

- A page that connects to the GAN 356 i 3 over Web Bluetooth, with the `gan-web-bluetooth` library.
- Moves shown live, and the cube state drawn as a flat net.
- Disconnection and reconnection handled.
- The cube driver behind an interface, so another cube is a new driver.

## Done when

The screen follows the cube, on a computer and on an Android phone.

## To check first

- How `connectGanCube` gets the MAC address the GAN encryption needs: a callback, or `watchAdvertisements` behind a Chrome flag.
- Testing on the phone before prod HTTPS exists: Web Bluetooth needs a secure context, and a LAN address over HTTP is not one.\
  Options: Chrome's `unsafely-treat-insecure-origin-as-secure` flag, or a USB port forward to `localhost`.
