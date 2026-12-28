## Base

The infrastructure, the shell and the design system come from tabularium-starter: read `docs/base/index.md`.\
Never edit a file listed in `owned` of `.base.lock`: the next `castor base:update` overwrites it.\
Run commands through Castor (`castor list`), never on the host directly.

## Project standards

Condensed conventions, kept by the base. The rules of this file win over them:\
@.claude/standards.md

## Docs

`docs/` is a Zettelkasten, laid out in `docs/contributing/docs-layout.md`.\
No `docs/adr/`: a decision is a note with `## Why` and `## Revisit if`, in the folder of its subject.\
The glossary is `CONTEXT.md`: use its words in code, docs and commits.

## Commits and releases

- Never commit or push without the user's review of the files and the message.
- The user cuts the release tags: agents suggest them, never run them.
- Base branch: `develop`.

## Checks

`castor ci` runs the checks of a push, and fails over 2 minutes. `castor ci:full` runs every test and builds the images: run it before a release.

## Language

- Code, docs and commits: English, British spelling.
- Never use em dashes.
