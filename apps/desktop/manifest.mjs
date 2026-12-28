// Lists the installers of a folder in its manifest.json: the landing page and the app read it.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const folder = process.argv[2] ?? 'release';
const names = readdirSync(folder);
const formats = {
  exe: '.exe',
  dmg: '.dmg',
  appimage: '.AppImage',
  deb: '.deb',
  rpm: '.rpm',
  pacman: '.pacman',
};
const files = Object.fromEntries(
  Object.entries(formats).flatMap(([format, extension]) => {
    const name = names.find((file) => file.endsWith(extension));

    return name ? [[format, name]] : [];
  }),
);
// electron-builder writes the version in its update files, whichever runner built them.
const feed = names.find((file) => /^latest(-linux|-mac)?\.yml$/.test(file));
const version = feed
  ? /^version: *(\S+)/m.exec(readFileSync(path.join(folder, feed), 'utf8'))?.[1]
  : undefined;

writeFileSync(path.join(folder, 'manifest.json'), JSON.stringify({ version, files }, null, 2) + '\n');
