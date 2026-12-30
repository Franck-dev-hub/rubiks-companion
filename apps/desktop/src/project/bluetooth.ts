import { BrowserWindow, IpcMainInvokeEvent, ipcMain } from 'electron';
import path from 'node:path';
import { Bluetooth, bluetooth } from 'webbluetooth';
import { AdapterEmitter } from 'webbluetooth/index.js';
import { ORIGIN } from '../web-protocol';

// The system's Bluetooth for the page, on Linux, where Chromium's never gets the cube's moves.
// Its contract is the web app's shared/cube/desktop-bluetooth.ts.

interface Characteristic {
  uuid: string;
  properties: Record<string, boolean>;
  value?: DataView;
  readValue(): Promise<DataView>;
  writeValueWithResponse(value: Uint8Array): Promise<void>;
  writeValueWithoutResponse(value: Uint8Array): Promise<void>;
  startNotifications(): Promise<unknown>;
  stopNotifications(): Promise<unknown>;
  addEventListener(type: string, listener: () => void): void;
}

interface Service {
  uuid: string;
  getCharacteristics(): Promise<Characteristic[]>;
}

interface Device {
  id: string;
  name?: string;
  gatt: {
    connected: boolean;
    connect(): Promise<unknown>;
    disconnect(): void;
    getPrimaryServices(): Promise<Service[]>;
  };
  addEventListener(type: string, listener: () => void): void;
}

interface Link {
  window: BrowserWindow;
  search: { choices: Map<string, () => void>; cancel: () => void } | null;
  // The device the last search chose: the only one the page may reach.
  devices: Map<string, Device>;
  services: Map<string, Service>;
  characteristics: Map<string, Characteristic>;
  notified: WeakSet<Characteristic>;
}

const CHANNEL = 'cube-bluetooth:';
// webbluetooth ends its own search after 10 seconds unless told otherwise.
const SEARCH_SECONDS = 30;
// "castor desktop:dev" sets it: the terminal then shows where a connection stops.
const DEV = process.env['TABULA_API_ORIGIN'] !== undefined;

const links = new Map<number, Link>();
let linked = false;

function log(message: string): void {
  if (DEV) {
    console.log(`[cube-bluetooth] ${message}`);
  }
}

// BlueZ names a device after its address, such as hci0/dev_AB_CD_EF_01_23_45.
function addressOf(id: string): string | null {
  return id.match(/[0-9a-f]{2}(?:[:_][0-9a-f]{2}){5}/i)?.[0].replace(/_/g, ':').toUpperCase() ?? null;
}

function describe(device: Device): { id: string; name: string; address: string | null } {
  return { id: device.id, name: device.name ?? '', address: addressOf(device.id) };
}

function text(value: unknown): string {
  if (typeof value !== 'string' || value === '') {
    throw new TypeError('Expected a non-empty string.');
  }

  return value;
}

// Without a name, a search would list every device in range.
function nameFilter(filter: unknown): { name?: string; namePrefix?: string } {
  const { name, namePrefix } = (filter ?? {}) as { name?: unknown; namePrefix?: unknown };
  if (name === undefined && namePrefix === undefined) {
    throw new TypeError('A search needs name filters.');
  }

  return {
    name: name === undefined ? undefined : text(name),
    namePrefix: namePrefix === undefined ? undefined : text(namePrefix),
  };
}

function bytes(view: DataView): Uint8Array {
  return new Uint8Array(view.buffer, view.byteOffset, view.byteLength).slice();
}

function endSearch(link: Link): void {
  link.search?.cancel();
  for (const device of link.devices.values()) {
    device.gatt.disconnect();
  }
  link.devices.clear();
}

// Keyed by device id, then service and characteristic UUIDs.
function known<T>(map: Map<string, T>, ...key: unknown[]): T {
  const found = map.get(key.map(text).join(' '));
  if (found === undefined) {
    throw new Error('Unknown device, service or characteristic.');
  }

  return found;
}

function send(link: Link, channel: string, ...args: unknown[]): void {
  if (!link.window.isDestroyed()) {
    link.window.webContents.send(CHANNEL + channel, ...args);
  }
}

// Only the bundled app may call, and webbluetooth rejects with strings, which IPC would lose.
function handle(name: string, run: (link: Link, ...args: unknown[]) => unknown): void {
  ipcMain.handle(CHANNEL + name, async (event: IpcMainInvokeEvent, ...args: unknown[]) => {
    const link = links.get(event.sender.id);
    if (link === undefined || !event.senderFrame?.url.startsWith(ORIGIN + '/')) {
      throw new Error('Refused.');
    }
    try {
      return await run(link, ...args);
    } catch (error) {
      throw error instanceof Error ? error : new Error(String(error));
    }
  });
}

