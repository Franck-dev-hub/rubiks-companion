import { BrowserWindow, app, ipcMain, shell } from 'electron';
import path from 'node:path';
import { handleExternalLogin } from './external-login';
import { extendWindow } from './project';
import { readSecret, saveSecret } from './token-vault';
import { followUpdates } from './updates';
import { ORIGIN, registerScheme, serveWebApp } from './web-protocol';

const SITE = app.getVersion().includes('-rc.')
  ? 'https://rubiks-preprod.tabularium.fr'
  : 'https://rubiks.home.tabularium.fr:8443';
// "castor desktop:dev" points it at the dev stack.
const API_ORIGIN = process.env['TABULA_API_ORIGIN'] ?? SITE;

registerScheme();

function open(): void {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 360,
    minHeight: 560,
    autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
    },
  });

  // Links to other sites open in the browser: the window only ever shows the bundled app.
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) {
      void shell.openExternal(url);
    }

    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(ORIGIN + '/')) {
      event.preventDefault();
      if (/^https?:/.test(url)) {
        void shell.openExternal(url);
      }
    }
  });

  extendWindow(window);
  void window.loadURL(`${ORIGIN}/`);
}

ipcMain.on('shell:config', (event) => {
  event.returnValue = { apiOrigin: API_ORIGIN, version: app.getVersion() };
});
for (const secret of ['token', 'entry'] as const) {
  ipcMain.handle(`shell:read-${secret}`, () => readSecret(secret));
  ipcMain.handle(`shell:save-${secret}`, (_event, value: unknown) =>
    saveSecret(secret, typeof value === 'string' ? value : null),
  );
}

// One window per user: a second launch brings the first one back.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows();
    window?.restore();
    window?.focus();
  });
  void app.whenReady().then(() => {
    serveWebApp(path.join(__dirname, '..', 'web'));
    handleExternalLogin(API_ORIGIN);
    followUpdates(API_ORIGIN);
    open();
  });
  app.on('window-all-closed', () => app.quit());
}
