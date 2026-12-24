// Mixes the tutorial's soundtrack (#83) from script.mjs, the masters in lines/ and the party's own clips, and
// writes down when everything happens in src/timeline.json and apps/web/src/party/tutorial-parts.ts.
// Also gathers what the pictures need into build/public/. Needs ffmpeg. `npm run audio`
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LINES, PARTS, TEMPO } from './script.mjs';

const HERE = import.meta.dirname;
const WEB = join(HERE, '..', 'apps', 'web');
const CLIPS = join(WEB, 'public', 'audio', 'party');
const PUBLIC = join(HERE, 'build', 'public');
mkdirSync(PUBLIC, { recursive: true });
const RATE = 44_100;
const FPS = 30;

const decode = (file, filter) => {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, ...(filter ? ['-filter_complex', filter] : []), '-ac', '1', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
};
const clip = (name) => decode(join(CLIPS, `${name}.mp3`));

/** A master with its pauses cut out, a touch quicker, as loud as the game's announcer. */
function line(id) {
  const { keep } = LINES[id];
  const cuts = keep.map(([a, b], i) => `[0]atrim=${a}:${b},asetpts=PTS-STARTPTS,afade=t=in:d=0.008,afade=t=out:st=${b - a - 0.03}:d=0.03[k${i}]`);
  return decode(join(HERE, 'lines', `${id}.mp3`), `${cuts.join(';')};${keep.map((_, i) => `[k${i}]`).join('')}concat=n=${keep.length}:v=0:a=1,atempo=${TEMPO},loudnorm=I=-14:TP=-1.5,aresample=${RATE}`);
}
/** Where a moment in the master ends up once it's been cut and quickened. */
function moved(id, t) {
  let gone = 0;
  for (const [a, b] of LINES[id].keep) {
    if (t <= b) return (gone + Math.max(0, t - a)) / TEMPO;
    gone += b - a;
  }
  return gone / TEMPO;
}

// ---- the mix

const LENGTH_S = 61;
const mix = new Float32Array(LENGTH_S * RATE);
const cues = {};
/** Adds a sound at a time, and returns when it ends. */
function add(name, sound, at, loud = 1, { from = 0, to = Infinity, fade = 0.02 } = {}) {
  const a = Math.round(from * RATE);
  const n = Math.min(sound.length, Math.round(Math.min(to, 1e6) * RATE)) - a;
  const start = Math.round(at * RATE);
  const f = fade * RATE;
  for (let i = 0; i < n && start + i < mix.length; i++) mix[start + i] += sound[a + i] * loud * Math.min(1, (n - i) / f);
  if (name) cues[name] = at;
  return at + n / RATE;
}

// ---- the national anthem, sung by a belch

/** A noise made to hold a tune: one short grain of it, repeated as fast as the note is high. */
function sing(source, { from, hz, seconds, loud, bend = 0, wobble = 0.012, late = 0 }, out, at) {
  const start = Math.round((at + late) * RATE);
  const n = Math.round(seconds * RATE);
  let next = 0;
  let k = 0;
  while (next < n) {
    const done = next / n;
    const f = hz * (1 + wobble * Math.sin((2 * Math.PI * 6 * next) / RATE)) * 2 ** ((bend * Math.max(0, done - 0.35) ** 1.5) / 12);
    const period = RATE / f;
    const grain = Math.round(period * 2);
    // Move on through the noise in steps, so it keeps its tune and still gurgles.
    const src = Math.round(from * RATE) + Math.floor(k / 9) * 700;
    const env = Math.min(1, next / (0.02 * RATE), (n - next) / (0.05 * RATE));
    for (let i = 0; i < grain; i++) {
      const o = start + Math.round(next) + i;
      if (o >= out.length) break;
      out[o] += (source[(src + i) % source.length] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / grain)) * loud * env;
    }
    next += period;
    k++;
  }
}
/** A brass note played by someone who's never held one: a buzz with a nasty edge. */
function parp({ hz, seconds, loud, bend = 0, late = 0 }, out, at) {
  const start = Math.round((at + late) * RATE);
  const n = Math.round(seconds * RATE);
  let phase = 0;
  let low = 0;
  for (let i = 0; i < n; i++) {
    const done = i / n;
    const f = hz * 2 ** ((-0.8 * Math.exp(-i / (0.035 * RATE)) + 0.25 * Math.sin((2 * Math.PI * 5.3 * i) / RATE) + bend * Math.max(0, done - 0.35) ** 1.5) / 12);
    phase += f / RATE;
    const saw = 2 * (phase % 1) - 1;
    const buzz = Math.tanh(3 * (saw + 0.4 * Math.sin(2 * Math.PI * phase)));
    low += (buzz - low) * 0.16;
    if (start + i < out.length) out[start + i] += low * loud * Math.min(1, i / (0.018 * RATE), (n - i) / (0.04 * RATE));
  }
}

