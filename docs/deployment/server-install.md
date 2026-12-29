---
name: server-install
description: "Install the stack and the pull deploy agent on the server, and add the nginx entry."
related:
  - release-flow.md
  - manual-steps.md
  - operate.md
  - ../architecture/proxy.md
---

# Install on the server

1. Clone the repository into `~/Server/rubiks-companion`.
2. Create `.env.prod.local` there, with real values for `APP_SECRET`, `DATABASE_PASSWORD` and `DATABASE_OWNER_PASSWORD`, and `HTTP_PORT` if 8090 is taken.\
   The deploy refuses to run while a secret is still `change-me`.
3. In the server's nginx, add `rubiks.home.tabularium.fr`, proxied to `http://host.docker.internal:<HTTP_PORT>`.\
   nginx runs in a container, where `127.0.0.1` is the container itself.\
   The wildcard DNS `*.home.tabularium.fr` and the nginx certificate already cover this name.
4. Write the Telegram bot token and chat id in `~/.config/rubiks-companion-deploy/env`, readable by you only (`chmod 600`):

   ```
   TELEGRAM_BOT_TOKEN=<token>
   TELEGRAM_CHAT_ID=<chat id>
   ```

   Use the server's alert bot, the one Uptime Kuma and Diun already use.
5. Write the agent, then load it:

   ```bash
   sed "s|__HOME__|$HOME|g" docker/deploy/rubiks-companion.deploy.plist \
     > ~/Library/LaunchAgents/rubiks-companion.deploy.plist
   launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/rubiks-companion.deploy.plist
   ```

It runs as a LaunchAgent, in the session of the user who runs Docker: no `sudo`.\
Never edit a committed file in this checkout: the deploy runs `git checkout` on each release, and a local change makes it fail.
