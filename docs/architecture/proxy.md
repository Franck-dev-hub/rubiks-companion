---
name: proxy
description: "Caddy is the single entry point, behind the server's nginx in prod."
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
The server's nginx terminates TLS and forwards to that port.

The preprod runs the same Caddy on `127.0.0.1:8092`, from `proxy.preprod.Caddyfile`: a basic auth in front of every route.\
Both Caddyfiles import their routes from `proxy.routes.caddy`.

## Why

card-vault's stack owns ports 80 and 443 on the server, so this stack publishes neither.\
The nginx of the server already serves HTTPS for its other services, and Web Bluetooth needs HTTPS on a phone.\
The app is reachable from the home network and the VPN only.

## Revisit if

- The app goes public (stage 7): a tunnel or another way in is then needed.
- The server stops using nginx: Caddy would then need its own TLS, behind a proxy shared with card-vault.
