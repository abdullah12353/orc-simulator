import { useEffect, useRef, useState, type ReactNode } from 'react';
import { milk } from '@orc/pint';
import { buzz } from '../../party/sound.ts';
import { Milkshake, Popped, Splat } from '../art.tsx';
import { isOn, whatsOn } from '../happenings.tsx';
import { noise } from '../noises.ts';
import { useEachNew, useRoom, useTicking, type RoundOf } from '../room.ts';

// Milkshake Mayhem. The pub, and who's in it. Tap one, and he gets it. Everybody's throwing at the same ones, so you see
// theirs go over as well, and the walls don't get any cleaner.

/** Where everything is, in hundredths of the pub: left, top, width and height. The floor's for whoever's talking. */
const WHERE: Record<milk.Spot, readonly [number, number, number, number]> = {
  window: [4, 2, 44, 26],
  dartboard: [54, 3, 42, 25],
  fridge: [2.5, 31, 30, 27],
  loo: [35, 31, 30, 27],
  door: [67.5, 31, 30, 27],
  bar: [3, 61, 46, 25],
  table: [52, 61, 45, 25],
};
const middle = (spot: milk.Spot) => ({ x: WHERE[spot][0] + WHERE[spot][2] / 2, y: WHERE[spot][1] + WHERE[spot][3] / 2 });
const HAND = { x: 50, y: 104 };

interface Shot {
  id: number;
  spot: milk.Spot;
  ms: number;
  mine: boolean;
}
interface Mark {
  id: number;
  spot: milk.Spot;
  text: string;
  good: boolean;
}
const GOT_HIM = ['SPLAT!', 'MOIST!', 'GOT HIM!', 'HAVE THAT!', 'LOVELY!', 'BANANA!'];

let ids = 0;

