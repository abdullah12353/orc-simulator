import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { drink, type PlayerId } from '@orc/pint';
import { Face } from '../../party/pieces.tsx';
import { buzz } from '../../party/sound.ts';
import { Boris, Goose, SusansShadow } from '../art.tsx';
import { everybody, noise } from '../noises.ts';
import { useEachNew, useRoom, useTicking, type RoundOf } from '../room.ts';

// Down in One. Hold anywhere and it goes down. What it does is worked out here the moment it happens, by the same rules as
// the room's, and then the room's told, so nobody's pint waits for a signal.

const GLUG_MS = 430;

export function Drink() {
  const room = useRoom();
  const { view, now, play, aloud } = room;
  const { play: v, drunk } = view.round as RoundOf<'drink'>;
  useTicking(33);
  const t = now();
  const me = view.me;
  const mine = useRef({ had: v.had[me] ?? 0, since: null as number | null, out: 0, touched: 0, done: v.doneAt[me] != null });
  const [spat, setSpat] = useState(0);
  const own = mine.current;
  /** This pint, as far as this phone knows. */
  const his = (): Parameters<typeof drink.drunk>[0] => ({ looks: v.looks, grace: v.grace, rate: v.rate, had: { [me]: own.had }, since: { [me]: own.since } });

  // The room's right about it, once it's heard everything.
  if (own.since === null && v.since[me] === null && t - own.touched > 700) own.had = v.had[me] ?? own.had;

  const down = () => {
    const at = now();
    if (own.done || own.since !== null || at < v.from || at < own.out || at > v.ends) return;
    [own.since, own.touched] = [at, at];
    noise('glug', 0.7);
    play({ t: 'down' });
  };
  const up = () => {
    if (own.since === null) return;
    const at = now();
    own.had = drink.drunk(his(), me, at);
    [own.since, own.touched] = [null, at];
    play({ t: 'up' });
  };
  useEffect(() => {
    if (own.since === null) return;
    const seen = drink.seenAt(his(), me);
    if (drink.drunk(his(), me, t) >= 1) {
      [own.had, own.since, own.done, own.touched] = [1, null, true, t];
      play({ t: 'up' });
      buzz([40, 30, 40, 30, 200]);
      noise('ding');
    } else if (seen !== null && t >= seen) {
      own.had = Math.max(0, drink.drunk(his(), me, seen) - drink.SPAT);
      [own.since, own.out, own.touched] = [null, seen + drink.OUT_MS, t];
      play({ t: 'up' });
      buzz([200, 80, 200]);
      noise('splat');
      setSpat((n) => n + 1);
    }
  });
  // It's gone in his pocket, or somebody's rung him.
  const letGo = useRef(up);
  letGo.current = up;
  useEffect(() => {
    const stop = () => letGo.current();
    addEventListener('blur', stop);
    addEventListener('pointerup', stop);
    addEventListener('pointercancel', stop);
    document.addEventListener('visibilitychange', stop);
    const glug = setInterval(() => own.since !== null && noise('glug', 0.6, 0.9 + Math.random() * 0.25), GLUG_MS);
    return () => {
      removeEventListener('blur', stop);
      removeEventListener('pointerup', stop);
      removeEventListener('pointercancel', stop);
      document.removeEventListener('visibilitychange', stop);
      clearInterval(glug);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const look = v.looks.find((l) => l.from <= t && t < l.to);
  useEachNew(
    v.looks.filter((l) => l.from <= t),
    (l) => l.id,
    () => everybody('barry/knock', aloud, 0.8),
  );
  const finished = view.round!.seats.find((id) => v.doneAt[id] != null);
  useEachNew(
    view.round!.seats.filter((id) => v.doneAt[id] != null),
    (id) => id,
    () => everybody('party/burp', aloud),
  );

  const holding = own.since !== null;
  const level = own.done ? 1 : drink.drunk(his(), me, t);
  const choking = t < own.out;
  const her = look?.who === 'susan';
  const cue = own.done ? 'DOWN IN ONE!' : finished ? `${room.nameOf(finished)}’s finished!` : choking ? 'She saw you!' : her && !holding ? 'Act natural…' : her && !drunk ? 'LET GO!' : holding ? 'Glug glug glug' : 'HOLD TO DRINK';
  return (
    <button
      type="button"
      className={`drinking${holding ? ' holding' : ''}${her ? ' shes-looking' : ''}${choking ? ' choking' : ''}`}
      aria-label="Hold to drink"
      onPointerDown={(e) => {
        // Captured, or sliding off the glass would put it down.
        e.currentTarget.setPointerCapture(e.pointerId);
        down();
      }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === ' ' && !e.repeat) down();
      }}
      onKeyUp={(e) => {
        if (e.key === ' ') up();
      }}
    >
      <span className="pane">
        <i className="moon" />
        {look && (
          <span key={look.id} className={`peering is-${look.who}`}>
            {look.who === 'susan' ? <SusansShadow /> : look.who === 'goose' ? <Goose turnip={false} /> : look.who === 'boris' ? <Boris /> : <Face orc="skagrot" />}
          </span>
        )}
        <i className="net" />
      </span>
      <span className="my-pint">
        <Glass level={1 - level} tipped={holding} />
        {spat > 0 && choking && <i key={spat} className="spray" />}
      </span>
      <span className="theirs">
        {view.round!.seats
          .filter((id) => id !== me)
          .map((id) => (
            <Their key={id} id={id} />
          ))}
      </span>
      <strong className="drink-cue" role="status">
        {cue}
      </strong>
    </button>
  );
}

function Their({ id }: { id: PlayerId }) {
  const { view, now, nameOf } = useRoom();
  const { play: v } = view.round as RoundOf<'drink'>;
  const t = now();
  return (
    <span className={`their${t < (v.outUntil[id] ?? 0) ? ' choking' : ''}`}>
      <Face orc={view.players.find((p) => p.id === id)?.orc ?? ''} />
      <Glass level={1 - drink.drunk(v, id, t)} tipped={v.since[id] != null} />
      <b>{nameOf(id)}</b>
    </span>
  );
}

const TOP = 34;
const DEEP = 210;
/** `level` is how much is left in it. */
function Glass({ level, tipped }: { level: number; tipped: boolean }) {
  const top = TOP + DEEP * (1 - level);
  return (
    <svg className={`doodle glass${tipped ? ' tipped' : ''}`} viewBox="0 0 170 270" aria-hidden="true" style={{ '--level': level } as CSSProperties}>
      <clipPath id="in-the-glass">
        <path d="M18 14h134l-16 236H34z" />
      </clipPath>
      <path fill="#fff6e6" opacity=".18" d="M18 14h134l-16 236H34z" />
      <g clipPath="url(#in-the-glass)">
        <rect x="0" y={top} width="170" height="260" fill="#d98a1f" />
        {level > 0.02 && <path fill="#fff6e6" d={`M0 ${top - 10}q14-16 28 0t28 0 28 0 28 0 28 0 30 0v22q-14 12-28 0t-28 0-28 0-28 0-28 0-30 0z`} />}
      </g>
      <g fill="none" stroke="#1d1a16" strokeWidth="6" strokeLinejoin="round">
        <path d="M18 14h134l-16 236H34z" />
      </g>
      <path d="M40 40l10 190" stroke="#fff6e6" strokeWidth="7" strokeLinecap="round" opacity=".55" />
    </svg>
  );
}
