import { readFileSync, writeFileSync } from 'node:fs';

const path = 'android/app/src/main/AndroidManifest.xml';
// Android 12 hides every device found from an app with neither this flag nor the location, which Android 11 still needs.
const permissions = `
    <uses-permission android:name="android.permission.BLUETOOTH_SCAN" android:usesPermissionFlags="neverForLocation" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" android:maxSdkVersion="30" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" android:maxSdkVersion="30" />
`;

const manifest = readFileSync(path, 'utf8');
if (!manifest.includes('neverForLocation')) {
  writeFileSync(path, manifest.replace('</manifest>', `${permissions}</manifest>`));
}
