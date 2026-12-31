// The noises in A Pint Too Farage. A splat or a stamp's yours, and it comes out of your own phone. Barry, the orcs and
// anything the whole pub hears come out of one phone if you're all in the same room, or all of them if you aren't.
import { loadClip, playClip, shutUp } from '../party/sound.ts';
import type { words } from '@orc/pint';

/** `folder/name` under /audio, as the player of clips wants it, which is from game one's folder. */
const at = (clip: string): string => (clip.startsWith('party/') ? clip.slice(6) : `../${clip}`);

const MINE = ['throw', 'splat', 'boing', 'glug', 'stamp', 'wrong', 'click', 'ding', 'whirl'] as const;
export type Noise = (typeof MINE)[number];
/** Fetched before the first round, so the first splat isn't late. */
export const fetchNoises = (): void => MINE.forEach((n) => void loadClip(at(`pint/${n}`)));

export const noise = (n: Noise, loud = 0.8, rate = 1): void => void playClip(at(`pint/${n}`), { loud, rate });
export const everybody = (clip: string, aloud: boolean, loud = 1): void => {
  if (aloud) void playClip(at(clip), { loud });
};
/** The ones he's about to need. Somebody shouting ORDER can't be late. */
export const fetchVoices = (said: readonly words.Said[]): void => said.forEach((s) => void loadClip(at(s.clip)));
let turn = 0;
/** Somebody saying something. Whoever was talking stops. */
export function speak(said: words.Said, aloud: boolean): void {
  if (!aloud) return;
  const mine = ++turn;
  shutUp();
  // It might still be on its way down when somebody else starts.
  void playClip(at(said.clip), { chat: true, still: () => mine === turn });
}
/** Six orcs, one word. They don't quite start together. */
export function allShout(aloud: boolean): void {
  if (!aloud) return;
  ['krug', 'skagrot', 'mudgut', 'grizzock', 'snarlbottom', 'vorgash'].forEach((orc, i) => setTimeout(() => void playClip(at(`pint/name-${orc}`), { loud: 0.6 }), i * 45));
}
