// Barry's strut (#92): a tuba, a banjo, somebody clicking his fingers, and him whistling. It's all worked out
// here, a wave at a time, so it's ours and it cost nothing. audio.mjs says when it goes and when it stops dead.
const RATE = 44_100;
export const BPM = 112;
export const BEAT = 60 / BPM;

const hz = (note) => 440 * 2 ** ((note - 69) / 12);
/** The same noise every time, or no two soundtracks would match. */
function dice(seed) {
  let s = seed;
  return () => {
    s = (s * 1_664_525 + 1_013_904_223) >>> 0;
    return s / 2 ** 31 - 1;
  };
}

// ---- who's in the band

/** Lips and brass: bright as it starts, then rounder, and it slides up onto the note. */
function tuba(note, len) {
  const n = Math.round((len + 0.08) * RATE);
  const out = new Float32Array(n);
  const f = hz(note);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    phase += (2 * Math.PI * f * (1 - 0.035 * Math.exp(-t / 0.018))) / RATE;
    const bright = 0.55 + 0.75 * Math.exp(-t / 0.07);
    let x = 0;
    for (let h = 1; h <= 10; h++) x += Math.sin(h * phase + h * 0.3) * (h === 1 ? 0.8 : bright ** (h - 1) / h ** 0.45);
    const loud = Math.min(1, t / 0.016) * (0.62 + 0.38 * Math.exp(-t / 0.12)) * Math.min(1, Math.max(0, (len + 0.08 - t) / 0.07));
    out[i] = Math.tanh(x * 0.5) * loud;
  }
  return out;
}

/** A plucked string that's damped with the side of the hand. */
function pluck(note, len, roll, soft) {
  const n = Math.round(len * RATE);
  const out = new Float32Array(n);
  const wait = RATE / hz(note);
  const size = Math.floor(wait);
  const part = wait - size;
  const string = new Float32Array(size + 1);
  let last = 0;
  for (let i = 0; i <= size; i++) string[i] = last = last * soft + roll() * (1 - soft);
  // A string's only plucked at one place, and that's what makes it a banjo.
  const shaped = string.map((x, i) => x - 0.8 * string[(i + Math.floor(size * 0.86)) % size]);
  const line = new Float32Array(n + size + 2);
  line.set(shaped.subarray(0, size + 1));
  for (let i = size + 1; i < line.length; i++) {
    const a = line[i - size - 1];
    const b = line[i - size];
    line[i] = 0.9935 * (0.5 * (a + b) * part + b * (1 - part));
  }
  for (let i = 0; i < n; i++) out[i] = line[i] * Math.min(1, (n - i) / (0.03 * RATE)) * Math.exp(-i / RATE / 0.17);
  return out;
}
function banjo(notes, loud, roll) {
  const len = 0.34;
  const out = new Float32Array(Math.round((len + 0.05) * RATE));
  notes.forEach((note, i) => {
    const from = Math.round(i * 0.009 * RATE);
    pluck(note, len, roll, 0.35).forEach((x, j) => (out[from + j] += x * loud * (1 - i * 0.08)));
  });
  return out.map((x) => Math.tanh(x * 1.1) * 0.8);
}

/** Two fingers and a palm: it's the palm you hear. */
function click(roll) {
  const n = Math.round(0.16 * RATE);
  const out = new Float32Array(n);
  let a = 0;
  let b = 0;
  const w = (2 * Math.PI * 1900) / RATE;
  const r = 0.955;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const hit = Math.exp(-t / 0.004) * 0.5 + (t > 0.011 ? Math.exp(-(t - 0.011) / 0.012) : 0);
    const x = roll() * hit + 2 * r * Math.cos(w) * a - r * r * b;
    b = a;
    a = x;
    out[i] = Math.tanh(x * 0.14);
  }
  return out;
}
/** His heel on the floorboards. */
function stomp(roll) {
  const n = Math.round(0.22 * RATE);
  const out = new Float32Array(n);
  let phase = 0;
  let low = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    phase += (2 * Math.PI * (62 + 90 * Math.exp(-t / 0.018))) / RATE;
    low += (roll() - low) * 0.12;
    out[i] = Math.sin(phase) * Math.exp(-t / 0.06) + low * 1.4 * Math.exp(-t / 0.02);
  }
  return out;
}
/** A brush on a snare, for the shuffle. */
function brush(loud, roll) {
  const n = Math.round(0.09 * RATE);
  const out = new Float32Array(n);
  let low = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const x = roll();
    low += (x - low) * 0.5;
    out[i] = (x - low) * loud * Math.min(1, t / 0.006) * Math.exp(-t / 0.028);
  }
  return out;
}

