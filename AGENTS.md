## Docs

`docs/` is a Zettelkasten, laid out in `docs/contributing/docs-layout.md`.\
No `docs/adr/`: a decision is a note with `## Why` and `## Revisit if`, in the folder of its subject.\
The glossary is `CONTEXT.md`: use its words in code, docs and commits.

## Commits and releases

- Never commit or push without the user's review of the files and the message.
- The user cuts the release tags: agents suggest them, never run them.
- Base branch: `develop`.

## Checks

`castor ci` runs every check the CI runs, Docker builds included.

## Language

- Code, docs and commits: English, British spelling.
- Never use em dashes.
