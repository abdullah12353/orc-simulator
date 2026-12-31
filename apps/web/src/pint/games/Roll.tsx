import { useEffect, useRef, useState } from 'react';
import { roll } from '@orc/pint';
import { buzz } from '../../party/sound.ts';
import { Lettuce, Rishi, SausageRoll } from '../art.tsx';
import { everybody, noise } from '../noises.ts';
import { rivals, useEachNew, useFrame, useRoom, useTicking, type RoundOf } from '../room.ts';

// The Sausage Roll Index. One number going up, one lettuce, and one button. The number's worked out here from when it
// opened, so it never judders, and the room only has to say when it's all gone wrong.

const pounds = (pence: number): string => `£${(pence / 100).toFixed(2)}`;
const SPIEL = ['It’s a fundamentally strong sausage roll.', 'I’ve never eaten one. I’ve had one described.', 'Stop the rolls. No, sorry. Start the rolls.', 'The fundamentals are mostly pastry.'];
const GONE = ['There’s been a mini-budget', 'It’s been eaten by the market', 'Somebody’s asked what’s in it', 'The Bank of England’s been sick'];
const DROOP_MS = 1_100;

export function Roll() {
  const room = useRoom();
  const { view, now, play, aloud } = room;
  const { play: v } = view.round as RoundOf<'roll'>;
  useTicking(80);
  const lot = v.now;
  const price = useRef<HTMLElement>(null);
  const line = useRef<SVGPathElement>(null);
  const pie = useRef<HTMLDivElement>(null);
  /** He's sold, and the room hasn't said so yet. */
  const [sold, setSold] = useState<{ lot: number; pence: number } | null>(null);
  const t = now();
  const mine = lot?.sold[view.me]?.pence ?? (sold?.lot === v.lot ? sold.pence : null);
  const on = lot !== null && lot.over === null && t >= lot.from;
  const droops = lot !== null && lot.over === null && lot.droops.some((d) => d <= t && t < d + DROOP_MS);

  useFrame(() => {
    if (!lot) return;
    const ms = Math.max(0, (lot.over ?? now()) - lot.from);
    const pence = roll.price(ms, v.twist);
    if (price.current) price.current.textContent = lot.gone ? '£0.00' : pounds(pence);
    if (pie.current) pie.current.style.transform = `scale(${Math.min(1.5, 0.62 + ms / 13_000)}) rotate(${on ? Math.sin(ms / 60) * Math.min(4, ms / 2_500) : 0}deg)`;
    if (line.current) {
      const points = Array.from({ length: 25 }, (_, i) => {
        const at = (ms * i) / 24;
        const wobble = Math.sin(i * 2.3 + v.lot) * 2.2 * (i < 24 ? 1 : 0);
        return `${((at / Math.max(ms, 6_000)) * 300).toFixed(1)} ${(118 - Math.min(110, ((roll.price(at, v.twist) - 100) / Math.max(pence - 100, 220)) * 100) + wobble).toFixed(1)}`;
      });
      line.current.setAttribute('d', `M${points.join('L')}${lot.gone ? `L${((ms / Math.max(ms, 6_000)) * 300).toFixed(1)} 124` : ''}`);
    }
  });

  const heard = useRef('');
  useEffect(() => {
    const at = `${v.lot}.${lot?.gone}.${droops}`;
    if (heard.current === at) return;
    heard.current = at;
    if (lot?.gone) {
      everybody('party/crash', aloud, 0.8);
      if (mine === null) {
        noise('wrong');
        buzz([150, 60, 150]);
      }
    } else if (droops) noise('wilt', 0.7);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.lot, lot?.gone, droops]);
  useEachNew(
    Object.entries(lot?.sold ?? {}).filter(([id]) => id !== view.me),
    ([id]) => `${v.lot}.${id}`,
    () => noise('till', 0.35),
  );
  const pushed = useRef(lot?.panics ?? 0);
  const [shoves, setShoves] = useState(0);
  useEffect(() => {
    const n = lot?.panics ?? 0;
    if (n > pushed.current) setShoves((x) => x + 1);
    pushed.current = n;
  }, [lot?.panics]);

  const sell = () => {
    const at = now();
    if (!lot || !on || mine !== null || at < lot.from + 250) return;
    const pence = roll.price(at - lot.from, v.twist);
    setSold({ lot: v.lot, pence });
    noise('till');
    buzz(40);
    play({ t: 'sell' });
  };
  const wait = lot && lot.over !== null && v.nextFrom !== null ? Math.max(0, Math.ceil((v.nextFrom + 300 - t) / 1000)) : null;
  // He pressed it and it had already gone.
  const missed = lot !== null && lot.over !== null && !lot.sold[view.me];

  return (
    <div className={`roll${lot?.gone ? ' gone' : ''}`}>
      <p className="lot">
        Sausage roll {v.lot} of {roll.LOTS}
      </p>
      <div className="exchange">
        <svg className="graph" viewBox="0 0 300 130" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 30H300M0 62H300M0 94H300" />
          <path className="line" ref={line} />
        </svg>
        <strong ref={price} className="price" aria-live="off">
          £1.00
        </strong>
        <div key={shoves} className={shoves > 0 && on ? 'shoved' : ''}>
          <div className="pie" ref={pie}>
            <SausageRoll gone={lot?.gone ?? false} />
          </div>
        </div>
      </div>
      <div className="floor">
        <div className="rishi">
          <Rishi look={lot?.gone ? 'hit' : 'up'} brolly={false} />
          <p>{lot?.gone ? `${GONE[(v.lot + view.night) % GONE.length]!}.` : SPIEL[(v.lot + view.night) % SPIEL.length]}</p>
        </div>
        <div className="lettuce-box">
          <Lettuce droop={droops || (lot?.gone ?? false)} />
        </div>
      </div>
      <ul className="traders">
        {rivals(view).map((id) => {
          const s = lot?.sold[id];
          return (
            <li key={id} className={s ? 'sold' : ''}>
              <b>{room.nameOf(id)}</b> {s ? `sold at ${pounds(s.pence)}` : lot?.over !== null ? 'got nothing' : 'still holding'}
            </li>
          );
        })}
      </ul>
      {lot?.over !== null || !lot ? (
        <div className={`sell done${missed ? ' lost' : ''}`} role="status">
          {missed ? 'You got a crumb' : `You got ${pounds(mine ?? 0)}`}
          <small>{wait !== null ? `The next one’s out in ${wait}` : 'That’s the lot'}</small>
        </div>
      ) : mine === null ? (
        <button type="button" className="sell" disabled={!on} onPointerDown={sell}>
          {on ? 'SELL!' : 'Wait for it…'}
        </button>
      ) : (
        <button
          type="button"
          className="sell panic"
          onPointerDown={() => {
            noise('click', 0.6, 0.7 + Math.random() * 0.7);
            play({ t: 'panic' });
          }}
        >
          PANIC!
          <small>You’re out with {pounds(mine)}. Tap this and it goes sooner.</small>
        </button>
      )}
    </div>
  );
}
