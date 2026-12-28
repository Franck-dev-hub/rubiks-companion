// Turns tools/section-pictures/*.svg into the landing's pictures, see "castor landing:pictures".
import { mkdir, readFile, readdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const sources = 'tools/section-pictures';
const folder = 'public/images/landing';
// The drawings are in the light colours. A colour missing here stays the same in the dark picture.
const DARK = {
  '#1b2230': '#e9edf2',
  '#566070': '#a2acba',
  '#dde1e6': '#2c3542',
  '#ffffff': '#1f2631',
  '#2361d1': '#6898f0',
  '#0f7a43': '#4ade8a',
  '#a3480b': '#f5a35c',
  '#8a97ab': '#6f7a8a',
  '#f2c230': '#ebc33f',
  '#d0343b': '#e0484e',
  '#f07a1a': '#e0802c',
  '#16a05a': '#24a862',
};
const font = (await readFile('public/fonts/Archivo-Variable.woff2')).toString('base64');

await mkdir(folder, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 3 });
for (const file of (await readdir(sources)).filter((name) => name.endsWith('.svg'))) {
  const light = (await readFile(`${sources}/${file}`, 'utf8')).replace(/<\?xml.*?\?>/, '');
  const dark = light.replace(/#[0-9a-f]{6}\b/gi, (colour) => DARK[colour.toLowerCase()] ?? colour);
  for (const [theme, drawing] of Object.entries({ light, dark })) {
    await page.setContent(`<style>
      @font-face {
        font-family: Archivo;
        font-weight: 100 900;
        font-stretch: 62% 125%;
        src: url(data:font/woff2;base64,${font});
      }
      body { margin: 0 }
      svg { display: block; width: 240px; height: 144px }
    </style>${drawing}`);
    await page.evaluate(() => document.fonts.ready);
    await page
      .locator('svg')
      .first()
      .screenshot({
        path: `${folder}/${file.replace('.svg', '')}-${theme}.png`,
        omitBackground: true,
        scale: 'device',
      });
  }
}
await browser.close();
