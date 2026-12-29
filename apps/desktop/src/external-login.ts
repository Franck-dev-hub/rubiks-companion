import { BrowserWindow, ipcMain, shell } from 'electron';
import { Server, createServer } from 'node:http';
import { AddressInfo } from 'node:net';

const PATH = '/external-login';
const TEN_MINUTES = 10 * 60 * 1000;

// The browser comes back to a page this app serves on the loopback, for one login (RFC 8252).
export function handleExternalLogin(origin: string): void {
  let server: Server | null = null;

  ipcMain.handle('shell:external-return', (_event, message: unknown) => {
    server?.close();
    server = listen(typeof message === 'string' ? message : '', (url) => {
      server?.close();
      server = null;
      const [window] = BrowserWindow.getAllWindows();
      window?.webContents.send('shell:external-returned', url);
      window?.restore();
      window?.focus();
    });
    const listening = server;

    return new Promise<string>((resolve, reject) => {
      listening.once('error', reject);
      // Port 0 takes a free one, on the loopback only: the network never sees it.
      listening.listen(0, '127.0.0.1', () =>
        resolve(`http://127.0.0.1:${(listening.address() as AddressInfo).port}${PATH}`),
      );
      setTimeout(() => listening.close(), TEN_MINUTES).unref();
    });
  });

  ipcMain.handle('shell:external-open', (_event, url: unknown) => {
    if (typeof url !== 'string' || !url.startsWith(`${origin}/api/auth/external/`)) {
      throw new Error('Only a login of the site opens here.');
    }

    return shell.openExternal(url);
  });
}

function listen(message: string, onReturn: (url: string) => void): Server {
  return createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1');
    if (request.method !== 'GET' || url.pathname !== PATH) {
      response.writeHead(404).end();

      return;
    }
    response.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'",
      'Referrer-Policy': 'no-referrer',
      Connection: 'close',
    });
    response.end(`<!doctype html><meta charset="utf-8"><title>Rubik's Companion</title><p>${escape(message)}</p>`);
    onReturn(url.href);
  });
}

function escape(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
}
