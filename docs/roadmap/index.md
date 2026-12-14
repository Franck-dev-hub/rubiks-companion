# Roadmap

One note per stage, in order.\
Each stage ships on its own and leaves something usable.\
A smart cube is optional, so stage 2 comes before stage 1: the manual timer needs no cube.\
Learning is the core of the app: the trainer comes early, the learning path once the data exists.

- [0-skeleton](0-skeleton.md): Docker, CI and tag deploy, an empty API and web app online. Open before touching the infrastructure.
- [1-cube-connection](1-cube-connection.md): Connect the GAN cube from Chrome, and let it start and stop the timer. Open before writing the cube driver.
- [2-local-timer](2-local-timer.md): Manual timer, scramble, solve history and stats, all in the browser. Open before working on the timer.
- [3-events](3-events.md): Every WCA event, the user's cubes, sessions, and csTimer import. Open before adding a puzzle or a cube.
- [4-trainer](4-trainer.md): Drill one case at a time, with spaced repetition and recognition apart from execution. Open before working on training.
- [5-sync](5-sync.md): One account, the solves API and automatic sync between devices. Open before working on the API or sync.
- [6-progress-views](6-progress-views.md): A dashboard per cube, and charts that show progress, plateaus and where the time goes. Open before drawing a chart.
- [7-v1-release](7-v1-release.md): Admin, installable app on Android, release 1.0.0. Open before preparing V1.
- [8-learning-path](8-learning-path.md): Tell the learner what to learn next, from their own solves and training. Open before suggesting anything.
- [later](later.md): Trainers for every puzzle, open registration, more smart cubes. Open before planning past stage 8.
