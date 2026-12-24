import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { AddressPrompt, CUBE_DRIVER, CubeDriver, CubeEvent, CubeMove } from './cube-driver';
import { SOLVED_FACELETS, turn } from './facelets';
import { SmartCubeService, bluetoothAddress } from './smart-cube.service';

class FakeCube implements CubeDriver {
  supported = true;
  readonly events = new Subject<CubeEvent>();
  readonly disconnected = vi.fn(async () => undefined);
  readonly stateRequested = vi.fn(async () => undefined);
  readonly markedSolved = vi.fn(async () => undefined);
  askAddress: AddressPrompt | null = null;
  failure: Error | null = null;

  async connect(askAddress: AddressPrompt) {
    this.askAddress = askAddress;
    if (this.failure) {
      throw this.failure;
    }

    return {
      name: 'GAN-1A2B',
      details: { protocol: 'GAN Gen2', address: 'AB:CD:EF:01:23:45' },
      events: this.events,
      requestState: this.stateRequested,
      markSolved: this.markedSolved,
      disconnect: this.disconnected,
    };
  }
}

describe('SmartCubeService', () => {
  let cube: FakeCube;

  function service(): SmartCubeService {
    TestBed.configureTestingModule({ providers: [{ provide: CUBE_DRIVER, useValue: cube }] });

    return TestBed.inject(SmartCubeService);
  }

  beforeEach(() => (cube = new FakeCube()));

  it('connects, asks the state, and follows the moves', async () => {
    const smartCube = service();
    const moves: CubeMove[] = [];
    smartCube.moves.subscribe((move) => moves.push(move));

    await smartCube.connect();
    cube.events.next({ type: 'move', move: 'R', hostMs: 10, cubeMs: 4 });
    cube.events.next({ type: 'move', move: "U'", hostMs: 20, cubeMs: 14 });
    cube.events.next({ type: 'battery', percent: 82 });

    expect(smartCube.status()).toBe('connected');
    expect(smartCube.name()).toBe('GAN-1A2B');
    expect(cube.stateRequested).toHaveBeenCalled();
    expect(smartCube.facelets()).toBe(turn(turn(SOLVED_FACELETS, 'R'), "U'"));
    expect(moves.map((each) => each.move)).toEqual(['R', "U'"]);
    expect(smartCube.battery()).toBe(82);
  });

  it('takes the state the cube reports over the one it worked out', async () => {
    const smartCube = service();
    const scrambled = turn(SOLVED_FACELETS, 'F');

    await smartCube.connect();
    cube.events.next({ type: 'state', facelets: scrambled });
    cube.events.next({ type: 'move', move: "F'", hostMs: 10, cubeMs: null });

    expect(smartCube.facelets()).toBe(SOLVED_FACELETS);
  });

  it('asks the user for the address, and passes it on', async () => {
    const smartCube = service();
    cube.connect = async (askAddress) => {
      expect(await askAddress('GAN-1A2B')).toBe('AB:CD:EF:01:23:45');

      return FakeCube.prototype.connect.call(cube, askAddress);
    };

    const connecting = smartCube.connect();
    await vi.waitFor(() => expect(smartCube.addressFor()).toBe('GAN-1A2B'));
    smartCube.giveAddress('AB:CD:EF:01:23:45');
    await connecting;

    expect(smartCube.addressFor()).toBeNull();
    expect(smartCube.status()).toBe('connected');
  });

  it('says the link was lost, and lets it connect again', async () => {
    const smartCube = service();

    await smartCube.connect();
    cube.events.next({ type: 'disconnected' });
    expect(smartCube.status()).toBe('lost');

    await smartCube.connect();
    expect(smartCube.status()).toBe('connected');
  });

  it('reports a failed connection, but not a closed chooser', async () => {
    const smartCube = service();

    cube.failure = new DOMException('User cancelled', 'NotFoundError');
    await smartCube.connect();
    expect([smartCube.status(), smartCube.failed()]).toEqual(['idle', false]);

    cube.failure = new Error('GATT error');
    await smartCube.connect();
    expect([smartCube.status(), smartCube.failed()]).toEqual(['idle', true]);
  });

  it('gathers what the cube says about itself', async () => {
    const smartCube = service();
    await smartCube.connect();
    cube.events.next({ type: 'hardware', details: { model: 'GAN356 i3', software: '1.2' } });

    expect(smartCube.details()).toEqual({
      protocol: 'GAN Gen2',
      address: 'AB:CD:EF:01:23:45',
      model: 'GAN356 i3',
      software: '1.2',
    });
  });

  it('turns the cube as held, from where it was recentred', async () => {
    const smartCube = service();
    await smartCube.connect();
    expect(smartCube.orientation()).toBeNull();

    const held = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    cube.events.next({ type: 'gyro', rotation: held });
    expect(smartCube.orientation()).toEqual(held);

    smartCube.recentre();
    expect(smartCube.orientation()?.w).toBeCloseTo(1);
  });

  it('resets the drawing and the cube once the user says it is solved', async () => {
    const smartCube = service();
    await smartCube.connect();
    cube.events.next({ type: 'move', move: 'R', hostMs: 10, cubeMs: 4 });

    await smartCube.markSolved();

    expect(smartCube.facelets()).toBe(SOLVED_FACELETS);
    expect(cube.markedSolved).toHaveBeenCalled();
  });

  it('disconnects on request', async () => {
    const smartCube = service();

    await smartCube.connect();
    await smartCube.disconnect();

    expect(smartCube.status()).toBe('idle');
    expect(cube.disconnected).toHaveBeenCalled();
  });

  it('stays unsupported where the browser has no Web Bluetooth', async () => {
    cube.supported = false;
    const smartCube = service();

    await smartCube.connect();

    expect(smartCube.status()).toBe('unsupported');
    expect(cube.askAddress).toBeNull();
  });
});

describe('bluetoothAddress', () => {
  it('reads an address typed with colons, dashes or nothing', () => {
    expect(bluetoothAddress('ab:cd:ef:01:23:45')).toBe('AB:CD:EF:01:23:45');
    expect(bluetoothAddress(' AB-CD-EF-01-23-45 ')).toBe('AB:CD:EF:01:23:45');
    expect(bluetoothAddress('abcdef012345')).toBe('AB:CD:EF:01:23:45');
  });

  it('refuses anything else', () => {
    expect(bluetoothAddress('AB:CD:EF:01:23')).toBeNull();
    expect(bluetoothAddress('GG:CD:EF:01:23:45')).toBeNull();
  });
});
