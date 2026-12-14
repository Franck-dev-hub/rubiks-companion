---
name: cube-driver
description: "Each smart cube is a driver behind one interface, Bluetooth runs in the browser."
related:
  - ../roadmap/1-cube-connection.md
  - ../roadmap/later.md
  - timing-source.md
---

# Cube driver

A smart cube is optional: without one, the timer runs from the keyboard or a touch screen.\
Only the browser can reach the cube, through Web Bluetooth: the API never talks to it.\
A cube driver speaks one protocol and emits moves and cube states.\
The timer and the rest of the app know only that interface.

The first driver wraps the `gan-web-bluetooth` library, which covers the GAN Gen2 protocol of the GAN 356 i 3.

## Why

Opening the app to other cubes must not touch the timer or the storage.

## Revisit if

- A cube reports only moves, never its state: the app would then compute the state itself.
