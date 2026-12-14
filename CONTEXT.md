# Rubik's Companion

Rubik's Companion times and records solves made on a smart cube.\
This file is the glossary: one word per concept, and the word used here wins.

## Cube

**Smart cube**:\
A physical cube that reports each move over Bluetooth Low Energy, such as the GAN 356 i 3.\
_Avoid_: connected cube, BLE cube

**Cube driver**:\
The code that speaks one smart cube protocol and turns it into moves and cube states.\
_Avoid_: adapter, connector

**Move**:\
One quarter or half turn of a face, in standard notation (`R`, `U'`, `F2`).\
_Avoid_: turn, rotation

**Cube state**:\
The colour of every facelet at a given moment, as reported by the smart cube.\
_Avoid_: position, facelets

## Solves

**Scramble**:\
The sequence of moves that mixes the cube before a solve.

**Solve**:\
One timed attempt, from the first move after the scramble to the solved cube state.\
It keeps its scramble, its moves, its time and its penalty.\
_Avoid_: attempt, run

**Penalty**:\
`+2` or `DNF` (did not finish), the only change a solve accepts once recorded.

**Session**:\
A group of solves the user makes together, which the averages are computed on.

**Average of N (aoN)**:\
The mean of the last N solves of a session, without the best and the worst one.

## Sync

**Device**:\
One browser on one machine, with its own local copy of the user's solves.

**Sync**:\
Sending the solves a device recorded to the API, and fetching those recorded on other devices.
