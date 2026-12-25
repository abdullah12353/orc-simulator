// Mixes the soundtrack of Barry's film (#92) from script.mjs, the masters in lines/, the game's own clips and the
// strut, and writes down when everything happens in src/barry/timeline.json and apps/web/src/barry/film-parts.ts.
// Needs ffmpeg, and his photo as barry.webp at the top of the checkout. `npm run audio:barry`
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { IS_BARRY, NAME, PARTS, STOPS, STRUT } from './script.mjs';
import { BEAT, strut } from './tune.mjs';

const HERE = import.meta.dirname;
const VIDEO = join(HERE, '..');
const WEB = join(VIDEO, '..', 'apps', 'web');
const PUBLIC = join(VIDEO, 'build', 'public');
mkdirSync(PUBLIC, { recursive: true });
const RATE = 44_100;
const FPS = 30;
/** Everybody's a touch quicker than they said it, the same as in the other film. */
const TEMPO = 1.16;

const decoded = new Map();
function decode(file, tempo = 1) {
  const key = `${file} ${tempo}`;
  if (!decoded.has(key)) {
    const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, ...(tempo === 1 ? [] : ['-af', `atempo=${tempo}`]), '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
    decoded.set(key, new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)));
  }
  return decoded.get(key);
}
/** A bit of a sound, with its edges rounded off so it doesn't click. */
function cut(sound, from = 0, to = Infinity) {
  const out = sound.slice(Math.round(from * RATE), Math.min(sound.length, Math.round(Math.min(to, 1e4) * RATE)));
  const f = 0.02 * RATE;
  return out.map((x, i) => x * Math.min(1, i / (0.004 * RATE), (out.length - i) / f));
}
/** How loud the loud parts are, so a word he mutters and a word he bawls come out the same. */
function level(sound) {
  const hop = Math.round(0.02 * RATE);
  const each = [];
  for (let i = 0; i + hop <= sound.length; i += hop) each.push(Math.sqrt(sound.subarray(i, i + hop).reduce((sum, x) => sum + x * x, 0) / hop));
  const top = Math.max(...each);
  const loud = each.filter((x) => x > top * 0.18);
  return Math.sqrt(loud.reduce((sum, x) => sum + x * x, 0) / loud.length);
}
const at = (sound, want) => {
  const by = want / level(sound);
  return sound.map((x) => x * by);
};
const VOICE = 0.17;

const mix = new Float32Array(80 * RATE);
/** Just the talking, which is what the strut gets out of the way of. */
const talk = new Float32Array(mix.length);
function add(sound, when, loud = 1, talking = false) {
  const start = Math.round(when * RATE);
  for (let i = 0; i < sound.length && start + i < mix.length; i++) {
    mix[start + i] += sound[i] * loud;
    if (talking) talk[start + i] += sound[i] * loud;
  }
  return when + sound.length / RATE;
}
const take = (name) => decode(join(HERE, 'lines', `${name}.mp3`), TEMPO);
const said = (name, [from, to]) => at(cut(take(name), from / TEMPO, to / TEMPO), VOICE);

/** Everybody at once, near enough. */
const CROWDS = {
  name: (when, loud) => Math.max(...[['krug', 0], ['mudgut', 0.05], ['grizzock', 0.08], ['vorgash', 0.11], ['skagrot', 0.14], ['snarlbottom', 0.17]].map(([who, late]) => add(said(who, NAME[who]), when + late, loud * 0.62, true))),
  // One of them, then another, then the lot.
  barry: (when, loud) => Math.max(...[['krug', 0, 1], ['skagrot', 0.5, 0.9], ['mudgut', 0.95, 0.6], ['grizzock', 1, 0.6], ['vorgash', 1.04, 0.6], ['snarlbottom', 1.09, 0.6]].map(([who, late, each]) => add(said(who, IS_BARRY[who]), when + late, loud * each, true))),
};
/** Lines of his the game already had. They're as quick and as loud as the rest of him. */
const HIS = new Set(['barry/ring-3', 'barry/goat', 'barry/gone']);
const CROWD_MARKS = { barry: { second: 0.5, all: 0.95 } };

// ---- one stop after another

const stops = [];
let now = 0;
/** When the strut that's playing began. The cuts land on its beats. */
let began = null;
for (const stop of STOPS) {
  const { id, says, rule, line, lead = 0.07, then = [], under = [], hold = 0, atLeast = 0 } = stop;
  if (STRUT.some((s) => s.from === id)) began = now;
  if (STRUT.some((s) => s.to === id)) began = null;
  const marks = {};
  let t = now + (line ? lead : 0);
  if (line) {
    const [name, ...sentences] = line;
    // As one, so he's as loud as he was from one sentence to the next.
    const by = VOICE / level(cut(take(name), sentences[0][0] / TEMPO, sentences.at(-1)[1] / TEMPO));
    sentences.forEach(([from, to], i) => {
      if (i) marks.next = t + 0.04 - now;
      t = add(cut(take(name), from / TEMPO, to / TEMPO), t + (i ? 0.04 : 0), by, true);
    });
  }
  for (const [name, after, loud, turnsUp, from, to] of then) {
    const when = t + after;
    if (turnsUp) marks[turnsUp] = when - now;
    for (const [mark, later] of Object.entries(CROWD_MARKS[name] ?? {})) marks[mark] = when - now + later;
    if (turnsUp === 'shout' && stop.marks) for (const [mark, later] of Object.entries(stop.marks)) marks[mark] = when - now + later;
    if (CROWDS[name]) t = CROWDS[name](when, loud);
    else if (name.startsWith('lines/')) t = add(said(name.slice(6), [from, to]), when, loud, true);
    else {
      const sound = cut(decode(join(WEB, 'public', 'audio', `${name}.mp3`), HIS.has(name) ? TEMPO : 1), from, to);
      const his = HIS.has(name);
      t = add(his ? at(sound, VOICE) : sound, when, his ? loud : loud * 0.6, his);
    }
  }
  if (!then.length && stop.marks) Object.assign(marks, stop.marks);
  for (const [name, when, loud, to] of under) add(cut(decode(join(WEB, 'public', 'audio', `${name}.mp3`)), 0, to), now + when, loud * 0.6);
  let end = Math.max(t + hold, now + atLeast);
  // Onto the next half a beat, but a hair late is as good as on it.
  if (began !== null && id !== STOPS.at(-1).id) end = began + (Math.ceil(((end - began) / BEAT) * 2 - 0.2) / 2) * BEAT;
  stops.push({ id, from: now, says, ...(rule && { rule }), marks, quiet: end - t });
  now = end;
}

