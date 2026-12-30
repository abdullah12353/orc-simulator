// What a phone and its room say to each other in A Pint Too Farage, over one WebSocket. The codes, and what the closing
// numbers mean, are game one's.
import type { Action, View } from './game.ts';

export type FromPhone =
  /** First thing on every socket. Without a name, a phone the room doesn't know is asked for one. */
  | { type: 'hello'; key: string; name?: string }
  /** `when` is when he did it, by the room's clock as his phone has it. A bad signal shouldn't lose him a milkshake. */
  | { type: 'do'; action: Action; when?: number }
  /** What he's in the middle of, for the others to look at. It's passed straight on, and never kept or believed. */
  | { type: 'glance'; at: [number, number] };

export type ToPhone =
  | { type: 'state'; view: View; now: number }
  | { type: 'stranger'; names: string[]; playing: boolean }
  | { type: 'glance'; who: string; at: [number, number] }
  | { type: 'no'; line: string };

/** Two sensible numbers, or nothing. */
export const isGlance = (at: unknown): at is [number, number] => Array.isArray(at) && at.length === 2 && at.every((n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1_000);
