import { useEffect, useRef, type ComponentType, type CSSProperties } from 'react';
import { COUNT_MS, drink, words, type MiniId, type PlayerId, type View } from '@orc/pint';
import { Face } from '../party/pieces.tsx';
import { buzz } from '../party/sound.ts';
import { Barry } from './art.tsx';
import { Happenings, isOn, whatsOn } from './happenings.tsx';
import { fetchVoices, noise } from './noises.ts';
import { isIn, useRoom, useTicking } from './room.ts';
import { Drink } from './games/Drink.tsx';
import { Find } from './games/Find.tsx';
import { Milk } from './games/Milk.tsx';
import { Order } from './games/Order.tsx';

// A round. The strip along the top's who's winning and how long's left, the rest of the phone's the game, and whatever's
// gone wrong with the pub goes over the top of that.

const GAMES: Record<MiniId, ComponentType> = { milk: Milk, drink: Drink, find: Find, order: Order };

const scoreOf = (view: View, id: PlayerId, now: number): number => {
  const r = view.round;
  if (!r?.play) return 0;
  switch (r.mini) {
    case 'drink':
      return Math.floor(drink.drunk(r.play, id, now) * 100);
    case 'order':
      return r.play.shouts[id] ?? 0;
    default:
      return r.play.score[id] ?? 0;
  }
};

export function Play() {
  const room = useRoom();
  const { view, now } = room;
  useTicking(100);
  const r = view.round!;
  const t = now();
  const on = whatsOn(view, t);
  const started = t >= r.startsAt;
  const Game = GAMES[r.mini];
  useEffect(() => {
    if (room.aloud) fetchVoices(view.talk.map((x) => x.said));
  }, [room.aloud, view.talk]);
  const mad = [isOn(on, 'wall') && 'upended', isOn(on, 'door') && 'spinning'].filter(Boolean).join(' ');
  return (
    <div className={`stage for-${r.mini}${r.drunk ? ' drunk' : ''}`}>
      <Strip eaten={isOn(on, 'clock')} />
      <div className="arena-box">
        <div className={`arena ${mad}`} data-flip={isOn(on, 'wall') || undefined}>
          {r.play && isIn(view) ? <Game /> : <Watching />}
        </div>
        {started && r.play && isIn(view) && <Happenings />}
        {!started && <CountIn at={r.startsAt} />}
      </div>
    </div>
  );
}

const Watching = () => (
  <div className="watching">
    <Barry mood="smug" />
    <p>They’ve started without you. You’re in the next one. Heckle.</p>
  </div>
);

function Strip({ eaten }: { eaten: boolean }) {
  const { view, now, nameOf } = useRoom();
  const r = view.round!;
  const t = now();
  const left = Math.max(0, r.endsAt - Math.max(t, r.startsAt));
  const all = Math.max(1, r.endsAt - r.startsAt);
  const s = Math.ceil(left / 1000);
  const scores = r.seats.map((id) => scoreOf(view, id, t));
  const best = Math.max(...scores);
  return (
    <header className="strip-top">
      <ul>
        {r.seats.map((id, i) => (
          <li key={id} className={`${id === view.me ? 'me' : ''}${scores[i] === best && best > 0 ? ' best' : ''}`}>
            <Face orc={view.players.find((p) => p.id === id)?.orc ?? ''} />
            <span>
              <b>{nameOf(id)}</b>
              <strong key={r.mini === 'drink' ? id : scores[i]}>{r.mini === 'drink' ? `${scores[i]}%` : scores[i]}</strong>
            </span>
          </li>
        ))}
      </ul>
      {r.mini !== 'find' && (
        <div className={`ticker${s <= 5 && !eaten ? ' last' : ''}`} role="timer" aria-label={eaten ? 'Krúg’s eaten the clock' : `${s} seconds`}>
          {eaten ? <em>Krúg’s eaten the clock</em> : <i style={{ '--left': Math.min(1, left / all) } as CSSProperties} />}
          {!eaten && <b>{s}</b>}
        </div>
      )}
    </header>
  );
}

/** Three, two, one. */
function CountIn({ at }: { at: number }) {
  const { view, now } = useRoom();
  const n = Math.min(3, Math.ceil((at - now()) / (COUNT_MS / 3)));
  const was = useRef(0);
  useEffect(() => {
    if (n < 1 || n === was.current) return;
    was.current = n;
    noise('click', 1, 0.8 + (3 - n) * 0.15);
    buzz(20);
  }, [n]);
  useEffect(() => () => noise('ding'), []);
  const r = view.round!;
  return (
    <div className="count-in" role="status">
      <p>{words.GAMES[r.mini].does}</p>
      <strong key={n}>{Math.max(1, n)}</strong>
      <p className="but">{words.GAMES[r.mini].but}</p>
    </div>
  );
}
