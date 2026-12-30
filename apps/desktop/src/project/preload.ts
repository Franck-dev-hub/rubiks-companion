import { contextBridge, ipcRenderer } from 'electron';

// The contract of the web app's shared/cube/desktop-bluetooth.ts. Bytes cross as Uint8Array.
const call =
  (name: string) =>
  (...args: unknown[]): Promise<unknown> =>
    ipcRenderer.invoke(`cube-bluetooth:${name}`, ...args);
const on =
  (name: string) =>
  (listener: (...args: unknown[]) => void): void => {
    ipcRenderer.on(`cube-bluetooth:${name}`, (_event, ...args: unknown[]) => listener(...args));
  };

contextBridge.exposeInMainWorld('cubeBluetooth', {
  available: call('available'),
  scan: call('scan'),
  choose: call('choose'),
  cancel: call('cancel'),
  connect: call('connect'),
  disconnect: call('disconnect'),
  services: call('services'),
  characteristics: call('characteristics'),
  read: call('read'),
  write: call('write'),
  startNotifications: call('start-notifications'),
  stopNotifications: call('stop-notifications'),
  onFound: on('found'),
  onNotification: on('notification'),
  onDisconnected: on('disconnected'),
});