/** One breath of whistling: he slides from note to note, wobbles on the long ones, and you can hear the air. */
function whistle(notes, roll) {
  const end = notes.at(-1).at + notes.at(-1).len + 0.1;
  const n = Math.round(end * RATE);
  const out = new Float32Array(n);
  let k = 0;
  let pitch = hz(notes[0].note) * 0.955;
  let phase = 0;
  let loud = 0;
  let a = 0;
  let b = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    while (k + 1 < notes.length && t >= notes[k + 1].at) k++;
    const { at, len, note } = notes[k];
    const since = t - at;
    const wobble = 1 + 0.0075 * Math.min(1, Math.max(0, (since - 0.16) / 0.2)) * Math.sin(2 * Math.PI * 5.6 * t);
    pitch += (hz(note) - pitch) * (1 - Math.exp(-1 / (RATE * 0.011)));
    const f = pitch * wobble;
    phase += (2 * Math.PI * f) / RATE;
    // He tongues each one a bit, so they're not all one slur.
    const want = since < len ? 0.86 + 0.14 * Math.exp(-since / 0.08) - (k && since < 0.022 ? 0.45 : 0) : 0;
    loud += (want - loud) * (1 - Math.exp(-1 / (RATE * (want > loud ? 0.009 : 0.022))));
    const r = 0.985;
    const air = roll() * 0.03 + 2 * r * Math.cos((2 * Math.PI * f) / RATE) * a - r * r * b;
    b = a;
    a = air;
    out[i] = loud * (Math.sin(phase) + 0.035 * Math.sin(2 * phase) + 0.012 * Math.sin(3 * phase) + air * 0.16);
  }
  return out;
}

// ---- what they're playing

/** The chords, two beats each: the tuba's two notes, and what the banjo does in between. */
const CHORDS = {
  G: [43, 38, [55, 59, 62, 67]],
  C: [36, 43, [55, 60, 64, 67]],
  Cm: [36, 43, [55, 60, 63, 67]],
  E7: [40, 47, [56, 59, 62, 68]],
  A7: [45, 40, [55, 61, 64, 69]],
  D7: [38, 45, [54, 60, 62, 69]],
};
const BARS = ['G', 'G', 'C', 'G', 'A7', 'D7', 'G', 'D7', 'C', 'Cm', 'G', 'E7', 'A7', 'D7', 'G', 'D7'];
/** The tune: which note, how many beats. Two to a beat are swung. A gap's where he breathes. */
const l = 2 / 3;
const s = 1 / 3;
const TUNE = [
  [[79, l], [81, s], [82, l], [83, s], [86, 1.5], [0, l - 0.5], [83, s]],
  [[88, l], [86, s], [83, 1], [79, 1.2], [0, 0.8]],
  [[84, l], [86, s], [87, l], [88, s], [91, 1.5], [0, l - 0.5], [88, s]],
  [[86, 1.6], [0, 0.4], [83, l], [81, s], [79, 0.8], [0, 0.2]],
  [[81, l], [85, s], [88, 1], [91, l], [88, s], [85, 0.9], [0, 0.1]],
  [[86, l], [84, s], [81, 1], [78, l], [81, s], [84, 0.9], [0, 0.1]],
  [[83, l], [86, s], [91, 1.2], [0, 0.133], [88, s], [86, l], [83, s], [81, s]],
  [[79, 1.1], [0, 2.9]],
  [[88, 1], [88, l], [90, s], [88, l], [84, s], [79, 0.9], [0, 0.1]],
  [[87, 1], [87, l], [89, s], [87, l], [84, s], [79, 0.9], [0, 0.1]],
  [[86, l], [88, s], [86, l], [83, s], [79, 1.3], [0, 0.7]],
  [[80, l], [83, s], [86, 1], [88, 1.4], [0, 0.6]],
  [[85, l], [85, s], [88, l], [85, s], [81, 1.3], [0, 0.7]],
  [[84, l], [81, s], [78, l], [81, s], [86, 1.6], [0, 0.4]],
  [[91, 1], [86, l], [83, s], [88, l], [86, s], [81, l], [83, s]],
  [[79, 1.1], [0, 2.9]],
];
for (const [i, bar] of TUNE.entries()) {
  const beats = bar.reduce((sum, [, b]) => sum + b, 0);
  if (Math.abs(beats - 4) > 0.01) throw new Error(`Bar ${i + 1} of the strut’s ${beats.toFixed(2)} beats.`);
}

