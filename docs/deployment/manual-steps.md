---
name: manual-steps
description: "One-off GitHub settings: tag ruleset, public packages."
related:
  - server-install.md
  - release-flow.md
---

# Manual steps

These steps are done once, by hand.

1. Set `develop` as the default branch of the repository: Renovate and pull requests start from it.
2. Before the first release, in the repository settings, add a tag ruleset on `v*`.\
   Restrict creations, updates and deletions, with only the release owner in its bypass list.\
   It covers neither a manual run nor a re-run of `Release to prod`: `deploy.yaml` also checks the account.
3. After the first rc tag, set the `api` and `frontend` packages to public, in each package's settings on GitHub.\
   The server reads the registry without an account, so it cannot see a private package.
4. After the first push to `develop`, check that the `CI images` workflow pushed `ci/php`: the pull request checks run in it.
