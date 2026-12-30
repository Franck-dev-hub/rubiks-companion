import { BehaviorSubject } from 'rxjs';
import type { CubeChooser, FoundCube } from './cube-driver';
import type { NativeBluetoothClient, NativeDevice, ScanFilter } from './native-bluetooth';

// What the desktop app's preload puts on window, on Linux only.
export interface CubeBluetoothBridge extends Omit<NativeBluetoothClient, 'requestDevice'> {
  // Resolves with the chosen device, null once cancelled, and fails when the search ends without one.
  scan(filters: ScanFilter[], optionalServices: string[]): Promise<NativeDevice | null>;
  choose(deviceId: string): Promise<void>;
  cancel(): Promise<void>;
  onFound(listener: (device: NativeDevice) => void): void;
}

declare global {
  interface Window {
    cubeBluetooth?: CubeBluetoothBridge;
  }
}

// The list of the cube panel stands in for the browser's device chooser.
export function desktopBluetooth(
  bridge: CubeBluetoothBridge,
  chooseCube: CubeChooser,
): NativeBluetoothClient {
  let found: BehaviorSubject<FoundCube[]> | null = null;
  bridge.onFound(({ id, name }) => {
    if (found !== null && !found.value.some((cube) => cube.id === id)) {
      found.next([...found.value, { id, name }]);
    }
  });

  return {
    ...bridge,
    async requestDevice(filters, optionalServices) {
      const list = new BehaviorSubject<FoundCube[]>([]);
      found = list;
      // The system's devices carry no manufacturer data: only a name finds a cube.
      const byName = filters
        .filter((filter) => filter.name !== undefined || filter.namePrefix !== undefined)
        .map(({ name, namePrefix }) => ({ name, namePrefix }));
      try {
        const scan = bridge.scan(byName, optionalServices);
        void chooseCube(list).then((id) => (id === null ? bridge.cancel() : bridge.choose(id)));
        const device = await scan;
        if (device === null) {
          // What the browser throws when its chooser is closed.
          throw new DOMException('User cancelled the requestDevice() chooser.', 'NotFoundError');
        }

        return device;
      } finally {
        found = null;
        list.complete();
      }
    },
  };
}