const note = (semitones) => 196 * 2 ** (semitones / 12); // from G3
const BEAT = 0.4;
/** God save our gracious King, God save the King: [semitones from G, beats]. The last note gives up. */
const TUNE = [[0, 1], [0, 1], [2, 1], [-1, 1.5], [0, 0.5], [2, 1], [2, 1], [0, 1], [-1, 1], [0, 2.6]];
function anthem(at) {
  const voices = { burp: clip('burp'), growl: clip('growl'), goose: clip('goose') };
  let t = at;
  TUNE.forEach(([semis, beats], i) => {
    const last = i === TUNE.length - 1;
    const seconds = beats * BEAT * (last ? 1 : 0.92);
    // It goes off a bit more each bar.
    const off = [0, 0, 0.1, 0, 0.2, -0.2, 0.3, 0.45, -0.4, 0.2][i];
    const bend = last ? -22 : 0;
    parp({ hz: note(semis + off), seconds, loud: 0.13, bend }, mix, t);
    sing(voices.burp, { from: 0.25, hz: note(semis + off), seconds, loud: 0.62, bend }, mix, t);
    sing(voices.growl, { from: 0.5, hz: note(semis - 12 - off * 1.4), seconds, loud: 0.7, bend, late: 0.03 }, mix, t);
    // The goose only knows some of it, an octave up.
    if ([3, 6, 9].includes(i)) sing(voices.goose, { from: 0.08, hz: note(semis + 12 + off * 2), seconds: Math.min(seconds, 0.55), loud: 0.5, late: 0.05 }, mix, t);
    t += beats * BEAT;
  });
  add('', clip('bang'), at - 0.05, 0.35);
  return t;
}

// ---- in order

const captions = [];
/** Words on screen, a few at a time: `screens` says after which word each screen ends. */
function caption(who, words, screens, end) {
  let a = 0;
  screens.forEach((b, i) => {
    const next = words[b]?.at;
    captions.push({ who, from: words[a].at, to: next ?? end, words: words.slice(a, b) });
    a = b;
  });
}
function announce(id, at) {
  const { words, screens } = LINES[id];
  if (words.some((x) => x.at === undefined) || screens.at(-1) !== words.length) throw new Error(`${id}: the words and their times don’t match`);
  const end = add(id, line(id), at);
  caption('announcer', words.map((x) => ({ word: x.word, at: at + moved(id, x.at) })), screens, end + 0.15);
  words.forEach((x, i) => (cues[`${id}.${i}`] = at + moved(id, x.at)));
  return end;
}
/** One of the game's own lines, with where its words fall. */
function reuse(name, who, at, words, screens) {
  const end = add(name, clip(name), at);
  caption(who, words.map(([word, t]) => ({ word, at: at + t })), screens, end + 0.1);
  return end;
}

