import type { BleClientInterface } from '@capacitor-community/bluetooth-le';
import { NativeBluetoothClient, canonicalUuid } from './native-bluetooth';

declare global {
  interface Window {
    // Capacitor's bridge, injected by the Android app before the page loads.
    Capacitor?: { isPluginAvailable(name: string): boolean };
  }
}

// An app built before the plugin has no Bluetooth: the cube stays unsupported there.
export function hasAndroidBluetooth(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.nativeShell?.platform === 'android' &&
    window.Capacitor?.isPluginAvailable('BluetoothLe') === true
  );
}

// The plugin rejects with a message alone: the service reads Web Bluetooth's errors.
function webError(error: unknown): unknown {
  const message = error instanceof Error ? error.message : '';
  if (message === 'Permission denied.') {
    return new DOMException(message, 'NotAllowedError');
  }

  return message === 'requestDevice cancelled.'
    ? new DOMException(message, 'NotFoundError')
    : error;
}

function bytes(value: DataView): Uint8Array {
  return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
}

export function androidBluetooth(
  // Loaded on the first connection, with Capacitor's core: the site's first load stays as it was.
  load: () => Promise<BleClientInterface> = async () =>
    (await import('@capacitor-community/bluetooth-le')).BleClient,
): NativeBluetoothClient {
  let notify: Parameters<NativeBluetoothClient['onNotification']>[0] = () => undefined;
  let disconnected: (deviceId: string) => void = () => undefined;
  let ready: Promise<BleClientInterface> | null = null;
  // Asks for "Nearby devices" alone, not the location, and only on the first connection.
  const ble = () =>
    (ready ??= load()
      .then(async (client) => {
        await client.initialize({ androidNeverForLocation: true });

        return client;
      })
      .catch((error: unknown) => {
        ready = null;
        throw webError(error);
      }));

  return {
    available: async () => (await ble()).isEnabled(),
    async requestDevice(_filters, optionalServices) {
      try {
        // No name filter: the plugin takes one prefix, which would hide the other brands.
        const { deviceId, name } = await (await ble()).requestDevice({ optionalServices });

        // Android's device id is its MAC address.
        return { id: deviceId, name: name ?? '', address: deviceId };
      } catch (error) {
        throw webError(error);
      }
    },
    connect: async (deviceId) => (await ble()).connect(deviceId, (id) => disconnected(id)),
    disconnect: async (deviceId) => (await ble()).disconnect(deviceId),
    services: async (deviceId) =>
      (await (await ble()).getServices(deviceId)).map((service) => service.uuid),
    async characteristics(deviceId, service) {
      const found = (await (await ble()).getServices(deviceId)).find(
        (each) => canonicalUuid(each.uuid) === canonicalUuid(service),
      );

      return (found?.characteristics ?? []).map(({ uuid, properties }) => ({
        uuid,
        properties: { ...properties },
      }));
    },
    read: async (deviceId, service, characteristic) =>
      bytes(await (await ble()).read(deviceId, service, characteristic)),
    async write(deviceId, service, characteristic, value, withResponse) {
      const client = await ble();
      const data = new DataView(value.buffer, value.byteOffset, value.byteLength);
      await (withResponse
        ? client.write(deviceId, service, characteristic, data)
        : client.writeWithoutResponse(deviceId, service, characteristic, data));
    },
    startNotifications: async (deviceId, service, characteristic) =>
      (await ble()).startNotifications(deviceId, service, characteristic, (value) =>
        notify(deviceId, service, characteristic, bytes(value)),
      ),
    stopNotifications: async (deviceId, service, characteristic) =>
      (await ble()).stopNotifications(deviceId, service, characteristic),
    onNotification: (listener) => (notify = listener),
    onDisconnected: (listener) => (disconnected = listener),
  };
}
