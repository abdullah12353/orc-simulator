// Plays the fortress (./score.ts) on whichever phone is the speaker (#83).
import { useEffect, useRef } from 'react';
import type { View } from '@orc/party';
import { bed, cues, EFFECTS, ORC_LINES, restless, RUDE } from './score.ts';
import { hush, loadClip, playClip, setBed, wakeSound } from './sound.ts';

export function useScore(view: View | null): void {
  const on = view !== null && view.speaker === view.me;
  const was = useRef<View | null>(null);
  const now = useRef(view);
  now.current = view;
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const before = was.current;
    was.current = view;
    if (!view || !on) return;
    if (before && (before.phase !== view.phase || before.game !== view.game)) {
      // They've moved on: whatever was still to come has missed its moment.
      for (const t of timers.current) clearTimeout(t);
      timers.current.clear();
      hush();
    }
    setBed(bed(view));
    for (const c of cues(before, view)) {
      const due = Date.now() + c.at;
      const t = setTimeout(() => {
        timers.current.delete(t);
        // A clip that took an age to arrive is worse than none.
        void playClip(c.clip, { ...(c.or ? { or: c.or } : {}), still: () => Date.now() - due < 2_500 });
      }, c.at);
      timers.current.add(t);
    }
  }, [view, on]);

  useEffect(() => {
    if (!on) return;
    const pending = timers.current;
    // The first tap is what lets a phone make a noise, and it may come long after the view did.
    const start = () => {
      wakeSound();
      setTimeout(() => {
        if (now.current) setBed(bed(now.current));
        for (const clip of EFFECTS) void loadClip(clip);
      }, 150);
    };
    start();
    addEventListener('click', start);
    let rude: ReturnType<typeof setTimeout>;
    const grumble = () => {
      rude = setTimeout(() => {
        if (now.current && restless(now.current)) void playClip(RUDE[Math.floor(Math.random() * RUDE.length)]!, { loud: 0.5 });
        grumble();
      }, 18_000 + Math.random() * 25_000);
    };
    grumble();
    return () => {
      removeEventListener('click', start);
      clearTimeout(rude);
      for (const t of pending) clearTimeout(t);
      pending.clear();
      setBed(null);
      hush();
    };
  }, [on]);

  // The orcs at this table, before they're needed.
  const table = on ? view.players.map((p) => p.orc).filter(Boolean).join() : '';
  useEffect(() => {
    for (const orc of table.split(',').filter(Boolean)) for (const line of ORC_LINES) void loadClip(`${orc}-${line}`);
  }, [table]);
}
