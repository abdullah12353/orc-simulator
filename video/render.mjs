// Makes a film and puts it where the game wants it (films.mjs): one frame at a time, so it's slow and light. `npm run
// render` is Moat's (#83) and `npm run render barry` is Barry's (#92). Name a folder after that, and it goes there instead.
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { pick } from './films.mjs';

const here = import.meta.dirname;
const { film, rest } = pick(process.argv.slice(2));
const to = rest[0] ? join(resolve(rest[0]), basename(film.to)) : join(here, '..', film.to);
const raw = join(here, 'build', 'raw.mp4');
mkdirSync(dirname(to), { recursive: true });
const serveUrl = await bundle({ entryPoint: join(here, 'src', 'index.ts'), publicDir: join(here, 'build', 'public') });
const composition = await selectComposition({ serveUrl, id: film.id });
let said = 0;
await renderMedia({
  composition,
  serveUrl,
  codec: 'h264',
  scale: 1.2,
  crf: 16,
  concurrency: 1,
  jpegQuality: 92,
  outputLocation: raw,
  onProgress: ({ progress }) => progress >= said && (console.log(`${Math.round(progress * 100)}%`), (said += 0.1)),
});
const poster = join(here, 'build', 'poster.png');
await renderStill({ composition, serveUrl, scale: 1.2, frame: Math.round(film.poster * composition.fps), output: poster });
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: 'inherit' });
// Drawn a bit big and shrunk, and squeezed to about 4 MB: it's for a phone, and level 3.1 is one any phone can play. The
// index goes at the front, and there's a keyframe every two seconds, so jumping to a section is quick.
const shrink = 'scale=720:900:in_range=full:out_range=tv:flags=lanczos,format=yuv420p';
ffmpeg('-i', raw, '-i', join(here, 'build', 'public', film.sound), '-map', '0:v', '-map', '1:a', '-vf', shrink, '-color_range', 'tv', '-c:v', 'libx264', '-preset', 'slower', '-crf', '30', '-tune', 'animation', '-profile:v', 'high', '-level:v', '3.1', '-refs', '4', '-g', String(composition.fps * 2), '-c:a', 'aac', '-b:a', '80k', '-ac', '1', '-movflags', '+faststart', `${to}.mp4`);
ffmpeg('-i', poster, '-vf', 'scale=720:-1', '-q:v', '7', `${to}.jpg`);
