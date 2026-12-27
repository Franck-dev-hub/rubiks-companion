---
name: frontend-structure
description: "Layout of `apps/frontend/src/app/`: core, features and shared, a folder per screen block."
related:
  - ../contributing/file-size.md
  - ../contributing/css-bem.md
  - stack.md
---

# Frontend structure

Layout under `apps/frontend/src/app/`, shared with card-vault:

- `core/`: services every screen uses and no feature owns, such as storage, the clock, undo and the focus mode.
- `features/`: one folder per feature, such as `timer/`, `solves/` or `cube/`, with its route page.
- `shared/`: components used by two features or more, created with its first component.

The UI pieces still in `core/`, such as the sheet handle and the undo toast, move to `shared/` when next changed.

Inside a feature:

- A page assembles blocks: each block is a child component in its own subfolder, such as `timer/stats-panel/`.
- Logic with its own state is a service, provided in the page's `providers` when it depends on the page, such as the scramble guide.
- One service owns a given state and is the only one to change it: the others send it events.
- A service never reads the page's view: the page hands it what it needs, such as a signal or a function.

## Why

A feature folder keeps a change in one place, and a block folder keeps each file small enough to review.\
Page-scoped services keep one timer, one guide and one scramble per page, where a root service would share them across pages.\
A layer per technical type (all components, all services) was set aside: a change to one feature would touch every layer.

## Revisit if

- Two apps share enough blocks to need a common library: `shared/` would then move out of the app.
- A feature needs state across pages: its service then moves to `providedIn: 'root'` or to `core/`.
