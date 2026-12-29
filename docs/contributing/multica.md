---
name: multica
description: "Project description the Multica agents read: stack, Docker, checks, branches."
related:
  - dev-commands.md
  - docs-layout.md
---

# Multica agents

Rubik's Companion helps learn and track solves on every WCA puzzle, with or without a smart cube, a personal project of the owner.
The tracker is Multica itself: no outside ticket to update.

## Stack

Monorepo, every version in `.env`:

- `apps/frontend`: Angular and TypeScript, pnpm, Vitest. Solves, cubes and sessions live in IndexedDB, in the browser.
- `apps/api`: Symfony and API Platform on FrankenPHP, MariaDB and Redis. Accounts, sign-in and the back office.
- `apps/desktop` and `apps/android`: the Electron and Capacitor wrappers of the frontend.

The infrastructure, the shell and the accounts come from tabularium-starter: read `docs/base/index.md`.
Never edit a file listed in `owned` of `.base.lock`: the next update of the base overwrites it.
An issue that only owned files can solve belongs to the starter: say so and block it.
The layout of the frontend is in `docs/architecture/frontend-structure.md`: a feature never imports another one.

Read `docs/index.md` down to the notes that touch the issue: there is no `docs/adr/`, a decision is a note with `## Revisit if`.
The words of `CONTEXT.md` win in code, docs and commits.

## Docker

- Docker is the owner's own daemon: your stacks sit next to theirs in `docker ps`, so stop or remove only the ones you started.
- Castor and PHP are not in your sandbox: run the commands below, never `castor`.
- Run them from the checkout's root, with `bash`.
- Before the first start of a checkout, create `.env.local` with a random value for each `change-me` of `.env`, never the owner's:
  `[ -f .env.local ] || sed -nE 's/^([A-Z0-9_]+)=change-me$/\1/p' .env | while read -r k; do echo "$k=$(openssl rand -hex 24)"; done > .env.local`
- One stack per issue, the issue key in lowercase, its compose files listed in `docker/stack/dev`:
  `DC="docker compose -p rubiks-<issue key> $(sed 's/^/-f /' docker/stack/dev | tr '\n' ' ')--env-file .env --env-file .env.local"`
- A new checkout has no dependencies: copy them once from the agents' copy:
  `A=/home/franck/.local/share/multica-agents/projects/rubiks-companion; for d in apps/api/vendor apps/frontend/node_modules; do [ -d $d ] || cp -a $A/$d $d; done`
- Build, then Composer, before the first start, because the API is unhealthy without `vendor/`: `$DC build api`, then `$DC run --rm --no-deps -T api composer install --no-interaction --prefer-dist`.
  For `if-changed.sh`, it reads `apps/api/composer.json` and `apps/api/composer.lock`, and writes `apps/api/vendor/composer/installed.json`.
- Start: `$DC up -d --build`. The frontend container runs `pnpm install` itself at each start.
- Commands in a container: `$DC exec -T api <command>`, `$DC exec -T frontend <command>`. Both run as the project user: file owners stay right.
- The app answers on `http://rubiks.localhost:8090`, the API under `/api`, the mails it sends under `/_dev/mail/`.
- At the hand-off: `$DC stop` in a sandbox, `$DC down -v` on the host.
- After a code change, both apps serve it at once. After a change of config or services: `$DC exec -T api bin/console cache:clear`.

## Data

No dump: the solves, cubes and training live in the browser.
The app's account cannot change a table: run each migration command as the owner, with
`OWNER='export DATABASE_URL="$DATABASE_OWNER_URL";'`.
Apply the migrations with `$DC exec -T api sh -c "$OWNER bin/console doctrine:migrations:migrate --no-interaction --allow-no-migration"`.
In SQL written by hand, use a named parameter only once per query.
Load the dev accounts with `$DC exec -T api bin/console doctrine:fixtures:load --append --no-interaction`: `apps/api/src/DataFixtures/DevAccountsFixtures.php` holds their emails, password and 2FA secret.
In dev, the "Actions" menu of the environment toolbar fills the browser with the history of a cuber.
Create the data a test needs in the test itself, with `fake-indexeddb` on the frontend.

A smart cube needs Web Bluetooth and the real cube, which a sandbox has not.
Test the code around it with a fake cube driver, and list what only the owner can try with their cube.

## Quality

- API, in `api`: `composer validate --no-check-publish`, `vendor/bin/rector process --dry-run`, `vendor/bin/php-cs-fixer fix --dry-run --diff`, `vendor/bin/phpstan analyse --no-progress --memory-limit=1G`, `bin/console lint:container`, `bin/console doctrine:schema:validate --skip-sync`, `composer audit`.
- API tests, in `api`: as the owner, `bin/console doctrine:database:create --if-not-exists --env=test` and `bin/console doctrine:migrations:migrate --no-interaction --allow-no-migration --env=test`, then `php bin/phpunit` as the app.
- Frontend, in `frontend`: `pnpm exec ng lint`, `pnpm exec prettier --check src public/i18n`, `pnpm exec tsc --noEmit -p tsconfig.app.json`, `pnpm exec transloco-keys-manager find --emit-error-on-extra-keys`, `pnpm audit`, `pnpm exec ng test --watch=false`.
- A source file stays under 300 lines, tests included: `docs/contributing/file-size.md`.
- Migration: `bin/console doctrine:migrations:diff` as the owner, then read it and keep it.
- Stylesheets follow `docs/contributing/css-bem.md`.
- Every shown text is a translation key, in the four languages of the app.

## Branches and commits

Work starts from `develop` and merges into it by pull request, on a branch `feature/<slug>`, `fix/<slug>` or `docs/<slug>`.
Every issue that gets coded is the sub-issue of a parent that carries the branch: without one, its commit lands straight on `develop`.

Commit message: `[Type] Short message`, English, imperative, 70 characters at most, no body.
Types: Feature, Fix, Refactor, Doc, Test, Style, Chore.

The repository is on GitHub.
At review, the follow session attaches `merge-request.md`, in French: Problème, Solution, Décisions, Pour valider.
Moving the card to `valide` then commits, pushes and opens the draft pull request through `gh`, assigned to the owner.
No attribution in a commit or a pull request: no `Co-Authored-By` trailer, no "Generated with" line, no AI tool named.
The owner alone cuts the release tags.

## Security

The repository is public: no secret, no personal data and no real solve export in it.
Never read or copy the `.env.local` or `.env.prod.local` of the owner's checkout.
