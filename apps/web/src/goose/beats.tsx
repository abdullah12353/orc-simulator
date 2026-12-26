import { useEffect, useState } from 'react';
import type { View, ViewMove } from '@orc/goose';
import { buzz, honk, loadClip, playClip } from '../party/sound.ts';
import { both, nameOf, said } from './words.ts';

// What's just happened, over the top of every phone at once (#95). This is the whole answer to "hang on, what's going
// on?": nothing in the game changes without one of these saying so, one at a time and in the same words for everybody.
// It's also the only place a noise comes from, and only when there's something to hear.

type Beat = { t: 'deal'; round: number } | { t: 'move'; move: ViewMove } | { t: 'bell' };

/** How long after "Baz listens to Tom and Gaz…" the honk or the burp comes. */
export const HEAR_MS = 1_500;
const LASTS = { deal: 3_200, listen: HEAR_MS + 2_800, peek: 2_600, swap: 3_000, pass: 3_000, bell: 2_800 } as const;
const lasts = (b: Beat) => (b.t === 'move' ? LASTS[b.move.card] : LASTS[b.t]);

/** What's new since the last thing this phone was told. */
function since(was: View, now: View): Beat[] {
  if (now.phase !== 'turn' && now.phase !== 'bell') return [];
  const fresh = now.round !== was.round;
  const seen = fresh ? 0 : was.moves.length;
  return [
    ...(fresh ? [{ t: 'deal', round: now.round } as const] : []),
    ...now.moves.slice(seen).map((move) => ({ t: 'move', move }) as const),
    ...(now.phase === 'bell' && (fresh || was.phase !== 'bell') ? [{ t: 'bell' } as const] : []),
  ];
}

export function Beats({ view }: { view: View }) {
  const [queue, setQueue] = useState<Beat[]>([]);
  const speaking = view.speaker === view.me;

  // While it's rendering, not after: the screen underneath mustn't show first.
  const [shown, setShown] = useState(view);
  if (shown !== view) {
    setShown(view);
    const more = since(shown, view);
    if (more.length > 0) setQueue([...queue, ...more]);
  }
  useEffect(() => {
    if (speaking) for (const clip of ['goose', 'burp', 'bell', 'drumroll', 'splash']) void loadClip(clip);
  }, [speaking]);

  const beat = queue[0];
  useEffect(() => {
    if (!beat) return;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), lasts(beat));
    return () => clearTimeout(t);
  }, [beat]);
  useEffect(() => {
    if (!beat) return;
    if (beat.t === 'bell') {
      buzz([120, 60, 120]);
      if (speaking) void playClip('bell');
    }
    if (beat.t !== 'move' || beat.move.card !== 'listen' || !speaking) return;
    const { honk: goose } = beat.move;
    const t = setTimeout(() => (goose ? honk() : void playClip('burp')), HEAR_MS);
    return () => clearTimeout(t);
    // The noise goes with the beat, not with whoever's speaker by the end of it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat]);

  // It's your go: a nudge, once everyone's seen what the last one did.
  const mine = view.turn === view.me && !beat;
  useEffect(() => {
    if (mine) buzz(180);
  }, [mine]);

  if (!beat) return null;
  if (beat.t === 'move' && beat.move.card === 'listen') return <Heard key={beat.move.no} view={view} move={beat.move} done={() => setQueue((q) => q.slice(1))} />;
  const [title, under] = words(view, beat);
  return (
    <div className={`goose-beat${beat.t === 'bell' ? ' red' : ''}`} role="status" onClick={() => setQueue((q) => q.slice(1))}>
      <strong>{title}</strong>
      <span>{under}</span>
    </div>
  );
}

function words(view: View, beat: Exclude<Beat, { t: 'move'; move: { card: 'listen' } }>): [string, string] {
  if (beat.t === 'deal') return [`Round ${beat.round}`, 'One of you’s got the goose. Have a look at your card.'];
  if (beat.t === 'bell') return ['Bell!', 'No more cards. Who’s got the goose?'];
  const { move } = beat;
  switch (move.card) {
    case 'peek':
      return ['Peek', `${said(view, move)}.`];
    case 'swap':
      return ['Swap', `${move.by === view.me ? 'You' : nameOf(view, move.by)} swapped with somebody. Check your card.`];
    default:
      return ['Pass', 'Everyone’s passed their card on. Check what you’ve got.'];
  }
}

/** The one with a noise in it: who's being listened to, a pause, and then what everybody heard. */
function Heard({ view, move, done }: { view: View; move: ViewMove; done: () => void }) {
  const [now, setNow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setNow(true), HEAR_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className={`goose-beat${now && move.honk ? ' red' : ''}`} role="status" onClick={() => now && done()}>
      <strong>{now ? (move.honk ? 'Honk!' : 'Burp') : 'Shh…'}</strong>
      <span>{now ? (move.honk ? `It’s ${both(view, move.on, 'or')}.` : `It isn’t ${both(view, move.on, 'or')}.`) : `${said(view, move)}.`}</span>
    </div>
  );
}
