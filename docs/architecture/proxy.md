---
name: proxy
description: "Caddy is the single entry point, behind a Cloudflare tunnel in prod."
related:
  - stack.md
  - ../deployment/server-install.md
---

# Proxy

Caddy is the single entry point, and serves the web app and the API from one origin.\
The FrankenPHP container embeds its own Caddy on port 8000.

| Prefix       | Target             | Port            |
|--------------|--------------------|-----------------|
| `/api/*`     | api (FrankenPHP)   | 8000            |
| `/bundles/*` | api (FrankenPHP)   | 8000            |
| `/`          | frontend (Angular) | 80, 4200 in dev |

`/health` is not routed: the deploy agent probes it inside the api container.

## Prod

Caddy speaks HTTP only, on `127.0.0.1:${HTTP_PORT}`.\
The Cloudflare tunnel terminates TLS and forwards to that port.

## Why

card-vault's stack owns ports 80 and 443 on the server, so this stack publishes neither.\
The tunnel gives HTTPS without opening a port, and Web Bluetooth needs HTTPS on a phone.

## Revisit if

- The server stops using a Cloudflare tunnel: Caddy would then need its own TLS, behind a proxy shared with card-vault.
