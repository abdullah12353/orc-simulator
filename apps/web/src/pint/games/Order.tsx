import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { order } from '@orc/pint';
import { Face } from '../../party/pieces.tsx';
import { buzz } from '../../party/sound.ts';
import { Barry, Stool } from '../art.tsx';
import { everybody, noise } from '../noises.ts';
import { lastOf, useRoom, useTicking, type RoundOf } from '../room.ts';

// Order! Order! One big button. The taps are counted here and sent on a handful at a time. If he's still going when Barry's
// shouted, his own phone tells on him.

const BATCH_MS = 250;
const WORDS = ['MINE!', 'MY STOOL!', 'MINE!', 'OI!', 'MINE!', 'GERROFF!'];

export function Order() {
  const room = useRoom();
  const { view, now, play, aloud } = room;
  const { play: v } = view.round as RoundOf<'order'>;
  useTicking(60);
  const t = now();
  const waiting = useRef(0);
  const [taps, setTaps] = useState(0);
  const [out, setOut] = useState(0);
  const spell = lastOf(v.spells, (s) => s.from <= t && t < s.to);
  const hush = spell?.kind === 'order';
  const until = Math.max(out, v.outUntil[view.me] ?? 0);
  const banned = t < until;

  useEffect(() => {
    const send = () => {
      if (waiting.current === 0) return;
      play({ t: 'shout', n: waiting.current });
      waiting.current = 0;
    };
    const every = setInterval(send, BATCH_MS);
    return () => {
      clearInterval(every);
      send();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const heard = useRef(0);
  useEffect(() => {
    if (!spell || spell.from <= heard.current) return;
    heard.current = spell.from;
    if (spell.kind !== 'order') return;
    everybody('pint/stamp', aloud, 1);
    buzz(120);
  });

  const shout = () => {
    const at = now();
    if (at < v.from || at > v.ends || at < until) return;
    const quiet = lastOf(v.spells, (s) => s.kind === 'order' && s.from <= at && at < s.to);
    if (quiet) {
      if (at < quiet.from + order.GRACE_MS) return;
      setOut(at + order.OUT_MS);
      waiting.current = 0;
      noise('wrong');
      buzz([150, 50, 150]);
      play({ t: 'caught' });
      return;
    }
    waiting.current++;
    noise('click', 0.35, 0.85 + (waiting.current % 4) * 0.12);
    setTaps((n) => n + 1);
  };

  const r = view.round!;
  const count = (id: string) => (v.shouts[id] ?? 0) + (id === view.me ? waiting.current : 0);
  const best = Math.max(1, ...r.seats.map(count));
  return (
    <div className={`commons${hush ? ' hush' : ''}`}>
      <div className={`speaker${spell ? ` ${spell.kind}` : ''}`}>
        <span className="wig">
          <Barry mood={spell ? 'shout' : 'smug'} />
        </span>
        <p key={`s${spell?.from ?? 0}`} role="status">
          {spell ? spell.says : 'Go on, then. Whose stool is it?'}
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
      <button type="button" className="mine" onPointerDown={shout}>
        <span key={taps}>{hush ? 'SHHH!' : WORDS[taps % WORDS.length]}</span>
      </button>
      {banned && (
        <div className="thrown-out" role="alert">
          <strong>Thrown out</strong>
          <p>For shouting. In Parliament. That’s {order.THROWN_OUT} off.</p>
        </div>
      )}
    </div>
  );
}
