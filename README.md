# Rubik's Companion

Rubik's Companion times and records Rubik's cube solves, and syncs the history between devices.\
The timer runs from the keyboard or a touch screen.\
With a smart cube connected over Bluetooth, the cube starts and stops the timer by itself and every move is kept.

Status: skeleton, nothing usable yet.\
The plan is in the [roadmap](docs/roadmap/index.md).

## Stack

Symfony and API Platform for the API, Angular for the web app, PostgreSQL, all in Docker behind Caddy.\
A smart cube talks to the browser through Web Bluetooth, so it works in Chrome on a computer or on Android.

## Start

See [Installation](docs/install/installation.md).

## Documentation

Everything else lives in [docs/](docs/index.md), and the words to use in the [glossary](CONTEXT.md).

## License

[AGPL-3.0](LICENSE)
