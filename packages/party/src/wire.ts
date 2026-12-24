// What a phone and its room say to each other (#83), over one WebSocket.
import type { Action, View } from './game.ts';

/** The close code for a room that isn't there, or has been cleared away. */
export const NO_ROOM_CODE = 4004;
/** The host's taken this phone out of the lobby. */
export const KICKED_CODE = 4005;

/** No vowels, so a code never spells anything, and no letters that sound alike across a room. */
export const CODE_LETTERS = 'BCDFGHJKLMPRSTWXZ';
export const isCode = (code: string): boolean => code.length === 4 && [...code].every((c) => CODE_LETTERS.includes(c));

export type FromPhone =
  /** First thing on every socket. Without a name, a phone the room doesn't know is asked for one. */
  { type: 'hello'; key: string; name?: string } | { type: 'do'; action: Action };
export type ToPhone =
  | { type: 'state'; view: View; now: number }
  /** The room doesn't know this phone: who's here already. */
  | { type: 'stranger'; names: string[]; playing: boolean }
  | { type: 'no'; line: string };
