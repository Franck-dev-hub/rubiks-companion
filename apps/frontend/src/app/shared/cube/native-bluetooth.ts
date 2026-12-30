// The Web Bluetooth contract the cube library calls, over the Bluetooth of an app rather than the browser's.

export interface NativeDevice {
  id: string;
  name: string;
  // The address the system knows the device by, null when it gives none.
  address: string | null;
}

export interface NativeCharacteristic {
  uuid: string;
  properties: Record<string, boolean>;
}

export interface ScanFilter {
  name?: string;
  namePrefix?: string;
}

// Flat calls, addressed by device id and UUID: each app writes its own over its own Bluetooth.
export interface NativeBluetoothClient {
  available(): Promise<boolean>;
  requestDevice(filters: ScanFilter[], optionalServices: string[]): Promise<NativeDevice>;
  connect(deviceId: string): Promise<void>;
  disconnect(deviceId: string): Promise<void>;
  services(deviceId: string): Promise<string[]>;
  characteristics(deviceId: string, service: string): Promise<NativeCharacteristic[]>;
  read(deviceId: string, service: string, characteristic: string): Promise<Uint8Array>;
  write(
    deviceId: string,
    service: string,
    characteristic: string,
    value: Uint8Array,
    withResponse: boolean,
  ): Promise<void>;
  startNotifications(deviceId: string, service: string, characteristic: string): Promise<void>;
  stopNotifications(deviceId: string, service: string, characteristic: string): Promise<void>;
  onNotification(
    listener: (
      deviceId: string,
      service: string,
      characteristic: string,
      value: Uint8Array,
    ) => void,
  ): void;
  onDisconnected(listener: (deviceId: string) => void): void;
}

export class BluetoothOffError extends Error {}

type Uuid = string | number;
type Bytes = ArrayBuffer | ArrayBufferView;

const addresses = new WeakMap<object, string>();

// The address the system gave for a device of an app's own Bluetooth, null for any other.
export function addressOf(device: object): string | null {
  return addresses.get(device) ?? null;
}

// The full lowercase form, as Web Bluetooth's BluetoothUUID gives it for a 16 or 32-bit alias.
export function canonicalUuid(uuid: Uuid): string {
  const text = typeof uuid === 'number' ? uuid.toString(16) : uuid.toLowerCase();

  return /^[0-9a-f]{1,8}$/.test(text)
    ? `${text.padStart(8, '0')}-0000-1000-8000-00805f9b34fb`
    : text;
}

function notFound(what: string): DOMException {
  return new DOMException(`No ${what} matching the UUID.`, 'NotFoundError');
}

function bytes(value: Bytes): Uint8Array {
  return value instanceof ArrayBuffer
    ? new Uint8Array(value.slice(0))
    : new Uint8Array(value.buffer, value.byteOffset, value.byteLength).slice();
}

function view(value: Uint8Array): DataView {
  return new DataView(value.buffer, value.byteOffset, value.byteLength);
}

class Characteristic extends EventTarget {
  value: DataView | null = null;

  constructor(
    private readonly client: NativeBluetoothClient,
    readonly service: Service,
    readonly uuid: string,
    readonly properties: Record<string, boolean>,
  ) {
    super();
  }

  async readValue(): Promise<DataView> {
    this.value = view(await this.client.read(...this.address()));

    return this.value;
  }

  writeValue(value: Bytes): Promise<void> {
    return this.writeValueWithResponse(value);
  }

  writeValueWithResponse(value: Bytes): Promise<void> {
    return this.client.write(...this.address(), bytes(value), true);
  }

  writeValueWithoutResponse(value: Bytes): Promise<void> {
    return this.client.write(...this.address(), bytes(value), false);
  }

  async startNotifications(): Promise<this> {
    await this.client.startNotifications(...this.address());

    return this;
  }

  async stopNotifications(): Promise<this> {
    await this.client.stopNotifications(...this.address());

    return this;
  }

  receive(value: Uint8Array): void {
    this.value = view(value);
    this.dispatchEvent(new Event('characteristicvaluechanged'));
  }

  private address(): [string, string, string] {
    return [this.service.device.id, this.service.uuid, this.uuid];
  }
}

