---
name: platforms
description: "One Angular app: a web app first, then Electron for Linux and Capacitor for Android."
related:
  - browser-support.md
  - cube-driver.md
  - stack.md
---

# Platforms

The Angular app is the one code base.\
Each platform wraps it, and only the Bluetooth transport behind the cube driver changes from one to the other.

| Order | Platform | Wrapper | Bluetooth |
|---|---|---|---|
| 1 | Web app, on a computer and on Android | None | Web Bluetooth, in Chrome or Edge |
| 2 | Linux desktop | Electron | The system's Bluetooth through `webbluetooth`, as a second transport |
| 3 | Android | Capacitor | `@capacitor-community/bluetooth-le`, as a second transport |

The web app comes first: the wrappers start once the smart cube pairs in Chrome.\
No Apple build: no iPhone or macOS app, and no Apple developer account.

## Why

The owner works on Linux and pairs from there first, then from an Android phone.\
Chromium's Bluetooth on Linux pairs the cube but never receives its moves in Chrome, and Electron runs the same Chromium.\
The Electron app therefore talks to the cube through the system's Bluetooth, and the rest of the app stays the same.

- A native app per platform: the timer, stats and trainer written several times.
- Tauri: lighter than Electron, but its Linux webview has no Web Bluetooth, so it needs a second transport from the start.
- An iPhone app: Safari has no Web Bluetooth, so it needs Capacitor and a paid Apple account, for a platform the owner does not target.

## Revisit if

- iPhone users ask for the smart cube: Capacitor already wraps the app, and only the Apple account is missing.
- The native `webbluetooth` module does not receive the cube's moves on Linux.
- Electron's size or updates weigh more than a second transport under Tauri.
