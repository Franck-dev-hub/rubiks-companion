---
name: installation
description: "Clone, generate the dev secrets and start the dev stack with Castor."
related:
  - ../contributing/dev-commands.md
---

# Installation

## Prerequisites

- Docker with Docker Compose
- Castor >=1.7
- Git

## Steps

```bash
git clone https://github.com/Franck-dev-hub/rubiks-companion.git
cd rubiks-companion
castor setup:env       # .env.local with random dev secrets, and the pre-push hook
castor docker:build    # build and start the dev stack, prints the URLs
castor setup:backend   # install PHP dependencies
```

The web app answers on `http://rubiks.localhost:8090`.\
Chrome treats `*.localhost` as secure, so Web Bluetooth works there.\
Change `HTTP_PORT` in `.env.local` when 8090 is taken.