/** Everybody in one room. */
function room(dry) {
  const out = Float32Array.from(dry);
  for (const [ms, back] of [[23.1, 0.62], [29.7, 0.6], [37.3, 0.57], [41.9, 0.55]]) {
    const d = Math.round((ms / 1000) * RATE);
    const line = new Float32Array(dry.length);
    let low = 0;
    for (let i = d; i < dry.length; i++) {
      low += (line[i - d] - low) * 0.45;
      line[i] = dry[i - d] + low * back;
      out[i] += line[i] * 0.05;
    }
  }
  return out;
}

/**
 * The strut from its first bar, for this many beats. `band` says who's still playing from which beat:
 * they drop out one by one as she gets nearer. With `ends`, it finishes on two big ones after the last beat.
 */
export function strut(beats, { band = () => 'tbcw', ends = false } = {}) {
  const roll = dice(63);
  const out = new Float32Array(Math.ceil((beats + (ends ? 4 : 0)) * BEAT * RATE) + 1);
  const put = (sound, beat, loud) => {
    const from = Math.round(beat * BEAT * RATE);
    for (let i = 0; i < sound.length && from + i < out.length; i++) out[from + i] += sound[i] * loud;
  };
  for (let beat = 0; beat < beats; beat++) {
    const [root, fifth, chord] = CHORDS[BARS[Math.floor(beat / 4) % BARS.length]];
    const who = band(beat);
    if (beat % 2 === 0) {
      if (who.includes('t')) put(tuba(beat % 4 ? fifth : root, BEAT * 0.72), beat, 0.85);
      put(stomp(roll), beat, 0.3);
    } else {
      if (who.includes('b')) put(banjo(chord, 1, roll), beat, 0.62);
      if (who.includes('c')) put(click(roll), beat, 0.55);
    }
    if (who.includes('b')) put(banjo([chord[2], chord[3]], 1, roll), beat + 2 / 3, 0.26);
    if (who.includes('c')) for (const [at, loud] of [[0, 0.1], [2 / 3, 0.16]]) put(brush(loud, roll), beat + at, 1);
  }
  // A breath at a time.
  let breath = [];
  const blow = () => {
    if (breath.length) put(whistle(breath.map((x) => ({ ...x, at: x.at - breath[0].at })), roll), breath[0].at / BEAT, 0.2);
    breath = [];
  };
  let at = 0;
  for (let bar = 0; at < beats; bar++)
    for (const [note, len] of TUNE[bar % TUNE.length]) {
      if (!note || at >= beats || !band(at).includes('w')) blow();
      else breath.push({ note, at: at * BEAT, len: Math.min(len, beats - at) * BEAT });
      at += len;
    }
  blow();
  if (ends) {
    const [low, , d7] = CHORDS.D7;
    const [home, , g] = CHORDS.G;
    put(tuba(low, BEAT * 0.4), beats, 0.9);
    put(banjo(d7, 1, roll), beats, 0.85);
    put(tuba(home, BEAT * 1.1), beats + 1, 1);
    put(banjo(g, 1, roll), beats + 1, 1);
    put(stomp(roll), beats, 0.4);
    put(stomp(roll), beats + 1, 0.5);
    put(click(roll), beats + 1, 0.6);
  }
  return room(out);
}
