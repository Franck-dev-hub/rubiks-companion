---
name: preprod-install
description: "Install the preprod next to prod: its clone, secrets, Traefik entry and deploy agent."
related:
  - server-install.md
  - release-flow.md
  - operate.md
  - mail-provider.md
  - ../architecture/proxy.md
---

# Install the preprod

The preprod runs the last rc on `https://rubiks-preprod.tabularium.fr`, behind a basic auth.\
From the home network, `https://rubiks-preprod.home.tabularium.fr:8443` opens it too, and `/admin` answers there only.\
It is a second stack next to prod, the compose project `rubiks-preprod`, with its own clone, database, port 8092, secrets and deploy agent.

Install it once an rc has pushed `:preprod`: before that, its agent logs one registry error, then waits.

1. Clone the repository into `~/Server/rubiks-companion-preprod`, then check out the first rc that
   pushed `:preprod`:

   ```bash
   git clone https://github.com/Franck-dev-hub/rubiks-companion.git ~/Server/rubiks-companion-preprod
   cd ~/Server/rubiks-companion-preprod && git checkout vX.Y.Z-rc.N
   ```

   The deploy checks out the tag it runs, so prod's clone cannot serve both.\
   The default branch, `main`, has no deploy script.
2. Hash the preprod password, from that clone.\
   Caddy asks for it with no echo: it stays out of the shell history and of `ps`.

   ```bash
   docker run --rm -it "caddy:$(sed -n 's/^CADDY_VERSION=//p' .env)" caddy hash-password
   ```

3. Create `.env.preprod.local` in that clone, with values of its own, not prod's:

   ```
   APP_SECRET=<random>
   DATABASE_PASSWORD=<openssl rand -hex 24>
   DATABASE_OWNER_PASSWORD=<openssl rand -hex 24>
   TOTP_KEY=<openssl rand -hex 32>
   PREPROD_AUTH_USER=<user>
   PREPROD_AUTH_HASH='<hash of step 2>'
   ```

   Add the mails too: see the mail provider note.\
   The single quotes keep compose from reading the `$` of the hash as variables.\
   The deploy refuses to run while one of these values is missing, empty or `change-me`.
4. In `~/Server/proxy/dynamic.yml`, add the router and the service of the preprod, under the existing `routers` and `services`:

   ```yaml
   http:
     routers:
       rubiks-preprod:
         rule: "Host(`rubiks-preprod.home.tabularium.fr`)"
         service: rubiks-preprod
     services:
       rubiks-preprod:
         loadBalancer:
           servers:
             - url: "http://host.docker.internal:8092"
   ```

   Then run `docker restart proxy-traefik-1`: the file is mounted alone, and Traefik misses an editor that rewrites it.\
   The wildcard DNS and certificate `*.home.tabularium.fr` already cover this name.
5. Check the decision of the agent, which changes nothing, then write the agent and load it:

   ```bash
   DEPLOY_TARGET=preprod DEPLOY_DIR=~/Server/rubiks-companion-preprod DRY_RUN=1 bash docker/deploy/pull-deploy.sh
   sed "s|__HOME__|$HOME|g" docker/deploy/rubiks-companion-preprod.deploy.plist \
     > ~/Library/LaunchAgents/rubiks-companion-preprod.deploy.plist
   launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/rubiks-companion-preprod.deploy.plist
   ```

   The dry run must say `decision: deploy` for the digest of `api:preprod`.

   It reads the Telegram bot of prod, in `~/.config/rubiks-companion-deploy/env`.

Within 5 minutes, Telegram says `vX.Y.Z-rc.N en ligne`.\
As for prod, never edit a committed file in this clone.
