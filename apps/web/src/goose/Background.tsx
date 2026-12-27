import { useEffect, useRef } from 'react';
import type { View } from '@orc/goose';
import { loadClip, playClip, quieten, setBed, wakeSound } from '../party/sound.ts';
import { gap, ODDS_AND_ENDS, placeFor, shuffled } from './background.ts';

/** The noises behind it all (./background.ts), on the speaker's phone and nobody else's. There's nothing to see. */
export function Background({ view }: { view: View }) {
  const speaking = view.speaker === view.me;
  const { at, phase } = view;
  const { clip, loud } = placeFor(view);
  const bag = useRef<string[]>([]);
  const last = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!speaking) return;
    // Not from a phone that's gone back in a pocket.
    const start = () => setBed(document.hidden ? null : { clip, loud });
    // The first tap is what lets a phone make a noise, and it may come long after the view did.
    let soon: ReturnType<typeof setTimeout> | undefined;
    const tapped = () => {
      wakeSound();
      clearTimeout(soon);
      soon = setTimeout(() => {
        start();
        for (const odd of ODDS_AND_ENDS) void loadClip(odd);
      }, 150);
    };
    start();
    addEventListener('click', tapped);
    document.addEventListener('visibilitychange', start);
    return () => {
      clearTimeout(soon);
      removeEventListener('click', tapped);
      document.removeEventListener('visibilitychange', start);
    };
    // Every move's another chance for a loop that didn't arrive.
  }, [speaking, clip, loud, at]);
  useEffect(() => {
    if (!speaking) return;
    return () => setBed(null);
  }, [speaking]);

  // Now and then, while nothing's happening. The bell's for thinking, and the end's got plenty going on.
  const odd = speaking && (phase === 'lobby' || phase === 'turn' || phase === 'told');
  useEffect(() => {
    if (!odd) return;
    let t: ReturnType<typeof setTimeout>;
    const wait = (first: boolean) => {
      t = setTimeout(() => {
        // Never over what's just happened, or Skagrot, or somebody running out of time.
        if (!document.hidden && !document.querySelector('.goose-beat, .skagrot, .go-clock.last')) {
          if (bag.current.length === 0) bag.current = shuffled(Math.random, last.current);
          last.current = bag.current.shift()!;
          void playClip(last.current, { afar: true, loud: 0.5 });
        }
        wait(false);
      }, gap(Math.random(), first));
    };
    wait(true);
    return () => {
      clearTimeout(t);
      // Something's happened, and it might be a clue.
      quieten();
    };
  }, [odd, at]);
  return null;
}
