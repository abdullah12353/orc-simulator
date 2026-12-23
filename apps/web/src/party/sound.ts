// The party's two noises, made on the phone (#83): a honk for whoever's been caught, and a gong when the
// row's over. Phones only allow sound after a tap, so the first tap anywhere wakes it.
let audio: AudioContext | null = null;

export function wakeSound(): void {
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') void audio.resume();
  } catch {
    // no sound on this phone
  }
}

/** One note: a wave sliding from one pitch to another, louder then gone. */
function note(type: OscillatorType, from: number, to: number, start: number, length: number, loud: number): void {
  if (!audio || audio.state !== 'running') return;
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
  wave.connect(nose).connect(gain).connect(audio.destination);
  wave.start(t);
  wave.stop(t + length + 0.05);
}

export function honk(): void {
  note('sawtooth', 420, 300, 0, 0.22, 0.9);
  note('sawtooth', 460, 270, 0.3, 0.38, 1);
}

export function gong(): void {
  note('triangle', 196, 190, 0, 1.8, 0.9);
  note('triangle', 293, 288, 0, 1.2, 0.5);
}

export function buzz(pattern: number | number[]): void {
  // Not on iPhones, which have no vibration for web pages.
  if ('vibrate' in navigator) navigator.vibrate(pattern);
}
