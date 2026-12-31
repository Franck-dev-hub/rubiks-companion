# Deployment

How a version reaches prod, and how to run the server.

- [release-flow](release-flow.md): A version ships by tags: an rc tag builds the images once, the final tag sends them to prod. Open before changing how a version ships.
- [release-a-version](release-a-version.md): Steps to ship a version: cut `release/X.Y.Z`, tag an rc, then the final tag. Open before cutting a release.
- [roll-back](roll-back.md): Roll prod back to an earlier final tag, restoring the database dump first if needed. Open before rolling prod back.
- [preprod-install](preprod-install.md): Install the preprod next to prod: its clone, secrets, Traefik entry and deploy agent. Open before setting up the preprod.
- [server-install](server-install.md): Install the stack and the pull deploy agent on the server, and add the Traefik entry. Open before setting up the server.
- [manual-steps](manual-steps.md): One-off GitHub settings: tag ruleset, public packages. Open before the first release.
- [mail-provider](mail-provider.md): Account mails leave through the OVH mailbox of tabularium.fr, set in the secrets file of each server. Open before setting the mails of a server.
- [operate](operate.md): Daily commands for the deploy agent: log, dry run, dumps, retry, stop. Open before checking or retrying a deploy.
