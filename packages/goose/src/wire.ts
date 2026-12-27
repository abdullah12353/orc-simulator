// What a phone and its room say to each other (#95), over one WebSocket. The codes, and what the closing
// numbers mean, are game one's.
import type { Action, View } from './game.ts';

export type FromPhone =
  /** First thing on every socket. Without a name, a phone the room doesn't know is asked for one. */
  { type: 'hello'; key: string; name?: string } | { type: 'do'; action: Action };

export type ToPhone =
  | { type: 'state'; view: View; now: number }
  /** The room doesn't know this phone: who's here already. */
  | { type: 'stranger'; names: string[]; playing: boolean }
  | { type: 'no'; line: string };
