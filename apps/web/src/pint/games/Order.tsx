import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { order } from '@orc/pint';
import { Face } from '../../party/pieces.tsx';
import { buzz } from '../../party/sound.ts';
import { Stool } from '../art.tsx';
import { everybody, noise } from '../noises.ts';
import { lastOf, useRoom, useTicking, type RoundOf } from '../room.ts';

// Order! Order! Two big buttons, and it has to be one and then the other. They're counted here and sent on a handful at a
// time. If he's still going when the Speaker's shouted, his own phone tells on him.

const BATCH_MS = 250;

export function Order() {
  const room = useRoom();
  const { view, now, play, aloud } = room;
  const { play: v } = view.round as RoundOf<'order'>;
  useTicking(60);
  const t = now();
  const next = useRef<'its' | 'mine' | null>(null);
  const waiting = useRef(0);
  const [, bump] = useState(0);
  const [out, setOut] = useState(0);
  const [word, setWord] = useState<{ id: number; text: string } | null>(null);
  const spell = lastOf(v.spells, (s) => s.from <= t && t < s.to + (s.kind === 'order' ? 0 : 200));
  // The one who called it's the one who's allowed to carry on.
  const hush = spell?.kind === 'order' && spell.by !== view.me;
  const until = Math.max(out, v.outUntil[view.me] ?? 0);
  const banned = t < until;

  useEffect(() => {
    const send = setInterval(() => {
      if (waiting.current === 0) return;
      play({ t: 'shout', n: waiting.current });
      waiting.current = 0;
    }, BATCH_MS);
    return () => {
      clearInterval(send);
      if (waiting.current > 0) play({ t: 'shout', n: waiting.current });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const heard = useRef(0);
  useEffect(() => {
    if (!spell || spell.from <= heard.current) return;
    heard.current = spell.from;
    if (spell.kind === 'order') {
      everybody('pint/stamp', aloud, 1);
      setTimeout(() => everybody('pint/stamp', aloud, 1), 170);
      if (hush) buzz(120);
    } else everybody('party/krug-noise-1', aloud, 0.7);
  });

  const shout = (which: 'its' | 'mine') => {
    const at = now();
    if (at < v.from || at > v.ends || at < until) return;
    const now_ = lastOf(v.spells, (s) => s.kind === 'order' && s.by !== view.me && s.from <= at && at < s.to);
    if (now_) {
      if (at < now_.from + order.GRACE_MS) return;
      setOut(at + order.OUT_MS);
      waiting.current = 0;
      noise('wrong');
      buzz([150, 50, 150]);
      play({ t: 'caught' });
      return;
    }
    // It's IT'S and then it's MINE. You can't just shout MINE.
    if (next.current !== null && next.current !== which) {
      noise('wrong', 0.15);
      return;
    }
    next.current = which === 'its' ? 'mine' : 'its';
    waiting.current++;
    noise('click', 0.35, which === 'its' ? 0.9 : 1.25);
    setWord({ id: Date.now() + waiting.current, text: which === 'its' ? 'IT’S' : 'MINE' });
    bump((n) => n + 1);
  };

  const r = view.round!;
  const count = (id: string) => (v.shouts[id] ?? 0) + (id === view.me ? waiting.current : 0);
  const best = Math.max(1, ...r.seats.map(count));
  const points = v.points[view.me] ?? 0;
  return (
    <div className={`commons${hush ? ' hush' : ''}`}>
      <div className={`speaker${spell ? ` ${spell.kind}` : ''}`}>
        <span className="wig">
          <Face orc="krug" />
        </span>
        <p key={`s${spell?.from ?? 0}`} role="status">
          {spell ? (spell.by ? (spell.by === view.me ? 'POINT OF ORDER! Go on, then' : `${room.nameOf(spell.by)}: POINT OF ORDER!`) : spell.says) : 'The House will hear the orc.'}
        </p>
      </div>
      <div className="benches">
        <Stool />
        <ol>
          {r.seats.map((id) => (
            <li key={id} className={`${id === view.me ? 'me' : ''}${t < (id === view.me ? until : (v.outUntil[id] ?? 0)) ? ' thrown' : ''}`} style={{ '--far': count(id) / best } as CSSProperties}>
              <span>
                <Face orc={view.players.find((p) => p.id === id)?.orc ?? ''} />
              </span>
              <b>{room.nameOf(id)}</b>
            </li>
          ))}
        </ol>
      </div>
      <p className="word-out" aria-hidden="true">
        {word && <b key={`w${word.id}`}>{word.text}</b>}
      </p>
      <button
        type="button"
        className="fire point"
        disabled={points === 0}
        onPointerDown={() => {
          if (points === 0) return;
          noise('stamp', 0.6);
          play({ t: 'point' });
        }}
      >
        Point of order{points > 1 ? ` (${points})` : ''}
        <small>{points > 0 ? 'Shuts everybody else up' : 'You’ve had yours'}</small>
      </button>
      <div className="its-mine">
        <button type="button" className={next.current !== 'mine' ? 'go' : ''} onPointerDown={() => shout('its')}>
          IT’S
        </button>
        <button type="button" className={next.current === 'mine' ? 'go' : ''} onPointerDown={() => shout('mine')}>
          MINE
        </button>
      </div>
      {banned && (
        <div className="thrown-out" role="alert">
          <strong>Thrown out of the House</strong>
          <p>For shouting. In Parliament.</p>
        </div>
      )}
    </div>
  );
}
