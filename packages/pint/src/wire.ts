// What a phone and its room say to each other in A Pint Too Farage, over one WebSocket. The codes, and what the closing
// numbers mean, are game one's.
import type { Action, View } from './game.ts';
import type { Mood } from './words.ts';

export type FromPhone =
  /** First thing on every socket. Without a name, a phone the room doesn't know is asked for one. */
  | { type: 'hello'; key: string; name?: string }
  /** `when` is when he did it, by the room's clock as his phone has it. A bad signal shouldn't lose him a milkshake. */
  | { type: 'do'; action: Action; when?: number }
  /** His orc's got something to say, between rounds. It's passed straight on and never kept. */
  | ({ type: 'heckle' } & Heckle);

export type ToPhone =
  | { type: 'state'; view: View; now: number }
  | { type: 'stranger'; names: string[]; playing: boolean }
  | ({ type: 'heckle'; who: string } & Heckle)
  | { type: 'no'; line: string };

/** Which of his orc's lines: the words stay on the phones, so nobody can send anybody anything else. */
export interface Heckle {
  mood: Mood;
  n: number;
}
/** He can't get another one in for this long. */
export const HECKLE_GAP_MS = 1_500;
export const isHeckle = (m: { mood?: unknown; n?: unknown }): m is Heckle => (m.mood === 'gloat' || m.mood === 'excuse' || m.mood === 'back') && Number.isInteger(m.n) && (m.n as number) >= 0 && (m.n as number) < 100;
