// Makes the tutorial (#83) and puts it in the web app: one frame at a time, so it's slow and light. `npm run render`
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const here = import.meta.dirname;
const to = join(here, '..', 'apps', 'web', 'public', 'video');
const raw = join(here, 'build', 'raw.mp4');
mkdirSync(to, { recursive: true });
const serveUrl = await bundle({ entryPoint: join(here, 'src', 'index.ts'), publicDir: join(here, 'build', 'public') });
const composition = await selectComposition({ serveUrl, id: 'Tutorial' });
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
await renderStill({ composition, serveUrl, scale: 1.2, frame: Math.round(2.5 * composition.fps), output: poster });
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args], { stdio: 'inherit' });
// Drawn a bit big and shrunk, and squeezed to about 4 MB: it's for a phone. The index goes at the front, and
// there's a keyframe every two seconds, so jumping to a section is quick.
const shrink = 'scale=720:900:in_range=full:out_range=tv:flags=lanczos,format=yuv420p';
ffmpeg('-i', raw, '-i', join(here, 'build', 'public', 'tutorial.wav'), '-map', '0:v', '-map', '1:a', '-vf', shrink, '-color_range', 'tv', '-c:v', 'libx264', '-preset', 'slower', '-crf', '30', '-tune', 'animation', '-g', String(composition.fps * 2), '-c:a', 'aac', '-b:a', '80k', '-ac', '1', '-movflags', '+faststart', join(to, 'how-it-works.mp4'));
ffmpeg('-i', poster, '-vf', 'scale=720:-1', '-q:v', '7', join(to, 'how-it-works.jpg'));
