import { Observable } from 'rxjs';
import { FoundCube } from './cube-driver';
import { CubeBluetoothBridge, desktopBluetooth } from './desktop-bluetooth';
import { NativeDevice, ScanFilter } from './native-bluetooth';

const GAN = { id: 'hci0/dev_AB_CD_EF_01_23_45', name: 'GAN-1A2B', address: 'AB:CD:EF:01:23:45' };
const MOYU = { id: 'hci0/dev_01_02_03_04_05_06', name: 'WCU_MY32', address: '01:02:03:04:05:06' };

function fakeBridge() {
  let found: (device: NativeDevice) => void = () => undefined;
  let finish: (device: NativeDevice | null) => void = () => undefined;
  let fail: (error: Error) => void = () => undefined;
  const bridge = {
    available: vi.fn(async () => true),
    scan: vi.fn(
      () =>
        new Promise<NativeDevice | null>((resolve, reject) => {
          finish = resolve;
          fail = reject;
        }),
    ),
    choose: vi.fn(async (id: string) => finish([GAN, MOYU].find((each) => each.id === id)!)),
    cancel: vi.fn(async () => finish(null)),
    connect: vi.fn(async () => undefined),
    disconnect: vi.fn(async () => undefined),
    services: vi.fn(async () => []),
    characteristics: vi.fn(async () => []),
    read: vi.fn(async () => new Uint8Array()),
    write: vi.fn(async () => undefined),
    startNotifications: vi.fn(async () => undefined),
    stopNotifications: vi.fn(async () => undefined),
    onFound: (listener: typeof found) => (found = listener),
    onNotification: vi.fn(),
    onDisconnected: vi.fn(),
  } satisfies CubeBluetoothBridge;

  return {
    bridge,
    found: (device: NativeDevice) => found(device),
    fail: (error: Error) => fail(error),
  };
}

// Records each list the panel would show, and answers with the choice given.
function chooser(answer: Promise<string | null>) {
  const lists: FoundCube[][] = [];
  const choose = vi.fn((cubes: Observable<FoundCube[]>) => {
    cubes.subscribe((list) => lists.push(list));

    return answer;
  });

  return { lists, choose };
}

describe('desktopBluetooth', () => {
  it('searches by name only, lists each cube once, and gives the chosen one with its address', async () => {
    const fake = fakeBridge();
    let pick: (id: string) => void = () => undefined;
    const { lists, choose } = chooser(new Promise((resolve) => (pick = resolve)));
    const client = desktopBluetooth(fake.bridge, choose);

    const request = client.requestDevice(
      [{ namePrefix: 'GAN' }, { name: 'WCU_MY32' }, { manufacturerData: [] } as ScanFilter],
      ['6e400001-b5a3-f393-e0a9-e50e24dc4179'],
    );
    fake.found(GAN);
    fake.found(MOYU);
    fake.found(GAN);
    pick(GAN.id);

    expect(await request).toEqual(GAN);
    expect(fake.bridge.scan).toHaveBeenCalledWith(
      [{ namePrefix: 'GAN' }, { name: 'WCU_MY32' }],
      ['6e400001-b5a3-f393-e0a9-e50e24dc4179'],
    );
    expect(fake.bridge.choose).toHaveBeenCalledWith(GAN.id);
    expect(lists.at(-1)).toEqual([
      { id: GAN.id, name: 'GAN-1A2B' },
      { id: MOYU.id, name: 'WCU_MY32' },
    ]);
  });

  it('throws what a closed browser chooser throws once cancelled', async () => {
    const fake = fakeBridge();
    const client = desktopBluetooth(fake.bridge, chooser(Promise.resolve(null)).choose);

    await expect(client.requestDevice([{ namePrefix: 'GAN' }], [])).rejects.toMatchObject({
      name: 'NotFoundError',
    });
    expect(fake.bridge.cancel).toHaveBeenCalled();
  });

  it('fails as any connection does when the search ends without a choice', async () => {
    const fake = fakeBridge();
    const client = desktopBluetooth(fake.bridge, chooser(new Promise(() => undefined)).choose);

    const request = client.requestDevice([{ namePrefix: 'GAN' }], []);
    fake.fail(new Error('requestDevice error: no devices found'));

    await expect(request).rejects.toThrow('no devices found');
  });

  it('ignores a cube found once the search is over', async () => {
    const fake = fakeBridge();
    const first = chooser(Promise.resolve(null));
    const client = desktopBluetooth(fake.bridge, first.choose);
    await client.requestDevice([{ namePrefix: 'GAN' }], []).catch(() => undefined);

    fake.found(GAN);
    expect(first.lists).toEqual([[]]);
  });

  it('leaves Bluetooth itself, notifications and disconnections to the bridge', async () => {
    const fake = fakeBridge();
    const client = desktopBluetooth(fake.bridge, chooser(Promise.resolve(null)).choose);
    const bytes = new Uint8Array([1]);

    fake.bridge.available.mockResolvedValue(false);
    expect(await client.available()).toBe(false);
    await client.write(GAN.id, 'service', 'characteristic', bytes, true);
    await client.startNotifications(GAN.id, 'service', 'characteristic');
    await client.disconnect(GAN.id);
    const listener = vi.fn();
    client.onNotification(listener);
    client.onDisconnected(listener);

    expect(fake.bridge.write).toHaveBeenCalledWith(
      GAN.id,
      'service',
      'characteristic',
      bytes,
      true,
    );
    expect(fake.bridge.startNotifications).toHaveBeenCalledWith(
      GAN.id,
      'service',
      'characteristic',
    );
    expect(fake.bridge.disconnect).toHaveBeenCalledWith(GAN.id);
    expect(fake.bridge.onNotification).toHaveBeenCalledWith(listener);
    expect(fake.bridge.onDisconnected).toHaveBeenCalledWith(listener);
  });
});
