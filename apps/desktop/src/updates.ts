import { BrowserWindow, app, ipcMain, shell } from 'electron';
import { autoUpdater } from 'electron-updater';

const SIX_HOURS = 6 * 60 * 60 * 1000;
// macOS only lets a Developer ID signed app replace itself: the unsigned one sends to the download.
const DOWNLOAD_ONLY = process.platform === 'darwin';

/**
 * Downloads a newer version from the site's /downloads/ in the background.
 * It installs when the app quits, or at once when the user asks.
 */
export function followUpdates(origin: string): void {
  const folder = `${origin}/downloads/${DOWNLOAD_ONLY ? 'macos' : 'desktop'}`;
  let ready: string | null = null;

  ipcMain.on('shell:download-only', (event) => (event.returnValue = DOWNLOAD_ONLY));
  ipcMain.handle('shell:pending-update', () => ready);
  ipcMain.handle('shell:install-update', () =>
    DOWNLOAD_ONLY ? shell.openExternal(`${origin}/`) : autoUpdater.quitAndInstall(),
  );
  // A dev build (0.0.0) would take the last real build served from release/ for an update.
  if (!app.isPackaged || app.getVersion() === '0.0.0') {
    return;
  }

  const announce = (version: string): void => {
    ready = version;
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send('shell:update-ready', version);
    }
  };
  autoUpdater.setFeedURL({ provider: 'generic', url: folder });
  autoUpdater.autoDownload = !DOWNLOAD_ONLY;
  if (DOWNLOAD_ONLY) {
    autoUpdater.on('update-available', ({ version }) => announce(version));
  } else {
    autoUpdater.on('update-downloaded', ({ version }) => announce(version));
  }
  // Offline, or no release yet: the next check tries again.
  autoUpdater.on('error', () => undefined);

  const check = (): void => void autoUpdater.checkForUpdates().catch(() => undefined);
  check();
  setInterval(check, SIX_HOURS);
}
