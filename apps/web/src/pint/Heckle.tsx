import { useEffect, useState } from 'react';
import { HECKLE_GAP_MS, words } from '@orc/pint';
import { Face } from '../party/pieces.tsx';
import { fetchVoices, speak } from './noises.ts';
import { lastOf, useEachNew, useRoom, useTicking } from './room.ts';

// Your orc, in his own voice, on everybody's phone. One button, between rounds: it's what you'd have said to his face if
// he wasn't in Hull.

const UP_MS = 3_600;
/** How long after somebody else's you're still answering him. */
const ANSWER_MS = 8_000;
/** So it isn't the same one twice, and nobody's ever opens with the same one. */
let nth = Math.floor(Math.random() * 90);

/** It works out what he'd want to say, so there's nothing to choose. `winning` is null before anybody's won anything. */
export function HeckleButton({ winning }: { winning: boolean | null }) {
  const { view, heard, heckle } = useRoom();
  const [wait, setWait] = useState(false);
  useTicking(1_000);
  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(false), HECKLE_GAP_MS + 100);
    return () => clearTimeout(t);
  }, [wait]);
  const orc = view.players.find((p) => p.id === view.me)?.orc ?? '';
  const last = heard.at(-1);
  const mood: words.Mood = last && last.who !== view.me && Date.now() - last.at < ANSWER_MS ? 'back' : winning === false ? 'excuse' : 'gloat';
  return (
    <button
      type="button"
      className="heckle"
      disabled={wait}
      onClick={() => {
        setWait(true);
        nth = (nth + 1) % 90;
        heckle({ mood, n: nth });
      }}
    >
      <Face orc={orc} />
      <span>{winning === null && mood === 'gloat' ? 'Heckle' : words.HECKLE[mood]}</span>
    </button>
  );
}

/** Whoever's just said something, over the top of whatever's on. */
export function Heckles() {
  const { view, heard, aloud } = useRoom();
  useTicking(300, heard.length > 0);
  const orcOf = (id: string) => view.players.find((p) => p.id === id)?.orc ?? '';
  useEachNew(
    heard,
    (h) => h.id,
    (h) => {
      const said = words.heckleOf(orcOf(h.who), h.mood, h.n);
      // In the same room it comes out of his own phone, wherever Barry's coming from. Never over a round.
      if (said && view.phase !== 'play') speak(said, view.where === 'here' ? h.who === view.me : aloud);
    },
  );
  // They're on their way down before anybody's said them.
  const cast = view.players.map((p) => p.orc).join();
  useEffect(() => {
    if (view.phase === 'play') return;
    for (const orc of cast.split(',')) fetchVoices(Object.values(words.HECKLES[orc] ?? {}).flat());
  }, [cast, view.phase]);
  const h = lastOf(heard, (x) => Date.now() - x.at < UP_MS);
  const said = h && view.phase !== 'play' ? words.heckleOf(orcOf(h.who), h.mood, h.n) : null;
  if (!h || !said) return null;
  return (
    <div className="heckled" role="status" key={h.id}>
      <Face orc={said.who} />
      <p>
        <b>{h.who === view.me ? 'You' : (view.players.find((p) => p.id === h.who)?.name ?? '?')}</b>
        {said.line}
      </p>
    </div>
  );
}
