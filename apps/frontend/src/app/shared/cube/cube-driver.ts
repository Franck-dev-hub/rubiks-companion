import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { platformOf } from './platform';
import { Quaternion } from './quaternion';

export interface CubeMove {
  move: string;
  // performance.now(), not Date.now(): the fit compares it with the cube's clock.
  hostMs: number;
  cubeMs: number | null;
}

export type CubeEvent =
  | ({ type: 'move' } & CubeMove)
  // 54 stickers, faces in URFDLB order, each read row by row.
  | { type: 'state'; facelets: string }
  | { type: 'battery'; percent: number }
  | { type: 'hardware'; details: CubeDetails }
  // How the cube is held, in a frame with y up and z towards the user.
  | { type: 'gyro'; rotation: Quaternion }
  | { type: 'disconnected' };

// What the cube says about itself, each part only when it says it.
export interface CubeDetails {
  model?: string;
  software?: string;
  hardware?: string;
  gyroscope?: boolean;
  protocol?: string;
  address?: string;
}

export interface CubeLink {
  readonly name: string;
  readonly details: CubeDetails;
  readonly events: Observable<CubeEvent>;
  requestState(): Promise<void>;
  markSolved(): Promise<void>;
  disconnect(): Promise<void>;
}

export type AddressPrompt = (cubeName: string) => Promise<string | null>;

export interface CubeDriver {
  readonly supported: boolean;
  connect(askAddress: AddressPrompt): Promise<CubeLink>;
}

export const CUBE_DRIVER = new InjectionToken<CubeDriver>('CubeDriver', {
  providedIn: 'root',
  factory: () => smartCubeDriver(),
});

function smartCubeDriver(): CubeDriver {
  return {
    // Chrome on Linux pairs the cube but never gets its moves, flags or not.
    supported:
      typeof navigator !== 'undefined' &&
      'bluetooth' in navigator &&
      platformOf(navigator.userAgent) !== 'linux',
    async connect(askAddress) {
      // Loaded on the first connection: most users have no smart cube.
      const { connectSmartCube } = await import('smartcube-web-bluetooth');
      const connection = await connectSmartCube({
        // Called first before reading the cube's advertisements, then once they fail: only that one asks.
        macAddressProvider: async (device, lastResort) =>
          lastResort ? askAddress(device.name ?? '') : null,
      });
      const events = new Observable<CubeEvent>((subscriber) => {
        const subscription = connection.events$.subscribe((event) => {
          switch (event.type) {
            case 'MOVE':
              subscriber.next({
                type: 'move',
                move: event.move.trim(),
                hostMs: event.localTimestamp ?? event.timestamp,
                cubeMs: event.cubeTimestamp,
              });
              break;
            case 'FACELETS':
              subscriber.next({ type: 'state', facelets: event.facelets });
              break;
            case 'BATTERY':
              subscriber.next({ type: 'battery', percent: event.batteryLevel });
              break;
            case 'HARDWARE':
              subscriber.next({
                type: 'hardware',
                details: {
                  model: event.hardwareName,
                  software: event.softwareVersion,
                  hardware: event.hardwareVersion,
                  gyroscope: event.gyroSupported,
                },
              });
              break;
            case 'GYRO': {
              const { x, y, z, w } = event.quaternion;
              // GAN's axes, swapped into y up as its own three.js demo does.
              subscriber.next({ type: 'gyro', rotation: { x, y: z, z: -y, w } });
              break;
            }
            case 'DISCONNECT':
              subscriber.next({ type: 'disconnected' });
              break;
          }
        });

        return () => subscription.unsubscribe();
      });

      return {
        name: connection.deviceName,
        details: {
          protocol: connection.protocol.name,
          address: connection.deviceMAC || undefined,
        },
        events,
        requestState: async () => {
          const { capabilities } = connection;
          if (capabilities.facelets) {
            await connection.sendCommand({ type: 'REQUEST_FACELETS' });
          }
          if (capabilities.hardware) {
            await connection.sendCommand({ type: 'REQUEST_HARDWARE' });
          }
          if (capabilities.battery) {
            await connection.sendCommand({ type: 'REQUEST_BATTERY' });
          }
        },
        // The cube keeps its own state, which drifts from the real one after a missed move.
        markSolved: async () => {
          if (connection.capabilities.reset) {
            await connection.sendCommand({ type: 'REQUEST_RESET' });
          }
        },
        disconnect: () => connection.disconnect(),
      };
    },
  };
}
