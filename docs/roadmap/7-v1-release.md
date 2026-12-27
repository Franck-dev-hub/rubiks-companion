---
name: 7-v1-release
description: "Admin, installable app on Android, release 1.0.0."
related:
  - 6-progress-views.md
  - 8-learning-path.md
  - ../deployment/release-a-version.md
---

# Stage 7: V1 release

## Scope

- The back office of the base manages the users: add the stats of the app to it, see `docs/base/back-office.md`.
- The web app installable on Android as a PWA (`@angular/pwa`).
- The domain in place.
- A landing page at `/` for visitors, with an "Open the app" button: the app moves to `/app`, where the installed PWA opens straight away.
- The PWA icons drawn from the logo (`apps/frontend/public/logo.svg`).

## Done when

The app is installed on the phone, served over HTTPS, and `v1.0.0` is tagged.
