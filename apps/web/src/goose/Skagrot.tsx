import { useEffect, useRef, useState } from 'react';
import type { View } from '@orc/goose';
import { Face } from '../party/pieces.tsx';
import { loadClip, playClip, shutUp } from '../party/sound.ts';
import { lasts } from './noises.ts';
import { bits, skagrotSays, type Line } from './skagrot-lines.ts';

/**
 * Skagrot, whenever it's gone quiet (#95). He's on every phone and he comes out of the speaker's. He never talks over
 * anything: he waits till nothing's happened for a while, and he's cut off the moment something does.
 */
export function Skagrot({ view }: { view: View }) {
  const [line, setLine] = useState<Line | null>(null);
  const [words, setWords] = useState('');
  // Off this phone, though he's still talking: he mustn't sit on somebody's cards when they're picking one.
  const [away, setAway] = useState(false);
  const talking = useRef(false);
  const speaking = useRef(false);
  speaking.current = view.speaker === view.me;
  const { code, phase, round } = view;
  // A lobby only moves on when somebody turns up, and then it starts every phone's wait again together.
  const at = phase === 'lobby' ? view.players.length : view.at;
  // Somebody turning up doesn't cut him off, or a room that's filling up would never hear the end of a sentence.
  const now = phase === 'lobby' ? 'lobby' : `${phase}.${at}`;

  useEffect(
    () => () => {
      if (talking.current) shutUp();
      talking.current = false;
      setLine(null);
    },
    [now],
  );
  useEffect(() => {
    const next = skagrotSays(code, at, phase, round);
    if (!next) return;
    const t = setTimeout(() => {
      if (talking.current || document.hidden || document.querySelector('.goose-beat, .go-clock.last, dialog[open]')) return;
      talking.current = true;
      setAway(document.querySelector('.two-cards') !== null);
      setLine(next);
      setWords(bits(next.words)[0]!.text);
      if (speaking.current) void playClip(next.clip, { chat: true, still: () => talking.current });
    }, next.after);
    if (speaking.current) void loadClip(next.clip);
    return () => clearTimeout(t);
  }, [code, at, phase, round]);
  useEffect(() => {
    if (!line) return;
    const long = lasts(line.clip);
    const timers = bits(line.words).map(({ text, from }) => setTimeout(() => setWords(text), from * long));
    const done = setTimeout(() => {
      talking.current = false;
      setLine(null);
    }, long + 700);
    const tapped = () => setAway(true);
    addEventListener('pointerdown', tapped);
    return () => {
      [...timers, done].forEach(clearTimeout);
      removeEventListener('pointerdown', tapped);
    };
  }, [line]);

  if (!line || away) return null;
  return (
    <aside className="skagrot" aria-label="Skagrot">
      <Face orc="skagrot" />
      <p>{words}</p>
    </aside>
  );
}
