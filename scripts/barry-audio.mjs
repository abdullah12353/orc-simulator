// The sounds in Where's Barry? (#89), as small MP3s in apps/web/public/audio/barry/. There are three kinds:
// - the phone, the car, the door, and Susan's end of the line, all made here out of sums and noise, for nothing;
// - Barry, cut out of the take that was picked (voices/designs/, git-ignored);
// - the rest of Barry's lines, once they're recorded as voices/takes/barry/<clip>.mp3 (git-ignored too).
// It writes down how long each one lasts in apps/web/src/barry/clips.ts. Any line of Barry's that isn't in there
// gets shouted by somebody in the pub instead. Needs ffmpeg. `npm run barry:audio`
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const TO = join(ROOT, 'apps', 'web', 'public', 'audio', 'barry');
const PICKED = join(ROOT, 'voices', 'designs', 'barry-7.mp3');
const TAKES = join(ROOT, 'voices', 'takes', 'barry');
mkdirSync(TO, { recursive: true });

// ---- sums and noise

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
/** Mixes `x` into `out`, starting `at` seconds in. */
function add(out, x, at, loud = 1) {
  const from = Math.round(at * SR);
  for (let i = 0; i < x.length && from + i < out.length; i++) out[from + i] += x[i] * loud;
  return out;
}
/** Straight lines between [time, value] points. */
function line(points) {
  return (t) => {
    const i = points.findIndex(([at]) => at > t);
    if (i === 0) return points[0][1];
    if (i < 0) return points.at(-1)[1];
    const [[a, x], [b, y]] = [points[i - 1], points[i]];
    return x + ((y - x) * (t - a)) / (b - a);
  };
}
/** One filter, whose pitch can move while it runs. */
function filter(x, kind, freq, q = 0.8) {
  const at = typeof freq === 'function' ? freq : () => freq;
  const out = new Float32Array(x.length);
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  let [b0, b1, b2, a1, a2] = [0, 0, 0, 0, 0];
  for (let i = 0; i < x.length; i++) {
    if (i % 32 === 0) {
      const w = (TAU * Math.min(SR * 0.45, Math.max(20, at(i / SR)))) / SR;
      const [cos, alpha] = [Math.cos(w), Math.sin(w) / (2 * q)];
      const a0 = 1 + alpha;
      if (kind === 'low') [b0, b1, b2] = [(1 - cos) / 2, 1 - cos, (1 - cos) / 2];
      else if (kind === 'high') [b0, b1, b2] = [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2];
      else [b0, b1, b2] = [alpha, 0, -alpha];
      [b0, b1, b2, a1, a2] = [b0 / a0, b1 / a0, b2 / a0, (-2 * cos) / a0, (1 - alpha) / a0];
    }
    const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    [x2, x1, y2, y1] = [x1, x[i], y1, y];
    out[i] = y;
  }
  return out;
}
const shaped = (x, f) => x.map((v, i) => v * f(i / SR));
const warm = (x, drive) => x.map((v) => Math.tanh(v * drive));
/** What a phone line does to anything that goes down it. */
const downTheLine = (x) => filter(warm(filter(x, 'high', 380, 0.8), 1.6), 'low', 2_700, 0.8);

/** Something struck: [times the pitch, how loud, how long it rings]. */
const struck = (f, partials, seconds) => make(seconds, (t) => partials.reduce((s, [times, loud, rings]) => s + loud * Math.sin(TAU * f * times * t) * Math.exp(-t / rings), 0));
/** A short burst of noise around one pitch: a click, a crunch, a knock. */
const knock = (f, q, rings, seconds = rings * 6) => shaped(filter(make(seconds, hiss), 'band', f, q), (t) => Math.exp(-t / rings) * 3);

/** An engine: a thump for every time it fires. `rate` is thumps a second. */
function engine(seconds, rate, loud) {
  let phase = 0;
  const thump = make(seconds, (t) => {
    phase += rate(t) / SR;
    const p = phase % 1;
    // Every other one's a bit weak. It's that sort of car.
    return Math.exp(-p * 7) * Math.sin(TAU * p * 3) * (Math.floor(phase) % 2 ? 0.7 : 1);
  });
  const rattle = shaped(filter(make(seconds, hiss), 'band', 900, 0.7), (t) => 0.25 * loud(t));
  return shaped(warm(add(filter(thump, 'low', 1_600), rattle, 0), 2.4), loud);
}
/** Tyres on gravel: a lot of very small stones. */
function gravel(seconds, thick) {
  const out = silence(seconds);
  for (let t = 0; t < seconds; t += between(0.0008, 0.006) / Math.max(0.12, thick(t))) add(out, knock(between(900, 4_200), 3, between(0.001, 0.004)), t, between(0.2, 1) * thick(t));
  return out;
}