// ---- the strut, underneath

const startOf = (id) => stops.find((s) => s.id === id).from;
const music = new Float32Array(mix.length);
for (const { from, to, gone } of STRUT) {
  const start = startOf(from);
  let beats;
  let band;
  if (to) beats = (startOf(to) - start) / BEAT;
  else beats = Math.ceil((now - 1.6 + 0.1 - start) / BEAT);
  if (gone) {
    const leaves = Object.entries(gone).map(([id, who]) => [(startOf(id) - start) / BEAT, who]);
    band = (beat) => [...'tbcw'].filter((who) => !leaves.some(([when, x]) => x === who && beat > when - 0.01)).join('');
  }
  const sound = strut(beats, { band, ends: !to });
  // Stopping dead means dead: not even the room's allowed to finish.
  const stop = to ? Math.round((startOf(to) - start) * RATE) : sound.length;
  for (let i = 0; i < Math.min(stop, sound.length); i++) music[Math.round(start * RATE) + i] += sound[i] * Math.min(1, (stop - i) / (0.012 * RATE));
  if (!to) now = start + (beats + 1) * BEAT + 1.1;
}
let ducked = 1;
let hears = 0;
for (let i = 0; i < mix.length; i++) {
  hears = Math.max(Math.abs(talk[i]), hears * (1 - 1 / (0.12 * RATE)));
  const want = hears > 0.03 ? 0.5 : 1;
  ducked += (want - ducked) * (1 / ((want < ducked ? 0.04 : 0.25) * RATE));
  mix[i] += music[i] * 0.34 * ducked;
}

const length = Math.ceil(now * FPS) / FPS;
for (const s of stops) console.log(`${s.from.toFixed(2).padStart(6)}  ${s.id.padEnd(10)} quiet ${s.quiet.toFixed(2)}  ${JSON.stringify(Object.fromEntries(Object.entries(s.marks).map(([k, v]) => [k, +v.toFixed(2)])))}`);
console.log(`${length.toFixed(2)}s`);

const raw = join(VIDEO, 'build', 'barry.f32');
writeFileSync(raw, Buffer.from(mix.buffer, 0, Math.round(length * RATE) * 4));
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', raw, '-af', 'highpass=f=50,volume=1.6,alimiter=limit=0.84:level=false', '-c:a', 'pcm_s16le', join(PUBLIC, 'barry.wav')]);

const round = (n) => +n.toFixed(3);
writeFileSync(
  join(VIDEO, 'src', 'barry', 'timeline.json'),
  `${JSON.stringify({ fps: FPS, length, stops: stops.map(({ quiet, ...s }) => ({ ...s, from: round(s.from), marks: Object.fromEntries(Object.entries(s.marks).map(([k, v]) => [k, round(v)])) })) }, null, 1)}\n`,
);
const parts = PARTS.map((p, i) => ({ label: p.label, from: startOf(p.from), to: PARTS[i + 1] ? startOf(PARTS[i + 1].from) : length }));
writeFileSync(
  join(WEB, 'src', 'barry', 'film-parts.ts'),
  `// Written by video/barry/audio.mjs: where each part of Barry's film starts and ends, in seconds.\nexport const PARTS = [\n${parts.map((p) => `  { label: '${p.label}', from: ${p.from.toFixed(2)}, to: ${p.to.toFixed(2)} },\n`).join('')}] as const;\n`,
);

for (const orc of ['grizzock', 'krug', 'vorgash', 'snarlbottom', 'mudgut', 'skagrot']) copyFileSync(join(WEB, 'public', 'portraits', `${orc}.webp`), join(PUBLIC, `${orc}.webp`));
const fonts = join(VIDEO, 'node_modules');
for (const [file, as] of [
  ['@fontsource/pirata-one/files/pirata-one-latin-400-normal', 'pirata'],
  ['@fontsource/anton/files/anton-latin-400-normal', 'anton'],
  ['@fontsource-variable/newsreader/files/newsreader-latin-wght-normal', 'newsreader'],
  ['@fontsource-variable/newsreader/files/newsreader-latin-wght-italic', 'newsreader-italic'],
])
  copyFileSync(join(fonts, `${file}.woff2`), join(PUBLIC, `${as}.woff2`));
// It's a real man, and both git and the site are public, so it's never kept in either.
const photo = join(VIDEO, '..', 'barry.webp');
if (existsSync(photo)) copyFileSync(photo, join(PUBLIC, 'barry.webp'));
else console.warn('There’s no barry.webp at the top of the checkout, so there’s nobody in the frame.');