class Service {
  readonly isPrimary = true;

  constructor(
    private readonly adapter: Adapter,
    readonly device: Device,
    readonly uuid: string,
  ) {}

  async getCharacteristics(uuid?: Uuid): Promise<Characteristic[]> {
    const all = await this.adapter.client.characteristics(this.device.id, this.uuid);
    const wanted = uuid === undefined ? null : canonicalUuid(uuid);
    const found = all
      .filter((each) => wanted === null || canonicalUuid(each.uuid) === wanted)
      .map((each) => this.adapter.characteristic(this, canonicalUuid(each.uuid), each.properties));
    if (wanted !== null && found.length === 0) {
      throw notFound('characteristic');
    }

    return found;
  }

  async getCharacteristic(uuid: Uuid): Promise<Characteristic> {
    return (await this.getCharacteristics(uuid))[0];
  }
}

class Server {
  connected = false;

  constructor(
    private readonly adapter: Adapter,
    readonly device: Device,
  ) {}

  async connect(): Promise<this> {
    await this.adapter.client.connect(this.device.id);
    this.connected = true;

    return this;
  }

  // Void, as in the browser, which fires the event for a disconnection it was asked for too.
  disconnect(): void {
    this.lost();
    void this.adapter.client.disconnect(this.device.id).catch(() => undefined);
  }

  lost(): void {
    if (this.connected) {
      this.connected = false;
      this.device.dispatchEvent(new Event('gattserverdisconnected'));
    }
  }

  async getPrimaryServices(uuid?: Uuid): Promise<Service[]> {
    const wanted = uuid === undefined ? null : canonicalUuid(uuid);
    const found = (await this.adapter.client.services(this.device.id))
      .map(canonicalUuid)
      .filter((each) => wanted === null || each === wanted)
      .map((each) => new Service(this.adapter, this.device, each));
    if (wanted !== null && found.length === 0) {
      throw notFound('service');
    }

    return found;
  }

  async getPrimaryService(uuid: Uuid): Promise<Service> {
    return (await this.getPrimaryServices(uuid))[0];
  }
}

// No watchAdvertisements(): the library then asks the address provider, which reads addressOf().
class Device extends EventTarget {
  readonly gatt: Server;

  constructor(
    adapter: Adapter,
    readonly id: string,
    readonly name: string,
  ) {
    super();
    this.gatt = new Server(adapter, this);
  }
}

class Adapter {
  private readonly devices = new Map<string, Device>();
  // One object per characteristic, so the library's listeners get its notifications.
  private readonly characteristics = new Map<string, Characteristic>();

  constructor(readonly client: NativeBluetoothClient) {
    client.onNotification((deviceId, service, characteristic, value) =>
      this.characteristics
        .get([deviceId, canonicalUuid(service), canonicalUuid(characteristic)].join(' '))
        ?.receive(value),
    );
    client.onDisconnected((deviceId) => this.devices.get(deviceId)?.gatt.lost());
  }

  async requestDevice(options: {
    filters?: ScanFilter[];
    optionalServices?: Uuid[];
  }): Promise<Device> {
    if (!(await this.client.available())) {
      throw new BluetoothOffError('Bluetooth is off or missing.');
    }
    const found = await this.client.requestDevice(
      options.filters ?? [],
      (options.optionalServices ?? []).map(canonicalUuid),
    );
    const device = new Device(this, found.id, found.name);
    if (found.address !== null) {
      addresses.set(device, found.address);
    }
    this.devices.set(found.id, device);

    return device;
  }

  characteristic(service: Service, uuid: string, properties: Record<string, boolean>) {
    const key = [service.device.id, service.uuid, uuid].join(' ');
    let characteristic = this.characteristics.get(key);
    if (characteristic === undefined || characteristic.service.device !== service.device) {
      characteristic = new Characteristic(this.client, service, uuid, properties);
      this.characteristics.set(key, characteristic);
    }

    return characteristic;
  }
}

export function nativeBluetooth(client: NativeBluetoothClient): {
  requestDevice: Adapter['requestDevice'];
} {
  const adapter = new Adapter(client);

  return { requestDevice: (options) => adapter.requestDevice(options) };
}