/** Susan, from across a pub: all of the tune and none of the words. Each bit is [seconds, pitch at the start, pitch at the end]. */
function susan(bits) {
  const out = silence(bits.reduce((s, [d]) => s + d + 0.035, 0.25));
  let at = 0.02;
  let phase = 0;
  for (const [d, from, to] of bits) {
    const n = d * SR;
    const buzz = make(d, (t) => {
      const wobble = 1 + 0.012 * Math.sin(TAU * 5.5 * t);
      phase += ((from + (to - from) * (t / d)) * wobble) / SR;
      const p = phase % 1;
      return p * 2 - 1 + 0.5 * Math.sign(Math.sin(TAU * phase));
    });
    // "Wah": a hand over the end of a trombone, off it, and back on.
    const open = (t) => Math.sin(Math.PI * Math.min(1, t / d) ** 0.75);
    const wah = filter(filter(buzz, 'low', (t) => 330 + 1_550 * open(t) ** 1.5, 4), 'low', 2_400, 0.7);
    add(out, shaped(wah, (t) => Math.min(1, t / 0.02, (n / SR - t) / 0.03) * (0.3 + 0.7 * open(t))), at);
    at += d + between(0.015, 0.05);
  }
  return downTheLine(out);
}

const SOUNDS = {
  /** An old phone with a bell in it. Two rings, then the gap's the game's. */
  ring() {
    const out = silence(1.75);
    const bell = [[1, 1, 0.2], [2.01, 0.32, 0.13], [2.76, 0.55, 0.11], [4.1, 0.24, 0.06], [5.43, 0.2, 0.04]];
    const bells = [struck(1_065, bell, 0.8), struck(1_340, bell, 0.8)];
    for (const start of [0, 0.6]) {
      for (let k = 0; k < 20; k++) {
        add(out, bells[k % 2], start + k * 0.021, between(0.8, 1));
        add(out, knock(2_600, 2, 0.002), start + k * 0.021, 0.5);
      }
    }
    return out;
  },
  /** The handset comes up, and there she is. */
  pickup() {
    const out = silence(0.55);
    for (const [at, f, loud] of [[0, 1_500, 1], [0.045, 2_300, 0.7], [0.15, 900, 0.55], [0.17, 1_900, 0.4]]) add(out, knock(f, 2.5, 0.006), at, loud);
    return add(out, shaped(filter(make(0.35, hiss), 'band', 1_700, 0.6), line([[0, 0], [0.05, 0.05], [0.35, 0]])), 0.2);
  },
  /** Clunk, and the dialling tone. */
  hangup() {
    const out = silence(1.5);
    add(out, knock(240, 1.5, 0.03), 0, 1);
    add(out, knock(1_700, 2, 0.008), 0.005, 0.8);
    add(out, knock(1_300, 2, 0.006), 0.07, 0.4);
    const tone = make(1.15, (t) => (Math.sin(TAU * 350 * t) + Math.sin(TAU * 450 * t)) * 0.16 * Math.min(1, t / 0.01, (1.15 - t) / 0.15));
    return add(out, tone, 0.32);
  },
  'susan-1': () => susan([[0.2, 262, 280], [0.15, 300, 330], [0.4, 330, 470]]),
  'susan-2': () => susan([[0.13, 300, 320], [0.12, 330, 330], [0.18, 360, 400], [0.12, 340, 320], [0.13, 310, 300], [0.42, 320, 440]]),
  'susan-3': () => susan([[0.26, 380, 350], [0.24, 340, 300], [0.5, 300, 205]]),
  'susan-4': () => susan([[0.11, 290, 310], [0.1, 320, 330], [0.12, 350, 360], [0.16, 400, 380], [0.1, 350, 330], [0.1, 320, 330], [0.12, 340, 350], [0.13, 330, 310], [0.36, 330, 450]]),
  'susan-5': () => susan([[0.3, 270, 400], [0.12, 330, 320], [0.14, 330, 350], [0.2, 370, 340], [0.44, 330, 240]]),
  /** The pips: three of these, then a long one. */
  pip: () => make(0.12, (t) => Math.sin(TAU * 1_000 * t) * Math.min(1, t / 0.004, (0.12 - t) / 0.004)),
  go: () => make(0.6, (t) => Math.sin(TAU * 1_000 * t) * Math.min(1, t / 0.004, (0.6 - t) / 0.02)),
  /** Caught. */
  buzzer: () =>
    filter(make(0.75, (t) => (((t * 116) % 1) - 0.5 + Math.sign(Math.sin(TAU * 174 * t)) * 0.45 + (((t * 61) % 1) - 0.5) * 0.6) * Math.min(1, t / 0.005, (0.75 - t) / 0.03)), 'low', 3_400),
  /** A very big camera. */
  shutter() {
    const out = silence(0.7);
    for (const [at, f, loud, rings] of [[0, 2_800, 0.8, 0.004], [0.012, 1_100, 1, 0.012], [0.1, 3_400, 0.6, 0.005], [0.115, 800, 0.9, 0.016]]) add(out, knock(f, 1.6, rings), at, loud);
    // Winding it on.
    for (let k = 0; k < 14; k++) add(out, knock(3_000 + k * 60, 4, 0.002), 0.26 + k * 0.022, 0.28);
    return out;
  },
  /** Her big coat. */
  zip() {
    const teeth = (t) => 0.35 + 0.65 * Math.abs(Math.sin(Math.PI * t * (70 + 190 * t)));
    const up = shaped(filter(make(0.75, hiss), 'band', (t) => 1_300 + 4_600 * (t / 0.75) ** 1.5, 2.2), (t) => teeth(t) * Math.min(1, t / 0.05, (0.75 - t) / 0.02));
    return add(add(silence(0.95), up, 0.05, 1.5), knock(3_600, 2, 0.006), 0.79, 0.8);
  },
  /** She gets in, and it starts on the third go. */
  car() {
    const out = silence(3.4);
    add(out, knock(120, 1.2, 0.07), 0, 1.6);
    add(out, knock(1_100, 1, 0.02), 0, 0.8);
    for (const [at, lasts] of [[0.65, 0.42], [1.2, 0.36], [1.68, 0.3]]) {
      add(out, shaped(engine(lasts, () => 13, () => 1), (t) => 0.5 + 0.5 * Math.abs(Math.sin(TAU * 5 * t))), at, 0.55);
      add(out, shaped(filter(make(lasts, hiss), 'band', 620, 2), (t) => 0.4 + 0.6 * Math.abs(Math.sin(TAU * 6.5 * t))), at, 0.8);
    }
    return add(out, engine(1.4, line([[0, 26], [0.25, 74], [0.6, 40], [1.4, 34]]), line([[0, 0.2], [0.15, 1], [0.9, 0.7], [1.4, 0]])), 2);
  },
  /** She's at the lights. */
  indicator() {
    const out = silence(2.5);
    for (let k = 0; k < 7; k++) {
      add(out, knock(k % 2 ? 1_750 : 2_350, 6, 0.006), k * 0.36, 1);
      add(out, knock(k % 2 ? 420 : 560, 4, 0.01), k * 0.36, 0.7);
    }
    return out;
  },
  /** She's in the car park. */
  gravel() {
    const out = silence(2.3);
    add(out, engine(2.1, line([[0, 46], [1.6, 27], [2.1, 22]]), line([[0, 0.1], [0.3, 0.55], [1.7, 0.5], [2.1, 0]])), 0, 0.6);
    return add(out, gravel(2, line([[0, 0.25], [0.7, 1], [1.5, 0.9], [2, 0.05]])), 0.05, 0.9);
  },
  /** That's her car. */
  engine() {
    const out = silence(2.4);
    add(out, engine(2.35, line([[0, 58], [1.3, 38], [1.9, 24], [2.35, 9]]), line([[0, 0.05], [0.9, 0.9], [1.9, 0.9], [2.35, 0]])), 0);
    return add(out, gravel(1.8, line([[0, 0.05], [1, 0.8], [1.8, 0.05]])), 0.2, 0.6);
  },
  /** Her handbrake. Barry'd know it anywhere. */
  brake() {
    const out = silence(1.15);
    let at = 0.02;
    for (let k = 0; k < 12; k++) {
      add(out, knock(1_500 + k * 95, 5, 0.007), at, 1);
      add(out, knock(430 + k * 22, 3, 0.012), at, 0.9);
      at += 0.034 + 0.0035 * k;
    }
    return add(out, knock(210, 1.2, 0.04), at + 0.03, 1);
  },
  'car-door'() {
    const out = silence(1.5);
    add(out, knock(1_400, 2, 0.01), 0, 0.7);
    // It wants oiling.
    let phase = 0;
    const squeak = make(0.55, (t) => ((phase += line([[0, 190], [0.3, 330], [0.55, 240]])(t) / SR) % 1) - 0.5);
    add(out, shaped(filter(squeak, 'band', 1_500, 5), (t) => Math.sin((Math.PI * t) / 0.55) * 0.9), 0.08);
    add(out, knock(95, 1.1, 0.09), 0.95, 2);
    return add(out, knock(900, 0.9, 0.025), 0.95, 1);
  },
  /** Somebody walking who knows where they're going. */
  steps() {
    const out = silence(2.3);
    for (let k = 0; k < 5; k++) {
      add(out, gravel(0.17, line([[0, 1], [0.17, 0.15]])), k * 0.43, 0.8);
      add(out, knock(170, 1.4, 0.02), k * 0.43, 1);
    }
    return out;
  },
  /** The pub door, which nobody's ever oiled either. */
  creak() {
    let phase = 0;
    const pitch = line([[0, 42], [0.5, 96], [0.9, 60], [1.4, 130], [1.9, 88]]);
    const slip = make(1.9, (t) => {
      phase += (pitch(t) * (1 + 0.05 * hiss())) / SR;
      return Math.exp(-(phase % 1) * 16);
    });
    const wood = add(add(filter(slip, 'band', 640, 6), filter(slip, 'band', 1_330, 7), 0, 0.9), filter(slip, 'band', 2_500, 6), 0, 0.5);
    return shaped(wood, line([[0, 0], [0.08, 0.8], [0.6, 0.5], [1.4, 1], [1.8, 0.7], [1.9, 0]]));
  },
  knock() {
    const out = silence(1.3);
    for (const at of [0, 0.3, 0.6]) {
      add(out, knock(150, 1.6, 0.035), at, 1.5);
      add(out, knock(420, 2, 0.02), at, 1);
      add(out, knock(1_900, 1, 0.004), at, 0.5);
    }
    return out;
  },
  /** Off home, with somebody in the back. */
  'drive-off'() {
    const out = silence(3.2);
    add(out, engine(3.1, line([[0, 24], [0.4, 66], [1.1, 88], [1.2, 56], [2.2, 96], [2.3, 70], [3.1, 92]]), line([[0, 0.3], [0.4, 1], [1.4, 0.75], [3.1, 0]])), 0);
    return add(out, gravel(1.1, line([[0, 1], [0.5, 0.7], [1.1, 0]])), 0.25, 0.6);
  },
};

