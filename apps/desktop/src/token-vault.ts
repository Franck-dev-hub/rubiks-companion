import { app, safeStorage } from 'electron';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// The bearer token, and the entry login of the preprod: each in its own file.
export type Secret = 'token' | 'entry';

const file = (secret: Secret): string => path.join(app.getPath('userData'), `${secret}.bin`);

// Encrypted with the OS keyring. A Linux desktop without one (sway, i3) falls back to a file only
// its user can read, as Chromium does: otherwise every launch would ask for the password again.
function available(): boolean {
  if (process.platform === 'linux' && safeStorage.getSelectedStorageBackend() === 'basic_text') {
    safeStorage.setUsePlainTextEncryption(true);
  }

  return safeStorage.isEncryptionAvailable();
}

export function readSecret(secret: Secret): string | null {
  if (!existsSync(file(secret)) || !available()) {
    return null;
  }
  try {
    return safeStorage.decryptString(readFileSync(file(secret)));
  } catch {
    return null;
  }
}

export function saveSecret(secret: Secret, value: string | null): void {
  if (value === null) {
    rmSync(file(secret), { force: true });
  } else if (available()) {
    writeFileSync(file(secret), safeStorage.encryptString(value), { mode: 0o600 });
  }
}
