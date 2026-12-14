# Roadmap

One note per stage, in order.\
Each stage ships on its own and leaves something usable.\
The riskiest part comes first: the Bluetooth link to the cube.

- [0-skeleton](0-skeleton.md): Docker, CI and tag deploy, an empty API and web app online. Open before touching the infrastructure.
- [1-cube-connection](1-cube-connection.md): Connect the GAN cube from Chrome and show its moves live. Open before writing the cube driver.
- [2-local-timer](2-local-timer.md): Scramble, automatic timer, solve history and stats, offline. Open before working on the timer.
- [3-sync](3-sync.md): One account, the solves API and automatic sync between devices. Open before working on the API or sync.
- [4-v1-release](4-v1-release.md): Admin, installable app on Android, release 1.0.0. Open before preparing V1.
- [later](later.md): Open registration, other cubes, algorithm training, phase analysis. Open before planning past V1.
