import type { CapacitorConfig } from '@capacitor/cli';

// "castor android:dev" points the app at the dev stack, which answers over plain HTTP.
const dev = process.env['TABULA_API_ORIGIN']?.startsWith('http://') ?? false;
// An rc is an app of its own, for the preprod: it installs beside the prod one, never over it.
const preprod = process.env['APP_VERSION']?.includes('-rc.') ?? false;
const name = "Rubik's Companion";

const config: CapacitorConfig = {
  // Android refuses dashes in an app ID: the desktop build shares this one.
  appId: preprod ? 'fr.tabularium.rubiks_companion.preprod' : 'fr.tabularium.rubiks_companion',
  appName: preprod ? `${name} Preprod` : name,
  webDir: 'web',
  android: { allowMixedContent: dev },
  server: { cleartext: dev },
};

export default config;
