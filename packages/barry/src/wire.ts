// What a phone and its room say to each other (#89), over one WebSocket. The codes, and what the closing
// numbers mean, are game one's.
import type { Action, View } from './game.ts';

export type FromPhone =
  /** First thing on every socket. Without a name, a phone the room doesn't know is asked for one. */
  | { type: 'hello'; key: string; name?: string }
  | { type: 'do'; action: Action }
  /** The host's hung a picture behind the bar, or taken it down. */
  | { type: 'picture'; picture: string | null };

export type ToPhone =
  | { type: 'state'; view: View; now: number }
  /** The room doesn't know this phone: who's here already. */
  | { type: 'stranger'; names: string[]; playing: boolean }
  /** What's hanging behind the bar. Sent on its own, so it isn't sent again with every tap. */
  | { type: 'picture'; picture: string | null }
  | { type: 'no'; line: string };

/** The biggest picture a room will hang, as the characters of its data URL. */
export const MAX_PICTURE = 120_000;
/** A picture, and nothing that can carry a script: no SVG, and no address to go and fetch it from. */
export const isPicture = (x: unknown): x is string =>
  typeof x === 'string' && x.length <= MAX_PICTURE && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(x);
