import type { BrowserWindow } from 'electron';

// The desktop code of this project alone, called before the window loads its page.
// Its own preload script: window.webContents.session.registerPreloadScript().
export function extendWindow(_window: BrowserWindow): void {}
