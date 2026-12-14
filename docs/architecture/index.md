# Architecture

How the system is built, and the choices behind it.

- [stack](stack.md): Symfony, API Platform and Angular, reused from card-vault. Open before adding a tool or a layer.
- [proxy](proxy.md): Caddy is the single entry point, behind a Cloudflare tunnel in prod. Open before changing routing or ports.
- [local-first-sync](local-first-sync.md): Solves are written on the device first, then synced to the API. Open before touching storage or sync.
- [cube-driver](cube-driver.md): Each smart cube is a driver behind one interface, Bluetooth runs in the browser. Open before supporting a cube.
