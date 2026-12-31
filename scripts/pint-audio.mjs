// The sounds in A Pint Too Farage, as small MP3s in apps/web/public/audio/pint/. There are three kinds:
// - the orcs shouting Barry's name, and saying they're him, are cut out of his film's takes (video/barry/script.mjs says
//   where), so they're the same voices;
// - Barry's and Skagrot's own lines, which are recorded as voices/takes/pint/*.mp3 (./pint-voices.mjs, git-ignored). If
//   they aren't here, the ones in the game are left as they are;
// - splats, glugs, stamps and the rest are made here out of sums and noise, for nothing.
// Everything else the game plays belongs to the other two (./party-audio.mjs, ./barry-audio.mjs). Needs ffmpeg.
// `npm run pint:audio`
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { IS_BARRY, NAME } from '../video/barry/script.mjs';

const ROOT = join(import.meta.dirname, '..');
const LINES = join(ROOT, 'video', 'barry', 'lines');
const TO = join(ROOT, 'apps', 'web', 'public', 'audio', 'pint');
mkdirSync(TO, { recursive: true });

const SR = 44_100;
const TAU = Math.PI * 2;
let seed = 1;
/** The same noise every time, so a rebuild changes nothing. */
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const hiss = () => random() * 2 - 1;
const between = (a, b) => a + random() * (b - a);
const make = (seconds, f) => Float32Array.from({ length: Math.round(seconds * SR) }, (_, i) => f(i / SR));
const silence = (seconds) => new Float32Array(Math.round(seconds * SR));
function add(out, x, at, loud = 1) {
  const from = Math.round(at * SR);
  for (let i = 0; i < x.length && from + i < out.length; i++) out[from + i] += x[i] * loud;
  return out;
}
/** One filter, whose pitch can move while it runs. */
function filter(x, kind, freq, q = 0.8) {
  const at = typeof freq === 'function' ? freq : () => freq;
  const out = new Float32Array(x.length);
  let [x1, x2, y1, y2, b0, b1, b2, a1, a2] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < x.length; i++) {
    if (i % 32 === 0) {
      const w = (TAU * Math.min(SR * 0.45, Math.max(20, at(i / SR)))) / SR;
      const [cos, alpha] = [Math.cos(w), Math.sin(w) / (2 * q)];
      const a0 = 1 + alpha;
      const [p, r, s] = kind === 'low' ? [(1 - cos) / 2, 1 - cos, (1 - cos) / 2] : kind === 'high' ? [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2] : [alpha, 0, -alpha];
      [b0, b1, b2, a1, a2] = [p / a0, r / a0, s / a0, (-2 * cos) / a0, (1 - alpha) / a0];
    }
    const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, x[i], y1, y];
    out[i] = y;
  }
  return out;
}
const shaped = (x, f) => x.map((v, i) => v * f(i / SR));
const knock = (f, q, rings, seconds = rings * 6) => shaped(filter(make(seconds, hiss), 'band', f, q), (t) => Math.exp(-t / rings) * 3);
const ring = (f, partials, seconds) => make(seconds, (t) => partials.reduce((s, [times, loud, rings]) => s + loud * Math.sin(TAU * f * times * t) * Math.exp(-t / rings), 0));
/** A sine sliding between pitches. */
function slide(seconds, pitch, loud = () => 1) {
  let phase = 0;
  return make(seconds, (t) => ((phase += pitch(t) / SR), Math.sin(TAU * phase) * loud(t)));
}
const COIN = [[1, 1, 0.25], [2.76, 0.6, 0.18], [5.4, 0.35, 0.1]];

