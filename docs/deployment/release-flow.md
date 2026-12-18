---
name: release-flow
description: "A version ships by tags: an rc tag builds the images once, the final tag sends them to prod."
related:
  - release-a-version.md
  - roll-back.md
  - server-install.md
---

# Release a tag, not a branch

A version is stabilised on a branch `release/X.Y.Z`, cut from `develop` and merged back into it.\
Each tag `vX.Y.Z-rc.N` on that branch builds one Docker image per service.\
The final tag `vX.Y.Z`, put on the commit of the last rc, builds nothing: prod gets the images of that rc.

The server pulls its releases: nothing in GitHub can reach it.

```
tag vX.Y.Z-rc.N on release/X.Y.Z --> Build and Push to GHCR --> <service>:vX.Y.Z-rc.N
tag vX.Y.Z on the last rc commit --> Release to prod, no build --> <service>:prod
                                                                        |
                   the server, every 5 minutes: did the digest of api:prod change?
                                                                        |
          pg_dump, git checkout, compose pull, up -d, /health, Telegram
```

The app shows the deployed tag, not a version built in: the same image runs under the rc tag, then the final one.\
The pull script exports it as `APP_VERSION`, compose passes it to the frontend container, and nginx serves it at `/version.json`.\
Without it, or in dev, the app shows `dev`.

Images live under `ghcr.io/franck-dev-hub/rubiks-companion/`, apart from card-vault's.

## Why

Prod runs the very image an rc built, byte for byte, with the same flow as card-vault.

- A build on the final tag: prod would run an image no one tried.
- A version written at build: prod would show the rc tag.
- A preprod environment as in card-vault: no second machine, and a single user can try the rc locally.

## Revisit if

- A preprod machine appears: the rc build would then also tag `:preprod` for it, as in card-vault.
