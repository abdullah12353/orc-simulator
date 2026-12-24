// Plays this phone's part of the score (./score.ts, #83): its own orc, and the announcer and the rest if it's the
// Speaker. The phones never talk to each other about it. They've all got the room's clock.
import { useEffect, useRef } from 'react';
import type { View } from '@orc/party';
import { bed, CHATTER_LINES, chatter, cues, EFFECTS, hushedUntil, ORC_LINES, phoneFor } from './score.ts';
import { hush, loadClip, playClip, setBed, shutUp, wakeSound } from './sound.ts';

type Timers = Set<ReturnType<typeof setTimeout>>;
function later(timers: Timers, ms: number, run: () => void): void {
  const t = setTimeout(() => {
    timers.delete(t);
    run();
  }, ms);
  timers.add(t);
}
function drop(timers: Timers): void {
  for (const t of timers) clearTimeout(t);
  timers.clear();
}

/** `skew` turns the room's clock into this phone's. */
export function useScore(view: View | null, skew: number): void {
  const on = view !== null && view.speaker !== null;
  const speaking = on && view.speaker === view.me;
  const was = useRef<View | null>(null);
  const now = useRef(view);
  now.current = view;
  /** What the game set off, and what the orcs come out with by themselves. */
  const opening = useRef<Timers>(new Set());
  const talk = useRef<Timers>(new Set());
  /** When the last thing this phone said by itself was due, so a new view can't start it twice. */
  const said = useRef(0);

  useEffect(() => {
    const before = was.current;
    was.current = view;
    if (!view || !on) return;
    const mine = (who?: string) => phoneFor(view, who) === view.me;
    if (before && before.movedAt !== view.movedAt) {
      // They've moved on: whatever was still to come has missed its moment.
      drop(opening.current);
      hush();
    }
    const grassed = before !== null && (view.snitch?.no ?? 0) > (before.snitch?.no ?? 0);
    if (grassed) shutUp();
    if (speaking) setBed(bed(view));
    for (const c of cues(before, view)) {
      if (!mine(c.who)) continue;
      const due = Date.now() + c.at;
      const no = view.snitch?.no;
      later(opening.current, c.at, () => {
        // Somebody else has been caught since: it's his turn to shout.
        const stale = grassed && now.current?.snitch?.no !== no;
        // A clip that took an age to arrive is worse than none.
        if (!stale) void playClip(c.clip, { ...(c.or ? { or: c.or } : {}), chat: grassed, still: () => Date.now() - due < 2_500 });
      });
    }

    drop(talk.current);
    const quiet = hushedUntil(view);
    for (const slot of chatter(view)) {
      const due = slot.from + skew;
      if (slot.from < quiet || slot.from <= said.current || due < Date.now() - 200 || !mine(slot.who)) continue;
      void loadClip(slot.clip);
      later(talk.current, Math.max(0, due - Date.now()), () => {
        said.current = slot.from;
        // Late is over the top of the next one, so then not at all.
        const still = () => Date.now() - due < 500 && now.current?.movedAt === view.movedAt && now.current.snitch?.no === view.snitch?.no;
        void playClip(slot.clip, { loud: slot.loud, rate: slot.rate, chat: true, still });
      });
    }
  }, [view, skew, on, speaking]);

  // Switched off, or gone.
  useEffect(() => {
    if (!on) return;
    const [a, b] = [opening.current, talk.current];
    return () => {
      drop(a);
      drop(b);
      hush();
    };
  }, [on]);

  useEffect(() => {
    if (!speaking) return;
    return () => setBed(null);
  }, [speaking]);

  // What this phone will need, before it needs it: its own orc, and on the Speaker the rest, in case a phone drops out.
  const orc = (id: string | undefined) => view?.players.find((p) => p.id === id)?.orc ?? '';
  const me = orc(view?.me);
  const table = speaking ? view.players.map((p) => p.orc).filter(Boolean).join() : '';
  useEffect(() => {
    if (!on) return;
    const warm = () => {
      if (speaking) for (const clip of EFFECTS) void loadClip(clip);
      for (const o of new Set([me, ...table.split(',')].filter(Boolean))) for (const line of ORC_LINES) void loadClip(`${o}-${line}`);
      if (me) for (const line of CHATTER_LINES) void loadClip(`${me}-${line}`);
    };
    // The first tap is what lets a phone make a noise, and it may come long after the view did.
    const start = () => {
      wakeSound();
      setTimeout(() => {
        if (speaking && now.current) setBed(bed(now.current));
        warm();
      }, 150);
    };
    start();
    addEventListener('click', start);
    return () => removeEventListener('click', start);
  }, [on, speaking, me, table]);
}
