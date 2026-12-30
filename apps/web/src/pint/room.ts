import { createContext, useContext, useEffect, useReducer, useRef } from 'react';
import type { Action, MiniId, MiniViews, PlayerId, View } from '@orc/pint';

// What every bit of a round needs to get at: what the room says, what time it is there, and a way to answer.

export interface Room {
  view: View;
  /** The time in the room, near enough. */
  now(): number;
  act(action: Action): void;
  /** Something in the round that's on, with when he did it. */
  play(what: { t: string } & Record<string, unknown>): void;
  glance(at: [number, number]): void;
  /** What everybody else is in the middle of. It changes without telling anybody, because it changes all the time. */
  glances: Map<PlayerId, [number, number]>;
  /** Whether this phone does the voices. */
  aloud: boolean;
  nameOf(id: PlayerId | null): string;
}
export const RoomContext = createContext<Room | null>(null);
export const useRoom = (): Room => useContext(RoomContext)!;

/** Draws it again this often, for anything with a clock in it. */
export function useTicking(ms: number, on = true): void {
  const [, again] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!on) return;
    if (ms <= 17) {
      let frame = requestAnimationFrame(function draw() {
        again();
        frame = requestAnimationFrame(draw);
      });
      return () => cancelAnimationFrame(frame);
    }
    const t = setInterval(again, ms);
    return () => clearInterval(t);
  }, [ms, on]);
}

/** Every frame, without drawing anything again: `dt` is how long the last one took, in seconds. */
export function useFrame(frame: (dt: number) => void): void {
  const latest = useRef(frame);
  latest.current = frame;
  useEffect(() => {
    let was = performance.now();
    let id = requestAnimationFrame(function draw(at) {
      latest.current(Math.min(0.1, Math.max(0, at - was) / 1000));
      was = at;
      id = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(id);
  }, []);
}

/** Does something once for each new thing on a list, and never for what was there already. */
export function useEachNew<T>(items: readonly T[], id: (item: T) => string | number, then: (item: T) => void): void {
  const seen = useRef<Set<string | number> | null>(null);
  useEffect(() => {
    const first = seen.current === null;
    seen.current ??= new Set();
    for (const item of items) {
      const key = id(item);
      if (seen.current.has(key)) continue;
      seen.current.add(key);
      if (!first) then(item);
    }
  });
}

export type RoundOf<K extends MiniId> = { mini: K; seats: PlayerId[]; twist: string | null; startsAt: number; endsAt: number; play: MiniViews[K] };
export const rivals = (view: View): PlayerId[] => (view.round?.seats ?? []).filter((id) => id !== view.me);
/** Whether he's in this one, or he's only just walked in. */
export const isIn = (view: View): boolean => view.round?.seats.includes(view.me) ?? false;
/** The last one that will do. `findLast` is too new for the phone at the bottom of somebody's drawer. */
export function lastOf<T>(items: readonly T[], will: (item: T) => boolean): T | undefined {
  for (let i = items.length - 1; i >= 0; i--) if (will(items[i]!)) return items[i];
  return undefined;
}
