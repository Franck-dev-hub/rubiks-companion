import { app, safeStorage } from 'electron';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const file = (): string => path.join(app.getPath('userData'), 'token.bin');

// Encrypted with the OS keyring. A Linux desktop without one (sway, i3) falls back to a file only
// its user can read, as Chromium does: otherwise every launch would ask for the password again.
function available(): boolean {
  if (process.platform === 'linux' && safeStorage.getSelectedStorageBackend() === 'basic_text') {
    safeStorage.setUsePlainTextEncryption(true);
  }

  return safeStorage.isEncryptionAvailable();
}

export function readToken(): string | null {
  if (!existsSync(file()) || !available()) {
    return null;
  }
  try {
    return safeStorage.decryptString(readFileSync(file()));
  } catch {
    return null;
  }
}

export function saveToken(token: string | null): void {
  if (token === null) {
    rmSync(file(), { force: true });
  } else if (available()) {
    writeFileSync(file(), safeStorage.encryptString(token), { mode: 0o600 });
  }
}