const starts = {};
starts.flag = 0;
let t = anthem(0.3);
cues.tear = t - 0.45;
add('', clip('fart-2'), t - 0.5, 0.8);
t = reuse('say-start', 'announcer', t - 0.05, [['Moat…', 0], ['means…', 0.98], ['moat.', 2.03]], [3]);

starts.lot = t + 0.05;
t = announce('lot', starts.lot + 0.15);

starts.goose = t + 0.15;
t = announce('goose', starts.goose + 0.15);
t = add('honk', clip('goose'), t - 0.05, 0.75, { to: 0.45 });

starts.crisis = t + 0.1;
t = reuse('say-crisis', 'announcer', starts.crisis + 0.1, [['There', 0], ['is', 0.3], ['a', 0.45], ['crisis.', 0.6], ['Obviously.', 2.38]], [4, 5]);
t = announce('crisis', t + 0.05);

starts.chair = t + 0.15;
t = announce('chair', starts.chair + 0.15);
t = add('crash', clip('crash'), t - 0.1, 0.7, { to: 1.3, fade: 0.5 });

starts.law = t - 0.1;
t = announce('law', starts.law + 0.15);
t = reuse('grizzock-caught-1', 'grizzock', t, [['Who', 0], ['grassed?', 0.25], ['WHO', 1.3], ['GRASSED?', 1.6]], [4]);

starts.moat = t + 0.1;
t = announce('moat', starts.moat + 0.1);
add('splash', clip('splash'), t - 0.1, 0.85);
t = reuse('krug-float-2', 'krug', t + 0.75, [['Don’t', 0], ['tell', 0.25], ['me', 0.45], ['mum.', 0.6], ['Honk.', 1.7]], [5]);
const length = Math.ceil((t + 0.5) * FPS) / FPS;
console.log(`${length.toFixed(2)}s`, Object.fromEntries(Object.entries(starts).map(([k, v]) => [k, +v.toFixed(2)])));
if (length > 60) throw new Error('Over a minute.');

// The dungeon underneath, from when the flag opens.
const growls = clip('growls-loop');
for (let i = Math.round(cues.tear * RATE); i < length * RATE; i++) mix[i] += growls[i % growls.length] * 0.16;

const wav = join(HERE, 'build', 'mix.f32');
writeFileSync(wav, Buffer.from(mix.buffer, 0, Math.round(length * RATE) * 4));
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', wav, '-af', 'highpass=f=60,alimiter=limit=0.84:level=false', '-c:a', 'pcm_s16le', join(PUBLIC, 'tutorial.wav')]);

const parts = PARTS.map((p, i) => ({ ...p, from: starts[p.id], to: starts[PARTS[i + 1]?.id] ?? length }));
writeFileSync(join(HERE, 'src', 'timeline.json'), `${JSON.stringify({ fps: FPS, length, parts, cues, captions }, null, 1)}\n`);
writeFileSync(
  join(WEB, 'src', 'party', 'tutorial-parts.ts'),
  `// Written by video/audio.mjs: where each part of the tutorial video starts and ends, in seconds.\nexport const PARTS = [\n${parts
    .filter((p) => p.id !== 'flag')
    .map((p) => `  { label: '${p.label}', from: ${p.from.toFixed(2)}, to: ${p.to.toFixed(2)} },\n`)
    .join('')}] as const;\n`,
);

for (const orc of ['grizzock', 'krug', 'vorgash', 'snarlbottom', 'mudgut', 'skagrot']) copyFileSync(join(WEB, 'public', 'portraits', `${orc}.webp`), join(PUBLIC, `${orc}.webp`));
const fonts = join(HERE, 'node_modules');
copyFileSync(join(fonts, '@fontsource/pirata-one/files/pirata-one-latin-400-normal.woff2'), join(PUBLIC, 'pirata.woff2'));
copyFileSync(join(fonts, '@fontsource/anton/files/anton-latin-400-normal.woff2'), join(PUBLIC, 'anton.woff2'));
copyFileSync(join(fonts, '@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2'), join(PUBLIC, 'newsreader.woff2'));
