// Builds the installers: node package.mjs <version> --linux --win --mac [--dir] [--output=<folder>].
import { build } from 'electron-builder';
import { readFileSync, readdirSync } from 'node:fs';

const [version, ...flags] = process.argv.slice(2);
const output = flags.find((flag) => flag.startsWith('--output='))?.slice('--output='.length);
const platforms = ['linux', 'win', 'mac'].filter((platform) => flags.includes(`--${platform}`));
const name = "Rubik's Companion";
// An rc is an app of its own, for the preprod: it installs beside the prod one, never over it.
const preprod = {
  appId: 'fr.tabularium.rubiks_companion.preprod',
  productName: `${name} Preprod`,
  linux: { executableName: 'rubiks-companion-preprod' },
  publish: { provider: 'generic', url: 'https://rubiks-preprod.tabularium.fr/downloads/desktop' },
  extraMetadata: {
    version,
    name: 'rubiks-companion-desktop-preprod',
    desktopName: 'rubiks-companion-preprod.desktop',
  },
};

// A native package only some systems load: left in, its binary for one processor breaks the universal Mac app.
const { leftOut = {} } = JSON.parse(readFileSync('package.json', 'utf8'));

// Chromium brings 55 languages: only the app's are kept, and en-US, which it falls back to.
const languages = readdirSync('web/i18n')
  .filter((file) => file.endsWith('.json'))
  .map((file) => file.replace('.json', ''));

// One build a system: electron-builder takes the files to leave out for all of them at once.
for (const platform of platforms) {
  await build({
    [platform]: flags.includes('--dir') ? ['dir'] : [],
    publish: 'never',
    config: {
      ...(version.includes('-rc.') ? structuredClone(preprod) : { extraMetadata: { version } }),
      files: (leftOut[platform] ?? []).map((name) => `!node_modules/${name}/**`),
      electronLanguages: ['en-US', ...languages],
      ...(output ? { directories: { output } } : {}),
    },
  });
}
