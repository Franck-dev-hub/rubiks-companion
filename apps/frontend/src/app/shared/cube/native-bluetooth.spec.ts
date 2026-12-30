import {
  BluetoothOffError,
  NativeBluetoothClient,
  addressOf,
  canonicalUuid,
  nativeBluetooth,
} from './native-bluetooth';

const SERVICE = '6e400001-b5a3-f393-e0a9-e50e24dc4179';
const STATE = '28be4cb6-cd67-11e9-a32f-2a2ae2dbcce4';

function fakeClient() {
  let notify: Parameters<NativeBluetoothClient['onNotification']>[0] = () => undefined;
  let disconnected: (deviceId: string) => void = () => undefined;
  const client = {
    available: vi.fn(async () => true),
    requestDevice: vi.fn(async () => ({
      id: 'hci0/dev_AB_CD_EF_01_23_45',
      name: 'GAN-1A2B',
      address: 'AB:CD:EF:01:23:45' as string | null,
    })),
    connect: vi.fn(async () => undefined),
    disconnect: vi.fn(async () => undefined),
    services: vi.fn(async () => [SERVICE.toUpperCase(), '0000180a-0000-1000-8000-00805f9b34fb']),
    characteristics: vi.fn(async () => [{ uuid: STATE, properties: { notify: true } }]),
    read: vi.fn(async () => new Uint8Array([7, 8])),
    write: vi.fn(async () => undefined),
    startNotifications: vi.fn(async () => undefined),
    stopNotifications: vi.fn(async () => undefined),
    onNotification: (listener: typeof notify) => (notify = listener),
    onDisconnected: (listener: typeof disconnected) => (disconnected = listener),
  } satisfies NativeBluetoothClient;

  return {
    client,
    notify: (...args: Parameters<typeof notify>) => notify(...args),
    disconnected: (deviceId: string) => disconnected(deviceId),
  };
}

async function connected(fake = fakeClient()) {
  const device = await nativeBluetooth(fake.client).requestDevice({
    filters: [{ namePrefix: 'GAN' }],
    optionalServices: [SERVICE, 0x180a],
  });
  await device.gatt.connect();
  const service = await device.gatt.getPrimaryService(SERVICE);
  const characteristic = await service.getCharacteristic(STATE);

  return { fake, device, service, characteristic };
}

describe('nativeBluetooth', () => {
  it('finds a device, its services and characteristics as Web Bluetooth does', async () => {
    const { fake, device, service, characteristic } = await connected();

    expect(fake.client.requestDevice).toHaveBeenCalledWith(
      [{ namePrefix: 'GAN' }],
      [SERVICE, '0000180a-0000-1000-8000-00805f9b34fb'],
    );
    expect([device.id, device.name, device.gatt.connected]).toEqual([
      'hci0/dev_AB_CD_EF_01_23_45',
      'GAN-1A2B',
      true,
    ]);
    expect('watchAdvertisements' in device).toBe(false);
    expect((await device.gatt.getPrimaryServices()).map((each) => each.uuid)).toEqual([
      SERVICE,
      '0000180a-0000-1000-8000-00805f9b34fb',
    ]);
    expect([service.uuid, characteristic.uuid, characteristic.properties]).toEqual([
      SERVICE,
      STATE,
      { notify: true },
    ]);
    expect(await service.getCharacteristic(STATE)).toBe(characteristic);
    await expect(device.gatt.getPrimaryService(0x1234)).rejects.toMatchObject({
      name: 'NotFoundError',
    });
  });

  it('gives the address the system knows, and none for a browser device', async () => {
    const { fake, device } = await connected();
    expect(addressOf(device)).toBe('AB:CD:EF:01:23:45');
    expect(addressOf({})).toBeNull();

    fake.client.requestDevice.mockResolvedValueOnce({ id: 'x', name: 'GAN', address: null });
    const unknown = await nativeBluetooth(fake.client).requestDevice({
      filters: [{ name: 'GAN' }],
    });
    expect(addressOf(unknown)).toBeNull();
  });

  it('passes notifications on to the characteristic listening', async () => {
    const { fake, characteristic } = await connected();
    const values: number[][] = [];
    characteristic.addEventListener('characteristicvaluechanged', (event) => {
      const { value } = event.target as typeof characteristic;
      values.push([value!.getUint8(0), value!.byteLength]);
    });

    await characteristic.startNotifications();
    fake.notify('hci0/dev_AB_CD_EF_01_23_45', SERVICE.toUpperCase(), STATE, new Uint8Array([5]));
    fake.notify('another', SERVICE, STATE, new Uint8Array([6]));
    await characteristic.stopNotifications();

    expect(fake.client.startNotifications).toHaveBeenCalledWith(
      'hci0/dev_AB_CD_EF_01_23_45',
      SERVICE,
      STATE,
    );
    expect(fake.client.stopNotifications).toHaveBeenCalled();
    expect(values).toEqual([[5, 1]]);
  });

  it('reads and writes bytes, with or without a response', async () => {
    const { fake, characteristic } = await connected();

    expect((await characteristic.readValue()).getUint8(1)).toBe(8);
    await characteristic.writeValueWithoutResponse(new Uint8Array([1, 2, 3]).subarray(1));
    await characteristic.writeValue(new Uint8Array([4]).buffer);

    expect(fake.client.write.mock.calls).toEqual([
      ['hci0/dev_AB_CD_EF_01_23_45', SERVICE, STATE, new Uint8Array([2, 3]), false],
      ['hci0/dev_AB_CD_EF_01_23_45', SERVICE, STATE, new Uint8Array([4]), true],
    ]);
  });

  it('tells a disconnection once, whether the system saw it or the app asked for it', async () => {
    const { fake, device } = await connected();
    const lost = vi.fn();
    device.addEventListener('gattserverdisconnected', lost);

    fake.disconnected('hci0/dev_AB_CD_EF_01_23_45');
    fake.disconnected('hci0/dev_AB_CD_EF_01_23_45');
    expect([lost.mock.calls.length, device.gatt.connected]).toEqual([1, false]);

    await device.gatt.connect();
    device.gatt.disconnect();
    expect(lost).toHaveBeenCalledTimes(2);
    expect(fake.client.disconnect).toHaveBeenCalledWith('hci0/dev_AB_CD_EF_01_23_45');
  });

  it('says Bluetooth is off before any search', async () => {
    const fake = fakeClient();
    fake.client.available.mockResolvedValue(false);

    await expect(
      nativeBluetooth(fake.client).requestDevice({ filters: [{ namePrefix: 'GAN' }] }),
    ).rejects.toBeInstanceOf(BluetoothOffError);
    expect(fake.client.requestDevice).not.toHaveBeenCalled();
  });
});

describe('canonicalUuid', () => {
  it('gives the full lowercase form of an alias or a UUID', () => {
    expect(canonicalUuid(0x180a)).toBe('0000180a-0000-1000-8000-00805f9b34fb');
    expect(canonicalUuid('FFF0')).toBe('0000fff0-0000-1000-8000-00805f9b34fb');
    expect(canonicalUuid(SERVICE.toUpperCase())).toBe(SERVICE);
  });
});
