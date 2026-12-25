// Prints frames of a film to look at, without making the whole video: `npm run still 3 12.5 40`, or
// `npm run still barry 3 12.5` for Barry's.
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pick } from './films.mjs';

const here = import.meta.dirname;
const { film, rest } = pick(process.argv.slice(2));
const out = join(here, 'out');
mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: join(here, 'src', 'index.ts'), publicDir: join(here, 'build', 'public') });
const browser = await openBrowser('chrome');
const composition = await selectComposition({ serveUrl, id: film.id, puppeteerInstance: browser });
for (const s of rest.map(Number)) {
  await renderStill({ composition, serveUrl, puppeteerInstance: browser, frame: Math.round(s * composition.fps), output: join(out, `${s.toFixed(2).padStart(5, '0')}.png`), overwrite: true });
}
await browser.close({ silent: true });