export function Milk() {
  const room = useRoom();
  const { view, now, play } = room;
  const { play: v } = view.round as RoundOf<'milk'>;
  useTicking(50);
  const t = now();
  const [shots, setShots] = useState<Shot[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
  // What's run down the walls. It stays there.
  const [mess, setMess] = useState<{ id: number; x: number; y: number }[]>([]);
  const [hitHer, setHitHer] = useState(0);
  const readyAt = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);
  const later = (ms: number, then: () => void) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      then();
    }, ms);
    timers.current.add(id);
  };

  const send = (spot: milk.Spot, ms: number, mine: boolean) => {
    const id = ++ids;
    setShots((all) => [...all.slice(-11), { id, spot, ms, mine }]);
    later(ms + 40, () => setShots((all) => all.filter((x) => x.id !== id)));
  };
  const mark = (m: Omit<Mark, 'id'>) => {
    const id = ++ids;
    setMarks((all) => [...all.slice(-7), { ...m, id }]);
    later(900, () => setMarks((all) => all.filter((x) => x.id !== id)));
    const [x, y, w, h] = WHERE[m.spot];
    const side = Math.random() < 0.5 ? -0.02 : 1.02;
    setMess((all) => [...all.slice(-17), { id, x: x + w * side, y: y + h * (0.15 + Math.random() * 0.9) }]);
  };
  const lob = (spot: milk.Spot) => {
    const at = now();
    if (at < v.from || at > v.ends || at < readyAt.current) return;
    readyAt.current = at + milk.REFILL_MS;
    noise('throw', 0.5);
    send(spot, milk.FLIGHT_MS, true);
    play({ t: 'throw', spot });
  };

  useEachNew(
    v.throws,
    (x) => x.id,
    (x) => {
      const mine = x.by === view.me;
      const ms = Math.max(0, x.lands - now());
      if (!mine) send(x.spot, Math.max(120, ms), false);
      later(ms, () => {
        const good = x.what === 'hit' && x.face !== null && milk.WORTH[x.face] > 0;
        const text = !mine ? (x.what === 'hit' ? room.nameOf(x.by) : '') : x.what !== 'hit' ? '' : good ? GOT_HIM[x.id % GOT_HIM.length]! : x.face === 'barry' ? 'That’s Barry!' : '';
        mark({ spot: x.spot, good: good && mine, text });
        noise('splat', mine ? 1 : 0.3, 0.85 + Math.random() * 0.3);
        if (!mine) return;
        if (good) buzz(25);
        if (x.what === 'hit' && x.face === 'susan') {
          noise('wrong');
          buzz([60, 40, 160]);
          setHitHer((n) => n + 1);
          later(1_100, () => setHitHer(0));
        }
      });
    },
  );

  const dark = isOn(whatsOn(view, t), 'dark');
  return (
    <div className={`milk${dark ? ' lights-out' : ''}`}>
      {mess.map((m) => (
        <span key={m.id} className="mess" style={{ left: `${m.x}%`, top: `${m.y}%` }}>
          <Splat turn={(m.id * 67) % 360} />
        </span>
      ))}
      {milk.SPOTS.map((spot) => {
        const [x, y, w, h] = WHERE[spot];
        // He's drawn a bit after he's gone, so he can get out of the way.
        const pop = v.pops.find((p) => p.spot === spot && p.from <= t && t < p.to + 160);
        const up = pop !== undefined && t < pop.to;
        const hit = pop?.hit != null && t >= pop.hit.at;
        return (
          <button
            key={spot}
            type="button"
            className={`spot ${spot}${up ? ' up' : ''}${pop?.face === 'susan' && up ? ' its-her' : ''}`}
            style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
            aria-label={`The ${spot === 'loo' ? 'gents' : spot}`}
            onPointerDown={() => lob(spot)}
          >
            <Furniture spot={spot} />
            <span className="behind">
              {pop && (
                <span key={pop.id} className={`popped is-${pop.face}${hit ? ' hit' : ''}`}>
                  <Popped face={pop.face} hit={hit} />
                </span>
              )}
            </span>
            <i className="front" />
            {(spot === 'door' || spot === 'fridge') && <i className="shutter" />}
          </button>
        );
      })}
      {marks.map((m) => (
        <span key={m.id} className={`landed${m.good ? ' good' : ''}`} style={{ left: `${middle(m.spot).x}%`, top: `${middle(m.spot).y}%` }}>
          <Splat turn={(m.id * 67) % 360} />
          {m.text && <b>{m.text}</b>}
        </span>
      ))}
      {shots.map((s) => (
        <InTheAir key={s.id} shot={s} />
      ))}
      {hitHer > 0 && (
        <p className="oh-no" role="alert" key={hitHer}>
          That was Susan
          <small>{milk.SUSAN}</small>
        </p>
      )}
    </div>
  );
}

/** What he's behind. */
const Furniture = ({ spot }: { spot: milk.Spot }): ReactNode => <span className="hole">{spot === 'loo' ? <em>Gents</em> : spot === 'fridge' ? <em>Eggs</em> : null}</span>;

function InTheAir({ shot }: { shot: Shot }) {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = el.current!;
    const box = node.parentElement!.getBoundingClientRect();
    const to = middle(shot.spot);
    const from = shot.mine ? HAND : { x: to.x > 50 ? 104 : -4, y: 70 };
    const [dx, dy] = [((to.x - from.x) / 100) * box.width, ((to.y - from.y) / 100) * box.height];
    node.style.left = `${from.x}%`;
    node.style.top = `${from.y}%`;
    const turn = shot.id % 2 ? 1 : -1;
    const flight = node.animate(
      [
        { transform: 'translate(-50%,-50%) scale(1.2) rotate(0deg)' },
        { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.6) rotate(${turn * 380}deg)` },
      ],
      { duration: shot.ms, fill: 'both', easing: 'linear' },
    );
    return () => flight.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <span className="in-the-air" ref={el} aria-hidden="true">
      <Milkshake {...(shot.mine ? {} : { colour: '#c9e6b8' })} />
    </span>
  );
}
