// What every round of A Pint Too Farage has in common. A mini-game's one thing to do, and one plain state with a handful of
// functions that move it. Whatever's going to happen is mostly decided at the start (who pops up where, when he'll shout),
// so the phones can play it out on their own clocks and only have to say what they did.
import type { Cue, Said } from './words.ts';

export type PlayerId = string;
export type MiniId = 'milk' | 'drink' | 'find' | 'order';

/** Something for the morning paper. */
export interface Note {
  kind: string;
  who: PlayerId;
  n: number;
}

export interface Dice {
  /** 0 to 1. */
  next(): number;
  between(a: number, b: number): number;
  below(n: number): number;
  chance(p: number): boolean;
  pick<T>(items: readonly T[]): T;
  shuffle<T>(items: readonly T[]): T[];
}

/** One mulberry32 stream, kept in the state, so the same night can be played twice in a test. */
export function dice(of: { rng: number }): Dice {
  const next = () => {
    of.rng = (of.rng + 0x6d2b79f5) | 0;
    let t = of.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const below = (n: number) => Math.floor(next() * n);
  return {
    next,
    below,
    between: (a, b) => a + next() * (b - a),
    chance: (p) => next() < p,
    pick: (items) => items[below(items.length)]!,
    shuffle: (items) => {
      const out = [...items];
      for (let i = out.length - 1; i > 0; i--) {
        const j = below(i + 1);
        [out[i], out[j]] = [out[j]!, out[i]!];
      }
      return out;
    },
  };
}

/** Everybody else in the pub, who've all got something to say about it. */
export interface Pub {
  dice: Dice;
  /** One he's not said lately. */
  pick(bank: readonly Said[]): Said;
  /** Somebody shouts something, out loud, at `at`. Nobody talks over anybody unless it's `now`, and then he's cut off. */
  say(what: Cue | Said, at: number, how?: { now?: boolean; /** It's already up on the screen somewhere. */ shown?: boolean }): void;
  /** Whatever he was going to say after this, he doesn't. */
  hush(from: number): void;
}

export interface Start {
  seats: PlayerId[];
  /** When the count's finished and it's on. */
  at: number;
  /** The second time round, when everybody's had a few: it's the same, but there's more of it and it's faster. */
  drunk: boolean;
}

export interface Mini<S, V> {
  begin(start: Start, pub: Pub): S;
  /** He did something. It came off a phone, so it could be anything at all. `when` is never later than `now`. */
  act(s: S, who: PlayerId, action: Record<string, unknown>, when: number, now: number, pub: Pub): void;
  /** Whatever happens by itself. */
  tick(s: S, now: number, pub: Pub): void;
  /** When `tick` next has something to do, or null. */
  next(s: S): number | null;
  /** When it's over. It can get nearer. */
  ends(s: S): number;
  /** What one phone's allowed to know. */
  view(s: S, who: PlayerId, now: number): V;
  /** The more the better, always. */
  tally(s: S): Record<PlayerId, number>;
  notes(s: S): Note[];
}

export const each = <T>(seats: readonly PlayerId[], make: (id: PlayerId) => T): Record<PlayerId, T> => Object.fromEntries(seats.map((id) => [id, make(id)]));
export const isNumber = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
/** Every line of a table of counts that isn't nought. */
export const counted = (kind: string, table: Record<PlayerId, number>): Note[] => Object.entries(table).flatMap(([who, n]) => (n > 0 ? [{ kind, who, n }] : []));
