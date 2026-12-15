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

The first driver covers the GAN Gen2 protocol of the GAN 356 i 3, through `smartcube-web-bluetooth`.

## Library

`smartcube-web-bluetooth` keeps the API of `gan-web-bluetooth` and adds a generic `connectSmartCube` for GAN Gen1 to Gen4, MoYu, QiYi, GoCube and Giiker.\
It has no npm release: it comes from a GitHub tarball pinned to one reviewed commit, and `pnpm-workspace.yaml` allows its build for that commit only.

- GAN encrypts with a key drawn from the cube's MAC address.
  The library reads it from the advertisements when Chrome exposes them, else asks the app through a callback: the app asks the user once, and the library caches it per device.
- Web Bluetooth needs a secure context.
  On the phone before prod HTTPS, Chrome's USB port forwarding (`chrome://inspect`) serves the dev server on `localhost`, which counts as secure.

## Why

Opening the app to other cubes must not touch the timer or the storage.\
`gan-web-bluetooth` has had no release since August 2024, and cubing.js's `bluetooth` module reads only the GAN Gen1 protocol.

## Revisit if

- A cube reports only moves, never its state: the app would then compute the state itself.
- `smartcube-web-bluetooth` stops being maintained or ships an npm release: move back to `gan-web-bluetooth`, same GAN API, or to the npm package.
