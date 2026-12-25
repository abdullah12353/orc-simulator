// Plays this phone's part of the score (./score.ts, #89), and nobody else's. The phones never talk to each other about
// it: they've all got the room's clock.
import { useEffect, useRef } from 'react';
import type { View } from '@orc/barry';
import { hush, loadClip, playClip, setBed, wakeSound } from '../party/sound.ts';
import { accused, ANYONES, bed, cues, fileOf, phoneFor, SPEAKERS, type Cue } from './score.ts';

type Timers = Set<ReturnType<typeof setTimeout>>;

/** A clip that's this late has missed its moment, so it's not played at all. */
const LATE_MS = 700;

/** `skew` turns the room's clock into this phone's. */
export function useScore(view: View | null, skew: number): void {
  const on = view !== null && view.speaker !== null;
  const speaking = on && view.speaker === view.me;
  const now = useRef(view);
  now.current = view;
  const clock = useRef(skew);
  clock.current = skew;

  /** Puts these on the clock, if they're this phone's to play. */
  const play = (score: Cue[]): (() => void) => {
    const timers: Timers = new Set();
    for (const c of score) {
      const due = c.at + clock.current;
      if (phoneFor(now.current!, c.who) !== now.current!.me || due < Date.now() - LATE_MS) continue;
      const t = setTimeout(() => {
        timers.delete(t);
        void playClip(fileOf(c.clip), { still: () => Date.now() - due < LATE_MS });
      }, Math.max(0, due - Date.now()));
      timers.add(t);
    }
    return () => timers.forEach(clearTimeout);
  };

  // Something's happened: whatever was still going, or still to come, has missed its moment.
  const place = view ? `${view.game}.${view.at}` : '';
  useEffect(() => {
    if (!on) return;
    hush();
    return play(cues(now.current!));
    // Only when the game moves, not for every new view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, on]);

  const claim = view?.claim ? `${view.claim.time}.${view.claim.backed}` : '';
  useEffect(() => {
    if (on && claim) return play(accused(now.current!));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claim, on]);

  // The pub, underneath it all.
  const under = speaking && view ? bed(view) : null;
  const quiet = under === null;
  useEffect(() => {
    if (speaking) setBed(quiet ? null : bed(now.current!));
  }, [speaking, quiet]);
  useEffect(() => {
    if (!speaking) return;
    return () => setBed(null);
  }, [speaking]);

  useEffect(() => {
    if (!on) return;
    return () => hush();
  }, [on]);

  // What this phone will need, before it needs it.
  useEffect(() => {
    if (!on) return;
    // The first tap is what lets a phone make a noise, and it may come long after the view did.
    const start = () => {
      wakeSound();
      setTimeout(() => {
        if (speaking && now.current) setBed(bed(now.current));
        for (const clip of [...ANYONES, ...(speaking ? SPEAKERS : [])]) void loadClip(fileOf(clip));
      }, 150);
    };
    start();
    addEventListener('click', start);
    return () => removeEventListener('click', start);
  }, [on, speaking]);
}
