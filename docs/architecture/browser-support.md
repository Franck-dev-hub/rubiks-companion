---
name: browser-support
description: "Firefox first, then Chrome. The smart cube pairs in Chrome, Edge or an app."
related:
  - platforms.md
  - cube-driver.md
  - stack.md
  - ../roadmap/1-cube-connection.md
---

# Browser support

The app is built and checked for Firefox first, then Chrome and Edge, on a computer and on Android.\
The smart cube is the exception: in a browser it pairs through Web Bluetooth, which only Chrome and Edge have.\
The Linux and Android apps pair it through a Bluetooth of their own: see the platforms note.

Where the browser lacks `navigator.bluetooth`, a cube can still be marked smart, and the app says pairing needs Chrome or Edge.

## Why

Firefox has no Web Bluetooth, on a computer or on Android, and Mozilla rates the API as negative in its standards positions.\
No code of ours can reach a Bluetooth device from a Firefox page.

- Block the smart cube work until Firefox can pair: stalls the main feature on a browser that has no plan for it.
- The WebBT add-on (MIT, https://github.com/stevennyman/webbt): a Firefox extension and a small native helper that put `navigator.bluetooth` in every page, so our driver would run unchanged. Windows and macOS, Linux experimental, no Android, one maintainer, unsigned installers. The first thing to test with a real cube.
- A local bridge, a small program on the computer that talks Bluetooth and relays it to the page: works in every browser, at the cost of an install and a binary per system. Under study, as a second transport behind the cube driver.

## Revisit if

- Firefox ships Web Bluetooth: Bugzilla 674737 is closed as won't fix.
- A GAN, MoYu or QiYi cube pairs through WebBT: the app can then point Firefox users to it.
- The local bridge study shows an install light enough for most users.