const SOUNDS = {
  /** A milkshake, off. */
  throw: () => shaped(filter(make(0.28, hiss), 'band', (t) => 500 + 5_200 * t, 1.6), (t) => Math.sin((Math.PI * t) / 0.28) ** 1.4),
  /** And on. */
  splat() {
    const out = silence(0.75);
    add(out, knock(160, 1.1, 0.05), 0, 1.6);
    add(out, shaped(filter(make(0.3, hiss), 'low', (t) => 3_800 * Math.exp(-t * 9) + 250, 2.5), (t) => Math.exp(-t / 0.07)), 0, 1.7);
    // The bits.
    for (let i = 0; i < 11; i++) add(out, knock(between(500, 1_700), 5, 0.012), 0.08 + between(0, 0.5), between(0.15, 0.5));
    return out;
  },
  /** Off an umbrella. */
  boing: () => slide(0.6, (t) => 190 + 130 * Math.sin(t * 46) * Math.exp(-t * 5) + 120 * t, (t) => Math.exp(-t / 0.2) * Math.min(1, t / 0.005)),
  /** Beer, coming out. */
  glug() {
    const out = silence(0.5);
    add(out, slide(0.13, (t) => 190 + 1_500 * t, (t) => Math.sin((Math.PI * t) / 0.13)), 0.02);
    add(out, slide(0.11, (t) => 240 + 1_900 * t, (t) => Math.sin((Math.PI * t) / 0.11)), 0.21, 0.8);
    return add(out, shaped(filter(make(0.45, hiss), 'band', 2_600, 0.6), (t) => 0.13 * Math.sin((Math.PI * t) / 0.45)), 0);
  },
  /** On the bar, with a thump. */
  serve() {
    const out = silence(0.7);
    add(out, knock(130, 1.4, 0.04), 0, 1.5);
    return add(out, ring(1_850, [[1, 0.5, 0.16], [2.3, 0.25, 0.1], [3.9, 0.12, 0.05]], 0.65), 0.004, 0.55);
  },
  /** OFFICIAL. */
  stamp() {
    const out = silence(0.35);
    add(out, knock(110, 1.2, 0.045), 0, 2);
    add(out, knock(1_300, 1.2, 0.007), 0, 0.9);
    return add(out, knock(2_300, 2, 0.004), 0.12, 0.35);
  },
  wrong: () => filter(make(0.42, (t) => (((t * 98) % 1) - 0.5 + (((t * 103.5) % 1) - 0.5)) * Math.min(1, t / 0.005, (0.42 - t) / 0.05)), 'low', 1_500),
  /** Money. */
  till() {
    const out = silence(1.1);
    add(out, knock(2_100, 2, 0.01), 0, 0.8);
    add(out, knock(500, 2, 0.02), 0.05, 1);
    add(out, ring(2_093, COIN, 0.95), 0.12, 0.6);
    return add(out, ring(2_637, COIN, 0.85), 0.2, 0.6);
  },
  /** The lettuce, going. */
  wilt: () => slide(0.8, (t) => 880 * Math.exp(-t * 1.5) + 24 * Math.sin(t * 40), (t) => 0.8 * Math.min(1, t / 0.03, (0.8 - t) / 0.15)),
  /** The fruit machine's fuse. */
  fuse() {
    const out = silence(1.4);
    for (let i = 0; i < 9; i++) add(out, shaped(filter(make(0.06, hiss), 'high', 2_000), (t) => Math.exp(-t / 0.015)), between(0, 0.35), between(0.6, 1.4));
    return add(out, slide(1, (t) => 420 * Math.exp(-t * 3) + 30, (t) => Math.exp(-t / 0.4)), 0.35);
  },
  /** A slide, changing. */
  click() {
    const out = silence(0.2);
    add(out, knock(1_900, 3, 0.006), 0, 1);
    return add(out, knock(1_200, 3, 0.008), 0.09, 0.8);
  },
  /** One of you's got something. */
  ding: () => ring(1_319, [[1, 1, 0.35], [2, 0.4, 0.2], [3.01, 0.2, 0.1]], 0.9),
  /** It's all going round. */
  whirl: () => shaped(filter(make(2.4, hiss), 'band', (t) => 500 + 330 * Math.sin(TAU * 1.9 * t), 3), (t) => (0.45 + 0.55 * Math.abs(Math.sin(Math.PI * 1.9 * t))) * Math.min(1, t / 0.2, (2.4 - t) / 0.5)),
};

/** The loudest tenth of a second is as loud in all of them. */
function evened(x) {
  const block = Math.min(x.length, SR / 10);
  let loudest = 1e-6;
  for (let i = 0; i + block <= x.length; i += block / 2) {
    let sum = 0;
    for (let j = Math.floor(i); j < i + block; j++) sum += x[j] * x[j];
    loudest = Math.max(loudest, Math.sqrt(sum / block));
  }
  return x.map((v) => 0.84 * Math.tanh((v * 0.2) / loudest / 0.84));
}
function wav(x) {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + x.length * 2, 4);
  b.write('WAVEfmt ', 8);
  [[16, 4], [1, 2], [1, 2], [SR, 4], [SR * 2, 4], [2, 2], [16, 2]].reduce((at, [v, size]) => b.writeUIntLE(v, at, size), 16);
  b.write('data', 36);
  b.writeUInt32LE(x.length * 2, 40);
  x.forEach((v, i) => b.writeInt16LE(Math.round(v * 32_767), 44 + i * 2));
  return b;
}
function ffmpeg(args, name) {
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...args, '-ac', '1', '-ar', '44100', '-map_metadata', '-1', join(TO, `${name}.mp3`)], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`ffmpeg failed on ${name}`);
}

const tmp = mkdtempSync(join(tmpdir(), 'pint-'));
Object.entries(SOUNDS).forEach(([name, sound], i) => {
  seed = 107 + i * 1_000;
  const file = join(tmp, `${name}.wav`);
  writeFileSync(file, wav(evened(sound())));
  ffmpeg(['-i', file, '-b:a', '64k'], name);
});
rmSync(tmp, { recursive: true });
for (const [as, where] of [['name', NAME], ['barry', IS_BARRY]]) {
  for (const [orc, [from, to]] of Object.entries(where)) ffmpeg(['-ss', String(from), '-t', String(to - from), '-i', join(LINES, `${orc}.mp3`), '-af', 'loudnorm=I=-14:TP=-1.5', '-b:a', '80k'], `${as}-${orc}`);
}
const quiet = 'silenceremove=start_periods=1:start_threshold=-48dB';
let recorded = 0;
for (const { lines } of JSON.parse(readFileSync(join(ROOT, 'voices', 'pint.json'), 'utf8')).takes) {
  for (const name of Object.keys(lines)) {
    const take = join(ROOT, 'voices', 'takes', 'pint', `${name}.mp3`);
    if (!existsSync(take)) continue;
    ffmpeg(['-i', take, '-af', `${quiet},areverse,${quiet},areverse,loudnorm=I=-14:TP=-1.5`, '-b:a', '80k'], name);
    recorded++;
  }
}
console.log(`${Object.keys(SOUNDS).length + Object.keys(NAME).length * 2} sounds, and ${recorded} lines.`);
