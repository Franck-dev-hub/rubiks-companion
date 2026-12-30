---
name: cube-driver
description: "Each smart cube is a driver behind one interface, Bluetooth runs through Web Bluetooth or an app's own."
related:
  - ../roadmap/1-cube-connection.md
  - ../roadmap/later.md
  - timing-source.md
---

# Cube driver

A smart cube is optional: without one, the timer runs from the keyboard or a touch screen.\
Only the client can reach the cube, through Web Bluetooth or the Bluetooth of an app: the API never talks to it.\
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

## Transports

The library reads `navigator.bluetooth` and accepts no other Bluetooth.\
In an app with its own Bluetooth, the driver sets an object that follows the Web Bluetooth contract (`native-bluetooth.ts`) before loading the library.\
That object sits on a flat client, addressed by device id and UUID: each app writes its own, and the site sets none.

- Linux desktop: `apps/desktop/src/project.ts` calls `extendWindow()`, which links the `webbluetooth` module in the main process and exposes `window.cubeBluetooth` to the page through a preload script.
  The module goes through the system's Bluetooth, because Chromium's never gets the cube's moves on Linux.
  - The device chooser of the browser is replaced by the list of the cube panel, with a cancel button.
    A search ends after 30 seconds without a choice, on the usual failure message.
  - The address of the cube is the one the system gives for the chosen device.
    The app asks the user only when the system gives none.
- Android app: `android-bluetooth.ts` builds the flat client on the `BleClient` of `@capacitor-community/bluetooth-le`.
  The driver installs it only when `window.nativeShell?.platform` is `android` and the `BluetoothLe` plugin is there: an older app build stays unsupported.
  The phone's own device list opens, with no name filter, because the plugin accepts one name prefix and would hide the other brands.
  The device id is the MAC address, so the app never asks for it.
  The "Nearby devices" permission is asked on the first connection, not at start.
  `apps/android/bluetooth-manifest.mjs` declares the scan `neverForLocation` on each build: without it, Android 12 and later show an empty list.
- A connection failure carries its reason, `failed`, `bluetoothOff` or `permission` (Android, permission refused), and the panel shows one message per reason.

## Why

Opening the app to other cubes must not touch the timer or the storage.\
`gan-web-bluetooth` has had no release since August 2024, and cubing.js's `bluetooth` module reads only the GAN Gen1 protocol.

## Revisit if

- A cube reports only moves, never its state: the app would then compute the state itself.
- `smartcube-web-bluetooth` stops being maintained or ships an npm release: move back to `gan-web-bluetooth`, same GAN API, or to the npm package.
