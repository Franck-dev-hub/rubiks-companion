import type { BrowserWindow } from 'electron';

// The desktop code of this project alone, called before the window loads its page.
// Its own preload script: window.webContents.session.registerPreloadScript().
export function extendWindow(window: BrowserWindow): void {
  // Chromium's Bluetooth on Linux never gets the cube's moves.
  // Required here, not imported: no other system loads the native module.
  if (process.platform === 'linux') {
    (require('./project/bluetooth') as typeof import('./project/bluetooth')).linkCubeBluetooth(window);
  }
}