// webbluetooth only notices a disconnection it was asked for: the cube switched off goes unseen.
function followDisconnections(): void {
  void new AdapterEmitter()
    .addDisconnect(0, (id) => {
      for (const link of links.values()) {
        link.devices.get(id)?.gatt.disconnect();
      }
    })
    .catch((error: unknown) => log(`disconnections not followed: ${String(error)}`));
}

function listen(): void {
  handle('available', () => bluetooth.getAvailability().catch(() => false));

  handle('scan', (link, filters, optionalServices) => {
    if (!Array.isArray(filters) || filters.length === 0 || !Array.isArray(optionalServices)) {
      throw new TypeError('A search needs name filters.');
    }
    const options = { filters: filters.map(nameFilter), optionalServices: optionalServices.map(text) };
    endSearch(link);

    return new Promise((resolve, reject) => {
      const choices = new Map<string, () => void>();
      // One per search: a cancelled one keeps its timer, which must not stop the next search.
      const scanner = new Bluetooth({
        scanTime: SEARCH_SECONDS,
        deviceFound: (device: Device, select) => {
          choices.set(device.id, select);
          log(`found ${device.name ?? 'a device'}`);
          send(link, 'found', describe(device));

          return false;
        },
      });
      const search = {
        choices,
        // It stops scanning on cancelRequest(), but never settles: the bridge answers for it.
        cancel: () => {
          scanner.cancelRequest();
          resolve(null);
        },
      };
      link.search = search;
      scanner
        .requestDevice(options)
        .then((device: Device) => {
          link.devices.set(device.id, device);
          resolve(describe(device));
        }, reject)
        .finally(() => {
          if (link.search === search) {
            link.search = null;
          }
        });
    });
  });

  handle('choose', (link, id) => link.search?.choices.get(text(id))?.());
  handle('cancel', (link) => link.search?.cancel());

  handle('connect', async (link, id) => {
    const target = known(link.devices, id);
    if (target.gatt.connected) {
      return;
    }
    await target.gatt.connect();
    link.services.clear();
    link.characteristics.clear();
    // webbluetooth drops a device's listeners once it disconnects.
    target.addEventListener('gattserverdisconnected', () => {
      log('disconnected');
      send(link, 'disconnected', target.id);
    });
    log('connected');
  });

  handle('disconnect', (link, id) => known(link.devices, id).gatt.disconnect());

  handle('services', async (link, id) => {
    const services = await known(link.devices, id).gatt.getPrimaryServices();
    for (const service of services) {
      link.services.set([id, service.uuid].join(' '), service);
    }

    return services.map((service) => service.uuid);
  });

  handle('characteristics', async (link, id, uuid) => {
    const characteristics = await known(link.services, id, uuid).getCharacteristics();
    for (const each of characteristics) {
      link.characteristics.set([id, uuid, each.uuid].join(' '), each);
    }

    return characteristics.map(({ uuid, properties }) => ({ uuid, properties: { ...properties } }));
  });

  handle('read', async (link, id, service, uuid) =>
    bytes(await known(link.characteristics, id, service, uuid).readValue()),
  );

  handle('write', (link, id, service, uuid, value, withResponse) => {
    if (!(value instanceof Uint8Array)) {
      throw new TypeError('Expected bytes.');
    }
    const target = known(link.characteristics, id, service, uuid);

    return withResponse === true
      ? target.writeValueWithResponse(value)
      : target.writeValueWithoutResponse(value);
  });

  handle('start-notifications', async (link, id, service, uuid) => {
    const target = known(link.characteristics, id, service, uuid);
    if (!link.notified.has(target)) {
      link.notified.add(target);
      let first = true;
      target.addEventListener('characteristicvaluechanged', () => {
        if (first) {
          first = false;
          log('first notification');
        }
        if (target.value !== undefined) {
          send(link, 'notification', id, service, uuid, bytes(target.value));
        }
      });
    }
    await target.startNotifications();
    log('notifications on');
  });

  handle('stop-notifications', async (link, id, service, uuid) => {
    await known(link.characteristics, id, service, uuid).stopNotifications();
  });

  followDisconnections();
}

export function linkCubeBluetooth(window: BrowserWindow): void {
  if (!linked) {
    linked = true;
    listen();
    window.webContents.session.registerPreloadScript({
      type: 'frame',
      id: 'cube-bluetooth',
      filePath: path.join(__dirname, 'preload.js'),
      matches: [`${ORIGIN}/*`],
    });
  }
  const id = window.webContents.id;
  const link: Link = {
    window,
    search: null,
    devices: new Map(),
    services: new Map(),
    characteristics: new Map(),
    notified: new WeakSet(),
  };
  links.set(id, link);
  window.on('closed', () => {
    endSearch(link);
    links.delete(id);
  });
}
