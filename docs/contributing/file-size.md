---
name: file-size
description: "A source file stays under 300 lines: split it by screen block and by service, tests included."
related:
  - css-bem.md
  - ../architecture/frontend-structure.md
---

# File size

A source file stays under 300 lines: TypeScript, templates, stylesheets and tests alike.

- `castor lint:project` counts every line of every source file, ESLint's `max-lines` those of the TypeScript ones.
- A file that grows past the limit is split, never trimmed by squeezing lines.

## How to split

- A screen block becomes a child component, in its own folder with its template, stylesheet and spec.
- A piece of logic with its own state becomes a service, provided by the page that uses it.
- A spec follows the file it tests: one spec per component or service, never one spec for the whole page.
- Files that still exceed the limit are listed by path in `.file-size-exceptions`, until their own split.

## Why

A long file mixes several jobs: a change to one risks breaking another, and a review cannot see the whole of it.\
300 lines fit on two screens, and match what a component with one job needs here.\
A limit counted only by eye was set aside: the agents that code the tickets follow the lint, not a habit.

## Revisit if

- Splitting a file under the limit would cut one job in two, such as a long but flat table of data.