/** The loudest tenth of a second is as loud in all of them, and nothing's clipped. */
function evened(x) {
  const block = SR / 10;
  let loudest = 0;
  for (let i = 0; i < x.length; i += block / 2) {
    let sum = 0;
    for (let j = i; j < Math.min(x.length, i + block); j++) sum += x[j] * x[j];
    loudest = Math.max(loudest, Math.sqrt(sum / block));
  }
  const gain = 0.24 / loudest;
  const top = 0.84;
  return x.map((v) => top * Math.tanh((v * gain) / top));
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

// ---- turning them into MP3s

function ffmpeg(args, name) {
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...args, '-ac', '1', '-ar', '44100', '-map_metadata', '-1', join(TO, `${name}.mp3`)], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error(`ffmpeg failed on ${name}`);
}
/** How long a clip lasts, in milliseconds. */
function ms(name) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', join(TO, `${name}.mp3`)], { encoding: 'utf8' });
  if (!(Number(r.stdout) > 0)) throw new Error(`ffprobe can’t time ${name}`);
  return Math.round(Number(r.stdout) * 1000);
}

const tmp = mkdtempSync(join(tmpdir(), 'barry-'));
Object.entries(SOUNDS).forEach(([name, sound], i) => {
  seed = 89 + i * 1_000;
  const file = join(tmp, `${name}.wav`);
  writeFileSync(file, wav(evened(sound())));
  ffmpeg(['-i', file, '-b:a', '64k'], name);
});
rmSync(tmp, { recursive: true });

