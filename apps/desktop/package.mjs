// Builds the installers: node package.mjs <version> --linux --win --mac [--dir] [--output=<folder>].
import { build } from 'electron-builder';

const [version, ...flags] = process.argv.slice(2);
const output = flags.find((flag) => flag.startsWith('--output='))?.slice('--output='.length);
const platforms = ['linux', 'win', 'mac'].filter((platform) => flags.includes(`--${platform}`));
const name = "Rubik's Companion";
// An rc is an app of its own, for the preprod: it installs beside the prod one, never over it.
const preprod = {
  appId: 'fr.tabularium.rubiks_companion.preprod',
  productName: `${name} Preprod`,
  linux: { executableName: 'rubiks-companion-preprod' },
  publish: { provider: 'generic', url: 'https://rubiks-preprod.home.tabularium.fr:8443/downloads/desktop' },
  extraMetadata: {
    version,
    name: 'rubiks-companion-desktop-preprod',
    desktopName: 'rubiks-companion-preprod.desktop',
  },
};

await build({
  ...Object.fromEntries(platforms.map((platform) => [platform, flags.includes('--dir') ? ['dir'] : []])),
  publish: 'never',
  config: {
    ...(version.includes('-rc.') ? preprod : { extraMetadata: { version } }),
    ...(output ? { directories: { output } } : {}),
  },
});
