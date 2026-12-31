# Architecture

How the system is built, and the choices behind it.

- [stack](stack.md): Symfony, API Platform and Angular, reused from card-vault. Open before adding a tool or a layer.
- [proxy](proxy.md): Caddy is the single entry point, behind the server's Traefik in prod. Open before changing routing or ports.
- [frontend-structure](frontend-structure.md): Layout of `apps/frontend/src/app/`: core, features and shared, a folder per screen block. Open before adding a feature, a block or a service.
- [local-first-sync](local-first-sync.md): Solves are written on the device first, then synced to the API. Open before touching storage or sync.
- [timing-source](timing-source.md): The timer starts and stops on signals from a timing source, manual or smart cube. Open before touching the timer.
- [scramble-generator](scramble-generator.md): Random-state scrambles from cubing.js, loaded on first use and run in a worker. Open before touching scrambles or the build.
- [scramble-preview](scramble-preview.md): The flat net cubing.js ships for each puzzle, recoloured from the scramble in the cube's own colours. Open before changing the preview or the cube colours.
- [theme](theme.md): Light and dark themes from one set of colour tokens, following the system unless the user picks. Open before adding a colour.
- [i18n](i18n.md): Four languages switched at runtime with Transloco, times always in the cubing format. Open before writing any text in the app.
- [platforms](platforms.md): One Angular app, wrapped by Electron on computers and by Capacitor on Android. Open before adding a build target.
- [browser-support](browser-support.md): Firefox first, then Chrome, and the smart cube pairs in Chrome, Edge or an app. Open before using a browser API.
- [cube-driver](cube-driver.md): Each smart cube is a driver behind one interface, Bluetooth runs through Web Bluetooth or an app's own. Open before supporting a cube.
- [cstimer-format](cstimer-format.md): What a csTimer export holds, and how its sessions and solves map to this app's. Open before the csTimer import.
- [algorithm-sets](algorithm-sets.md): The trainer's cases and algorithms, from layer by layer to full CFOP, written for this app and checked by cubing.js. Open before adding a case or a set.
- [spaced-repetition](spaced-repetition.md): Leitner boxes decide when a trainer case comes back, from its time and its failures. Open before changing how cases are scheduled.
