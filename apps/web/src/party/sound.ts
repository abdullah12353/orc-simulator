// The party's noises on a phone (#83): clips from /audio/party/, a loop underneath them, and a honk and a
// gong made on the spot for when there's no clip. Phones only allow sound after a tap, so the first tap
// anywhere wakes it. A missing clip is silence, never an error.
let audio: AudioContext | null = null;
let out: AudioNode | null = null;
const clips = new Map<string, Promise<AudioBuffer | null>>();

/** iPhones: play even with the switch on the side set to silent. On a phone call that'd be fighting the call for the
 *  speaker, so then it only asks to be heard as well. */
let onACall = false;
function asSession(): void {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = onACall ? 'ambient' : 'playback';
}
export function mixWithCalls(on: boolean): void {
  if (on === onACall) return;
  onACall = on;
  if (audio) asSession();
}

export function wakeSound(): void {
  try {
    if (!audio) {
      audio = new AudioContext();
      // Several things at once mustn't crackle.
      const squash = audio.createDynamicsCompressor();
      squash.connect(audio.destination);
      out = squash;
      asSession();
    }
    if (audio.state !== 'running') void audio.resume();
  } catch {
    // no sound on this phone
  }
}

const awake = () => audio?.state === 'running';

/** Fetched and decoded once, then kept. Null until there's been a tap, so ask again. */
export function loadClip(name: string): Promise<AudioBuffer | null> {
  if (!audio) return Promise.resolve(null);
  let clip = clips.get(name);
  if (!clip) {
    const ctx = audio;
    clip = fetch(`${import.meta.env.BASE_URL}audio/party/${name}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((bytes) => ctx.decodeAudioData(bytes))
      .catch(() => {
        // Perhaps only the signal: the next one to ask tries again.
        clips.delete(name);
        return null;
      });
    clips.set(name, clip);
  }
  return clip;
}

/** The loop at the bottom of it all. It drops while anything else is playing. */
let bed: { clip: string; loud: number; gain: GainNode; stop: () => void } | null = null;
let busyUntil = 0;

/** Plays a clip, or `or` if it isn't there. False if neither could be. `chat` is an orc talking, who can be shut up, and
 * `afar` is through a wall, off to one side. */
export async function playClip(name: string, { or, loud = 1, rate = 1, chat = false, afar = false, still = () => true }: { or?: string; loud?: number; rate?: number; chat?: boolean; afar?: boolean; still?: () => boolean } = {}): Promise<boolean> {
  if (!awake()) return false;
  const clip = (await loadClip(name)) ?? (or ? await loadClip(or) : null);
  if (!clip || !audio || !out || !awake() || !still()) return false;
  const source = audio.createBufferSource();
  const gain = audio.createGain();
  source.buffer = clip;
  source.playbackRate.value = rate;
  gain.gain.value = loud;
  source.connect(gain).connect(afar ? wall(audio, out) : out);
  source.start();
  const into = afar ? distant : chat ? talking : playing;
  into.add(source);
  source.onended = () => into.delete(source);
  if (bed && loud > 0.6) {
    const t = audio.currentTime;
    busyUntil = Math.max(busyUntil, t + clip.duration / rate);
    bed.gain.gain.cancelScheduledValues(t);
    bed.gain.gain.setTargetAtTime(bed.loud * 0.35, t, 0.1);
    bed.gain.gain.setTargetAtTime(bed.loud, busyUntil, 0.6);
  }
  return true;
}
const playing = new Set<AudioBufferSourceNode>();
const talking = new Set<AudioBufferSourceNode>();
const distant = new Set<AudioBufferSourceNode>();

/** Whatever goes through it sounds as if it's next door, on one side or the other. */
function wall(ctx: AudioContext, to: AudioNode): AudioNode {
  const muffle = ctx.createBiquadFilter();
  muffle.type = 'lowpass';
  muffle.frequency.value = 1_100 + Math.random() * 1_400;
  const side = ctx.createStereoPanner();
  side.pan.value = Math.random() * 1.6 - 0.8;
  muffle.connect(side).connect(to);
  return muffle;
}

/** The loop all but stops for this long, so that everybody listens. */
export function dip(seconds: number): void {
  if (!audio || !bed) return;
  const t = audio.currentTime;
  busyUntil = Math.max(busyUntil, t + seconds);
  bed.gain.gain.cancelScheduledValues(t);
  bed.gain.gain.setTargetAtTime(bed.loud * 0.04, t, 0.15);
  bed.gain.gain.setTargetAtTime(bed.loud, busyUntil, 0.6);
}

const FADE_S = 1.5;

/** Puts a loop underneath, fading the old one out. Null stops it. Safe to call as often as you like. */
export function setBed(next: { clip: string; loud: number } | null): void {
  if (bed?.clip === next?.clip) return;
  bed?.stop();
  bed = null;
  if (!next || !audio || !out || !awake()) return;
  const ctx = audio;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(next.loud, ctx.currentTime, 0.8);
  gain.connect(out);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const sources = new Set<AudioBufferSourceNode>();
  let stopped = false;
  const mine = {
    ...next,
    gain,
    stop: () => {
      stopped = true;
      clearTimeout(timer);
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      for (const s of sources) s.stop(ctx.currentTime + 2);
    },
  };
  bed = mine;
  void loadClip(next.clip).then((clip) => {
    if (stopped) return;
    if (!clip) {
      // Nothing to play: leave the place free, so it's tried again next time the game moves.
      if (bed === mine) bed = null;
      return;
    }
    // Each time round starts before the last one ends, so an MP3's silent edges are never heard.
    const round = (at: number) => {
      const source = ctx.createBufferSource();
      const edge = ctx.createGain();
      source.buffer = clip;
      edge.gain.setValueAtTime(0, at);
      edge.gain.linearRampToValueAtTime(1, at + FADE_S);
      edge.gain.setValueAtTime(1, at + clip.duration - FADE_S);
      edge.gain.linearRampToValueAtTime(0, at + clip.duration);
      source.connect(edge).connect(gain);
      source.start(at);
      sources.add(source);
      source.onended = () => sources.delete(source);
      const next = at + clip.duration - FADE_S;
      // Woken a second early. After a sleep the time's long gone, so it picks up from now.
      timer = setTimeout(() => round(Math.max(next, ctx.currentTime)), Math.max(0, (next - ctx.currentTime - 1) * 1000));
    };
    round(ctx.currentTime);
  });
}

/** Whatever clip's still going, cut off. */
export function hush(): void {
  for (const s of playing) s.stop();
  playing.clear();
  shutUp();
  quieten();
}

/** Only whoever's next door. */
export function quieten(): void {
  for (const s of distant) s.stop();
  distant.clear();
}

/** Only the orc who's talking, mid-word. */
export function shutUp(): void {
  for (const s of talking) s.stop();
  talking.clear();
}

/** One note: a wave sliding from one pitch to another, louder then gone. */
function note(type: OscillatorType, from: number, to: number, start: number, length: number, loud: number): void {
  if (!audio || !out || !awake()) return;
  const t = audio.currentTime + start;
  const wave = audio.createOscillator();
  const nose = audio.createBiquadFilter();
  const gain = audio.createGain();
  wave.type = type;
  wave.frequency.setValueAtTime(from, t);
  wave.frequency.exponentialRampToValueAtTime(to, t + length);
  nose.type = 'bandpass';
  nose.frequency.value = from * 3;
  nose.Q.value = 1.4;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(loud, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  wave.connect(nose).connect(gain).connect(out);
  wave.start(t);
  wave.stop(t + length + 0.05);
}

/** The goose, at once: a real one if it's been fetched in time, or the phone's own impression. */
export function honk(): void {
  void playClip('goose').then((played) => {
    if (played) return;
    note('sawtooth', 420, 300, 0, 0.22, 0.9);
    note('sawtooth', 460, 270, 0.3, 0.38, 1);
  });
}

export function gong(): void {
  note('triangle', 196, 190, 0, 1.8, 0.9);
  note('triangle', 293, 288, 0, 1.2, 0.5);
}

/** A clock, and a sharper one when there's hardly any time left. */
export function tick(sharp: boolean): void {
  note('square', sharp ? 640 : 420, sharp ? 560 : 360, 0, 0.07, 2.2);
  if (sharp) note('square', 640, 560, 0.5, 0.07, 1.6);
}

export function buzz(pattern: number | number[]): void {
  // Not on iPhones, which have no vibration for web pages.
  if ('vibrate' in navigator) navigator.vibrate(pattern);
}
