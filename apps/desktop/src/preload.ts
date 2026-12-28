import { contextBridge, ipcRenderer } from 'electron';

const config = ipcRenderer.sendSync('shell:config') as { apiOrigin: string; version: string };

// The contract of the web app's core/platform/native-shell.ts, the only door to the main process.
contextBridge.exposeInMainWorld('nativeShell', {
  platform: 'desktop',
  apiOrigin: config.apiOrigin,
  version: config.version,
  readToken: (): Promise<string | null> => ipcRenderer.invoke('shell:read-token'),
  saveToken: (token: string | null): Promise<void> => ipcRenderer.invoke('shell:save-token', token),
  updates: {
    downloadOnly: ipcRenderer.sendSync('shell:download-only') as boolean,
    // The download may end before the page listens: it asks for one already done too.
    onReady: (listener: (version: string) => void): void => {
      ipcRenderer.on('shell:update-ready', (_event, version: string) => listener(version));
      void ipcRenderer.invoke('shell:pending-update').then((version: string | null) => {
        if (version) {
          listener(version);
        }
      });
    },
    install: (): Promise<void> => ipcRenderer.invoke('shell:install-update'),
  },
});
