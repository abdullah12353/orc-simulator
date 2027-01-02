import { useEffect, useState, type ReactNode } from 'react';
import { HEAR_MS, LASTS, type View, type ViewMove } from '@orc/goose';
import { buzz, dip, honk, loadClip, playClip } from '../party/sound.ts';
import { clipFor, pipeUp } from './noises.ts';
import { Barges, Cloud } from './antics.tsx';
import { TableTop, type Doing } from './TableTop.tsx';
import { both, nameOf, said } from './words.ts';

// What's just happened, over the top of every phone at once (#95). This is the whole answer to "hang on, what's going
// on?": nothing in the game changes without one of these showing it, one at a time, on the table, and in the same words
// for everybody. It's also the only place a clue comes from, and only when there's one to hear.

type Beat = { t: 'deal'; round: number } | { t: 'move'; move: ViewMove } | { t: 'bell' };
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

/** Everybody in this round, in the order they're sat. */
export const satOf = (view: View) =>
  view.seats.flatMap((id) => {
    const p = view.players.find((x) => x.id === id);
    return p ? [{ id, name: p.name, orc: p.orc, away: p.away, you: id === view.me }] : [];
  });

export function Beats({ view }: { view: View }) {
  const [queue, setQueue] = useState<Beat[]>([]);
  const speaking = view.speaker === view.me;

  // While it's rendering, not after: the screen underneath mustn't show first.
  const [shown, setShown] = useState(view);
  if (shown !== view) {
    setShown(view);
    const more = since(shown, view);
    const all = [...queue, ...more];
    // A phone that's been in a pocket gets the last thing that happened, not half a minute of catching up while the table
    // waits. The rest is on its list.
    if (more.length > 0) setQueue(all.length > 3 ? all.slice(-1) : all);
  }
  const orcs = view.players.map((p) => p.orc).join();
  useEffect(() => {
    if (!speaking) return;
    for (const clip of ['goose', 'burp', 'bell', 'drumroll', 'splash', 'cheer', 'groan', 'say-goose', 'say-goose-2', 'say-moat']) void loadClip(clip);
    for (const orc of orcs.split(',')) if (orc) void loadClip(clipFor(orc, 'name', 0));
  }, [speaking, orcs]);

  const beat = queue[0];
  const next = () => setQueue((q) => q.slice(1));
  useEffect(() => {
    if (!beat) return;
    const t = setTimeout(next, lasts(beat));
    return () => clearTimeout(t);
  }, [beat]);
  useEffect(() => {
    if (!beat) return;
    if (beat.t === 'bell') buzz([120, 60, 120]);
    if (!speaking) return;
    if (beat.t === 'bell') void playClip('bell');
    // "Look at their little faces" is only funny while they're all looking at their cards for the first time.
    else if (beat.t === 'deal') void playClip(beat.round === 1 ? 'say-goose-2' : 'say-goose');
    else if (beat.move.card === 'listen') {
      dip(LASTS.listen / 1000);
      const t = setTimeout(() => (beat.move.honk ? honk() : void playClip('burp')), HEAR_MS);
      return () => clearTimeout(t);
    } else {
      // An orc's got nobody in the room to say what he's up to.
      const by = view.players.find((p) => p.id === beat.move.by);
      if (by?.standIn) pipeUp(by.orc, 'noise', beat.move.no);
    }
    return;
    // The noise goes with the beat, not with whoever's speaker by the end of it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat]);

  // It's your go: a nudge, once everyone's seen what the last one did.
  const mine = view.turn === view.me && !beat;
  useEffect(() => {
    if (mine) buzz(180);
  }, [mine]);

  if (!beat) return null;
  if (beat.t === 'move') return <Played key={beat.move.no} view={view} move={beat.move} done={next} />;
  return (
    <Over tone={beat.t === 'bell' ? 'red' : ''} title={beat.t === 'bell' ? 'Bell!' : `Round ${beat.round}`} under={beat.t === 'bell' ? 'No more cards. Who’s got the goose?' : 'One of you’s got the goose. Have a look at your card.'} done={next}>
      <TableTop sat={satOf(view)} className={beat.t === 'deal' ? 'dealing' : ''} />
    </Over>
  );
}

function Over({ tone, title, under, done, children }: { tone: string; title: string; under: string; done: () => void; children: ReactNode }) {
  return (
    <div className={`goose-beat ${tone}`} role="status" onClick={done}>
      <strong key={title}>{title}</strong>
      {children}
      <span>{under}</span>
    </div>
  );
}

function Played({ view, move, done }: { view: View; move: ViewMove; done: () => void }) {
  // Listen's got two halves: who's being listened to, a wait, and then what everybody heard.
  const [heard, setHeard] = useState(false);
  useEffect(() => {
    if (move.card !== 'listen') return;
    const t = setTimeout(() => setHeard(true), HEAR_MS);
    return () => clearTimeout(t);
  }, [move]);
  const by = move.by === view.me ? 'You' : nameOf(view, move.by);
  const sat = satOf(view);
  // It was played for him, and everybody's told, or they'd think he meant it.
  const late = move.late ? 'Too slow! ' : '';
  const show = (doing: Doing, title: string, under: string, tone = '', antics: ReactNode = null) => (
    <Over tone={tone} title={title} under={under} done={() => (move.card !== 'listen' || heard) && done()}>
      <TableTop sat={sat} going={move.by} doing={doing} />
      {antics}
    </Over>
  );
  switch (move.card) {
    case 'listen': {
      const doing: Doing = { t: 'listen', on: move.on, honk: heard ? move.honk : null };
      if (!heard) return show(doing, 'Shh…', `${late}${said(view, move)}.`);
      return move.honk ? show(doing, 'Honk!', `It’s ${both(view, move.on, 'or')}.`, 'red honks', <Barges />) : show(doing, 'Burp', `It isn’t ${both(view, move.on, 'or')}.`, 'burps', <Cloud />);
    }
    case 'peek':
      return show({ t: 'peek', by: move.by, on: move.on[0]! }, 'Peek', `${late}${said(view, move)}.`);
    case 'swap':
      return show({ t: 'swap', by: move.by }, 'Swap', `${late}${by} swapped with somebody. Check your card.`);
    case 'pass':
      return show({ t: 'pass' }, 'Pass', `${late}${by} made everyone pass their card on. Check what you’ve got.`);
  }
}
