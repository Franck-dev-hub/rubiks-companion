import type { BleClientInterface } from '@capacitor-community/bluetooth-le';
import { androidBluetooth, hasAndroidBluetooth } from './android-bluetooth';
import { BluetoothOffError, addressOf, nativeBluetooth } from './native-bluetooth';
import { NativeShell } from '../../core/platform/native-shell';

const SERVICE = '6e400001-b5a3-f393-e0a9-e50e24dc4179';
const STATE = '28be4cb6-cd67-11e9-a32f-2a2ae2dbcce4';
const MAC = 'AB:CD:EF:01:23:45';

// What the Android plugin rejects with: an error carrying its message only.
const rejected = (message: string) => Promise.reject(new Error(message));

function fakeBle() {
  let notify: (value: DataView) => void = () => undefined;
  let disconnected: (deviceId: string) => void = () => undefined;
  const ble = {
    initialize: vi.fn<BleClientInterface['initialize']>(async () => undefined),
    isEnabled: vi.fn(async () => true),
    requestDevice: vi.fn<BleClientInterface['requestDevice']>(async () => ({
      deviceId: MAC,
      name: 'GAN-1A2B',
    })),
    connect: vi.fn(async (_id: string, onDisconnect?: (id: string) => void) => {
      disconnected = onDisconnect ?? disconnected;
    }),
    disconnect: vi.fn(async () => undefined),
    getServices: vi.fn(async () => [
      {
        uuid: SERVICE,
        characteristics: [{ uuid: STATE, properties: { notify: true, write: true } }],
      },
    ]),
    read: vi.fn(async () => new DataView(new Uint8Array([7, 8]).buffer)),
    write: vi.fn<BleClientInterface['write']>(async () => undefined),
    writeWithoutResponse: vi.fn<BleClientInterface['writeWithoutResponse']>(async () => undefined),
    startNotifications: vi.fn(async (...args: [string, string, string, (v: DataView) => void]) => {
      notify = args[3];
    }),
    stopNotifications: vi.fn(async () => undefined),
  };

  return {
    ble,
    load: async () => ble as unknown as BleClientInterface,
    notify: (value: number[]) => notify(new DataView(new Uint8Array(value).buffer)),
    disconnected: () => disconnected(MAC),
  };
}

const request = (bluetooth: ReturnType<typeof nativeBluetooth>) =>
  bluetooth.requestDevice({ filters: [{ namePrefix: 'GAN' }], optionalServices: [SERVICE] });

describe('hasAndroidBluetooth', () => {
  afterEach(() => {
    delete window.nativeShell;
    delete window.Capacitor;
  });

  it('holds in the Android app with the plugin only', () => {
    expect(hasAndroidBluetooth()).toBe(false);

    window.nativeShell = { platform: 'android' } as NativeShell;
    window.Capacitor = { isPluginAvailable: () => false };
    expect(hasAndroidBluetooth()).toBe(false);

    window.Capacitor = { isPluginAvailable: (name) => name === 'BluetoothLe' };
    expect(hasAndroidBluetooth()).toBe(true);
  });
});

describe('androidBluetooth', () => {
  it("opens the phone's list unfiltered, and keeps the MAC as the address", async () => {
    const fake = fakeBle();

    const device = await request(nativeBluetooth(androidBluetooth(fake.load)));

    expect(fake.ble.initialize).toHaveBeenCalledWith({ androidNeverForLocation: true });
    expect(fake.ble.requestDevice).toHaveBeenCalledWith({ optionalServices: [SERVICE] });
    expect([device.id, device.name, addressOf(device)]).toEqual([MAC, 'GAN-1A2B', MAC]);
  });

  it('asks for the permission on the first connection only', async () => {
    const fake = fakeBle();
    const bluetooth = nativeBluetooth(androidBluetooth(fake.load));

    await request(bluetooth);
    await request(bluetooth);

    expect(fake.ble.initialize).toHaveBeenCalledOnce();
  });

  it('turns a refused permission into NotAllowedError, and asks again next time', async () => {
    const fake = fakeBle();
    fake.ble.initialize.mockImplementationOnce(() => rejected('Permission denied.'));
    const bluetooth = nativeBluetooth(androidBluetooth(fake.load));

    await expect(request(bluetooth)).rejects.toMatchObject({ name: 'NotAllowedError' });
    await request(bluetooth);

    expect(fake.ble.initialize).toHaveBeenCalledTimes(2);
  });

  it('says Bluetooth is off', async () => {
    const fake = fakeBle();
    fake.ble.isEnabled.mockResolvedValue(false);

    await expect(request(nativeBluetooth(androidBluetooth(fake.load)))).rejects.toBeInstanceOf(
      BluetoothOffError,
    );
    expect(fake.ble.requestDevice).not.toHaveBeenCalled();
  });

  it("turns a closed list into NotFoundError, as Chrome's chooser", async () => {
    const fake = fakeBle();
    fake.ble.requestDevice.mockImplementation(() => rejected('requestDevice cancelled.'));

    await expect(request(nativeBluetooth(androidBluetooth(fake.load)))).rejects.toMatchObject({
      name: 'NotFoundError',
    });
  });

  it('passes notifications, writes and a cut on', async () => {
    const fake = fakeBle();
    const device = await request(nativeBluetooth(androidBluetooth(fake.load)));
    const lost = vi.fn();
    device.addEventListener('gattserverdisconnected', lost);
    await device.gatt.connect();
    const characteristic = await (
      await device.gatt.getPrimaryService(SERVICE)
    ).getCharacteristic(STATE);
    const received: number[][] = [];
    characteristic.addEventListener('characteristicvaluechanged', () =>
      received.push([...new Uint8Array(characteristic.value!.buffer)]),
    );

    await characteristic.startNotifications();
    fake.notify([1, 2, 3]);
    await characteristic.writeValueWithResponse(new Uint8Array([4]));
    await characteristic.writeValueWithoutResponse(new Uint8Array([5]));
    const read = await characteristic.readValue();
    fake.disconnected();

    expect(received).toEqual([[1, 2, 3]]);
    expect(characteristic.properties).toEqual({ notify: true, write: true });
    expect([...new Uint8Array(fake.ble.write.mock.calls[0][3].buffer)]).toEqual([4]);
    expect([...new Uint8Array(fake.ble.writeWithoutResponse.mock.calls[0][3].buffer)]).toEqual([5]);
    expect([read.getUint8(0), read.getUint8(1)]).toEqual([7, 8]);
    expect([device.gatt.connected, lost.mock.calls.length]).toEqual([false, 1]);
  });
});
