# Rubik's Companion

Rubik's Companion times and records Rubik's cube solves made on a smart cube connected over Bluetooth.\
The cube starts and stops the timer by itself, every move is kept, and the history syncs between devices.

Status: skeleton, nothing usable yet.\
The plan is in the [roadmap](docs/roadmap/index.md).

## Stack

Symfony and API Platform for the API, Angular for the web app, PostgreSQL, all in Docker behind Caddy.\
The cube talks to the browser through Web Bluetooth, so it works in Chrome on a computer or on Android.

## Start

See [Installation](docs/install/installation.md).

## Documentation

Everything else lives in [docs/](docs/index.md), and the words to use in the [glossary](CONTEXT.md).

## License

[AGPL-3.0](LICENSE)