const quiet = 'silenceremove=start_periods=1:start_threshold=-48dB';
const evenly = `${quiet},areverse,${quiet},areverse,loudnorm=I=-14:TP=-1.5`;
/** What he says in the take that was picked, and where, in seconds. */
const SAID = { 'oi-oi': [0, 2.45], 'which-tea': [2.5, 6.98], moat: [7, 13.55], 'just-the-one': [13.6, 18.91] };
if (existsSync(PICKED)) for (const [name, [from, to]] of Object.entries(SAID)) ffmpeg(['-ss', String(from), '-t', String(to - from), '-i', PICKED, '-af', evenly, '-b:a', '80k'], name);
else console.log('No voices/designs/barry-7.mp3 here, so Barry’s own clips are left as they are.');
const takes = existsSync(TAKES) ? readdirSync(TAKES).filter((f) => f.endsWith('.mp3')) : [];
for (const f of takes) {
  const name = f.slice(0, -4);
  if (name in SOUNDS) throw new Error(`There’s already a sound called ${name}. Call Barry’s something else.`);
  ffmpeg(['-i', join(TAKES, f), '-af', evenly, '-b:a', '80k'], name);
}

const names = readdirSync(TO).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort();
writeFileSync(
  join(ROOT, 'apps', 'web', 'src', 'barry', 'clips.ts'),
  `// Written by scripts/barry-audio.mjs: how long each of the pub’s sounds lasts, in milliseconds.\nexport const LENGTHS: Readonly<Record<string, number>> = {\n${names.map((n) => `  ${JSON.stringify(n)}: ${ms(n)},\n`).join('')}};\n`,
);
console.log(`${names.length} sounds.`);
