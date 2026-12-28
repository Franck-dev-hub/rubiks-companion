import { net, protocol } from 'electron';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const SCHEME = 'app';
export const HOST = 'rubiks-companion';
export const ORIGIN = `${SCHEME}://${HOST}`;

// A standard, secure scheme gives the page a real origin: the API's CORS list names it.
export function registerScheme(): void {
  protocol.registerSchemesAsPrivileged([
    { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
  ]);
}

// Serves the bundled web build, and its index.html for a route such as /fr/settings.
export function serveWebApp(root: string): void {
  protocol.handle(SCHEME, (request) => {
    const { host, pathname } = new URL(request.url);
    const file = path.normalize(path.join(root, decodeURIComponent(pathname)));
    if (host !== HOST || !file.startsWith(root + path.sep)) {
      return new Response(null, { status: 404 });
    }
    const target = existsSync(file) && statSync(file).isFile() ? file : path.join(root, 'index.html');

    return net.fetch(pathToFileURL(target).toString());
  });
}
