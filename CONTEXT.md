# Rubik's Companion

Rubik's Companion helps learn and track solves on every WCA puzzle, with or without a smart cube.\
This file is the glossary: one word per concept, and the word used here wins.

## Cube

**Event**:\
A WCA puzzle and way of solving it, named by its WCA id: `333`, `222`, `pyram`, `sq1`, `333oh`.\
_Avoid_: puzzle type, category

**Cube**:\
A physical puzzle the user owns and names, such as "GAN 356 i 3": a pyraminx is a cube here too.\
A 3x3x3 cube serves several events: `333`, `333oh`, `333bf`.\
_Avoid_: puzzle, device

**Smart cube**:\
A cube that reports each move over Bluetooth Low Energy, such as the GAN 356 i 3.\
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
The sequence of moves that mixes a cube before a solve, generated for its event or typed by the user.\
A solve may have none, when the user only wants a timer.

**Scramble source**:\
`generated` (random-state, by the app) or `typed` (by the user), kept with each scramble.\
_Avoid_: scramble mode, origin

**Solve**:\
One timed attempt on a scrambled cube of the user, from the start signal to the stop signal of its timing source.\
It keeps its scramble, its time, its penalty and its timing source, and its moves when a smart cube timed it.\
_Avoid_: attempt, run

**Timing source**:\
What sends the start and stop signals of a solve: `manual` (keyboard or touch) or `smart-cube`.\
_Avoid_: input, mode

**Inspection**:\
The optional 15 seconds to look at the scrambled cube before a solve, with a `+2` from 15 seconds and a `DNF` from 17.

**Penalty**:\
`+2` or `DNF` (did not finish), the only change a solve accepts once recorded.

**Session**:\
A group of solves of one cube and one event, named by the user after its goal: "Training", "CFOP", "Test".\
The session is picked with the cube before solving, the averages are computed on it, and a solve can move to another session of the same cube and event.\
Until several sessions exist, every solve belongs to the default one.\
_Avoid_: section, folder

**Mean of 3 (mo3)**:\
The plain mean of the last 3 solves, used instead of ao5 by the events whose WCA format asks for it.\
One `DNF` makes it a `DNF`.

**Average of N (aoN)**:\
The mean of the last N solves of a session, without the best and the worst one.\
A `DNF` counts as the worst, and two make the average a `DNF`.

## Learning

**Case**:\
One situation a step of a method can meet, such as one of the 21 PLL cases, solved by a known algorithm.

**Algorithm**:\
A fixed sequence of moves that solves one case.\
_Avoid_: alg, formula

**Algorithm set**:\
The cases of one step of a method, learnt together: OLL, PLL, 2x2x2 CLL, pyraminx L4E.\
_Avoid_: alg set, set

**Trainer**:\
The mode that drills the cases of an algorithm set one at a time, with spaced repetition.

**Recognition time**:\
The time from seeing a case to knowing its algorithm.

**Execution time**:\
The time from knowing the algorithm to the case solved.

**Learning path**:\
The ordered algorithm sets of a method, and the suggestion of what to learn next from the user's data.

## Sync

**Device**:\
One browser on one machine, with its own local copy of the user's solves.

**Sync**:\
Sending the solves a device recorded to the API, and fetching those recorded on other devices.
