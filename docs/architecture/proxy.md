---
name: proxy
description: "Caddy is the single entry point, behind the server's Traefik in prod."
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

A route of this app goes in `docker/caddy/routes.d/project.caddy`.

## Prod

Caddy speaks HTTP only, on `127.0.0.1:${HTTP_PORT}`.\
The server's Traefik terminates TLS on port 8443 and forwards to that port.

The preprod runs the same Caddy on `127.0.0.1:8092`, from `proxy.preprod.Caddyfile`: a basic auth in front of every route.\
The public nginx of the server also serves it on `rubiks-preprod.tabularium.fr`, without `/admin` nor `/api/docs`: the rc apps and the sign-in with Google work outside the home.\
Both Caddyfiles import their routes from `proxy.routes.caddy`.

## Why

card-vault's stack owns ports 80 and 443 on the server, so this stack publishes neither.\
The Traefik of the server already serves HTTPS for its private services, and Web Bluetooth needs HTTPS on a phone.\
Prod is reachable from the home network and the VPN only: the box does not forward port 8443.

## Revisit if

- Open registration works (`../roadmap/later.md`): the app then goes public, through the public nginx of the server, as card-vault's preprod.
- The server stops using Traefik: Caddy would then need its own TLS, behind a proxy shared with card-vault.
