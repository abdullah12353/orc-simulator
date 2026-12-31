import { useEffect, useRef, useState, type ReactNode, type RefObject, type PointerEvent as Pointing } from 'react';
import { milk } from '@orc/pint';
import { Face } from '../../party/pieces.tsx';
import { buzz } from '../../party/sound.ts';
import { Milkshake, Popped, Splat } from '../art.tsx';
import { isOn, whatsOn } from '../happenings.tsx';
import { noise } from '../noises.ts';
import { rivals, useEachNew, useRoom, useTicking, type RoundOf } from '../room.ts';

// Milkshake Mayhem. The pub, and who's in it. Tap somewhere and there's a milkshake on its way there, or pick it up and
// flick it. Everybody's throwing at the same ones, so you see theirs go over as well.

/** Where everything is, in hundredths of the pub: left, top, width and height. */
const WHERE: Record<milk.Spot, readonly [number, number, number, number]> = {
  window: [5, 2, 42, 25],
  dartboard: [54, 3, 40, 24],
  fridge: [3, 30, 29, 27],
  loo: [35.5, 30, 29, 27],
  door: [68, 30, 29, 27],
  bar: [3, 57.5, 46, 23],
  table: [53, 57.5, 44, 23],
};
const middle = (spot: milk.Spot) => ({ x: WHERE[spot][0] + WHERE[spot][2] / 2, y: WHERE[spot][1] + WHERE[spot][3] / 2 });
const HAND = { x: 50, y: 92 };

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
  splat: boolean;
}
const SAYS: Partial<Record<milk.Face, string>> = { barry: 'ME GOING-HOME SHIRT!', susan: 'OH NO', krug: 'He’s drunk it' };

let ids = 0;

export function Milk() {
  const room = useRoom();
  const { view, now, play } = room;
  const { play: v } = view.round as RoundOf<'milk'>;
  useTicking(50);
  const t = now();
  const arena = useRef<HTMLDivElement>(null);
  const [shots, setShots] = useState<Shot[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
  const readyAt = useRef(0);
  const [empty, setEmpty] = useState(false);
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
    later(1_000, () => setMarks((all) => all.filter((x) => x.id !== id)));
  };
  const lob = (spot: milk.Spot) => {
    const at = now();
    if (at < v.from || at > v.ends) return;
    const wait = readyAt.current - at;
    if (wait > 160) return;
    // He's a touch early: it goes as soon as the next one's poured.
    if (wait > 0) return later(wait, () => lob(spot));
    readyAt.current = at + milk.REFILL_MS;
    setEmpty(true);
    later(milk.REFILL_MS - 60, () => setEmpty(false));
    noise('throw', 0.5);
    send(spot, v.flight, true);
    play({ t: 'throw', spot });
  };

  useEachNew(
    v.throws,
    (x) => x.id,
    (x) => {
      const mine = x.by === view.me;
      const ms = Math.max(0, x.lands - now());
      if (!mine) send(x.spot, Math.max(140, ms), false);
      later(ms, () => {
        const worth = x.points > 0 ? `+${x.points}` : `${x.points}`;
        if (x.what === 'hit') {
          mark({ spot: x.spot, splat: x.face !== 'krug', good: x.points > 0 && mine, text: mine ? (x.points ? `${worth} ${SAYS[x.face!] ?? ''}` : (SAYS[x.face!] ?? '')) : room.nameOf(x.by) });
          noise('splat', mine ? 1 : 0.35, 0.9 + Math.random() * 0.25);
          if (mine) buzz(x.points > 0 ? 25 : [60, 40, 120]);
          if (mine && x.points < 0) noise('wrong');
        } else if (x.what === 'blocked') {
          mark({ spot: x.spot, splat: x.face !== 'rishi', good: false, text: mine ? (x.face === 'rishi' ? 'Umbrella!' : 'Shut!') : '' });
          noise(x.face === 'rishi' ? 'boing' : 'splat', mine ? 0.9 : 0.3);
        } else if (mine) {
          mark({ spot: x.spot, splat: true, good: false, text: x.what === 'late' ? 'Too late' : '' });
          noise('splat', 0.4, 0.8);
        }
      });
    },
  );

  const dark = isOn(whatsOn(view, t), 'dark');
  const armed = (v.charge[view.me] ?? 0) >= milk.FULL;
  return (
    <div className={`milk${dark ? ' lights-out' : ''}`} ref={arena}>
      {milk.SPOTS.map((spot) => {
        const [x, y, w, h] = WHERE[spot];
        // He's drawn a bit after he's gone, so he can get out of the way.
        const pop = v.pops.find((p) => p.spot === spot && p.from <= t && t < p.to + 160);
        const up = pop !== undefined && t < pop.to;
        const hit = pop?.hit != null && t >= pop.hit.at;
        const shut = pop?.shut.some(([a, b]) => a <= t && t < b) ?? false;
        return (
          <button
            key={spot}
            type="button"
            className={`spot ${spot}${up ? ' up' : ''}${shut && pop?.face === 'boris' ? ' closed' : ''}${pop?.face === 'susan' && up ? ' its-her' : ''}`}
            style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` }}
            aria-label={`The ${spot === 'loo' ? 'gents' : spot}`}
            onPointerDown={() => lob(spot)}
          >
            <Furniture spot={spot} />
            <span className="behind">
              {pop && (
                <span key={pop.id} className={`popped is-${pop.face}${hit ? ' hit' : ''}`}>
                  {pop.face === 'krug' ? <Face orc="krug" /> : <Popped face={pop.face} shut={shut} hit={hit} />}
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
          {m.splat && <Splat turn={(m.id * 67) % 360} />}
          {m.text && <b>{m.text}</b>}
        </span>
      ))}
      {shots.map((s) => (
        <InTheAir key={s.id} shot={s} />
      ))}
      <Hand empty={empty} lob={lob} arena={arena} />
      <div className="charge">
        {armed ? (
          rivals(view).map((id) => (
            <button
              key={id}
              type="button"
              className="fire"
              onPointerDown={(e) => {
                e.stopPropagation();
                noise('throw');
                play({ t: 'splat', on: id });
              }}
            >
              {room.nameOf(id)}’s screen
            </button>
          ))
        ) : (
          <span className="pips" aria-label={`${v.charge[view.me] ?? 0} of ${milk.FULL} for a faceful`}>
            {Array.from({ length: milk.FULL }, (_, i) => (
              <i key={i} className={i < (v.charge[view.me] ?? 0) ? 'on' : ''} />
            ))}
          </span>
        )}
      </div>
      <Smears />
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
    const over = Math.min(90, Math.abs(dy) * 0.25 + 30);
    // Up, over, and end first.
    const flight = node.animate(
      [
        { transform: 'translate(-50%,-50%) scale(1) rotate(0deg)' },
        { transform: `translate(-50%,-50%) translate(${dx * 0.55}px,${dy * 0.62 - over}px) scale(.85) rotate(${shot.id % 2 ? 260 : -260}deg)`, offset: 0.55 },
        { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.5) rotate(${shot.id % 2 ? 480 : -480}deg)` },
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

/** The one you're holding. Flick it, and it goes at whatever you flicked it towards. */
function Hand({ empty, lob, arena }: { empty: boolean; lob: (spot: milk.Spot) => void; arena: RefObject<HTMLDivElement | null> }) {
  const cup = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ x: number; y: number; at: number } | null>(null);
  const put = (x: number, y: number) => {
    if (cup.current) cup.current.style.transform = x || y ? `translate(${x}px,${y}px)` : '';
  };
  return (
    <span
      className={`in-hand${empty ? ' empty' : ''}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY, at: e.timeStamp };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const turned = arena.current?.closest('[data-flip]') ? -1 : 1;
        put((e.clientX - d.x) * turned, (e.clientY - d.y) * turned);
      }}
      onPointerCancel={() => {
        drag.current = null;
        put(0, 0);
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        put(0, 0);
        const box = arena.current?.getBoundingClientRect();
        if (!d || !box) return;
        const turned = arena.current?.closest('[data-flip]') ? -1 : 1;
        const [dx, dy] = [(e.clientX - d.x) * turned, (e.clientY - d.y) * turned];
        const far = Math.hypot(dx, dy);
        // A long way, or quickly. Otherwise he's only put it down.
        if (dy > -12 || (far < 70 && far / Math.max(1, e.timeStamp - d.at) < 0.25)) return;
        const way = Math.atan2(dy, dx);
        const off = (spot: milk.Spot) => {
          const to = middle(spot);
          const [x, y] = [((to.x - HAND.x) / 100) * box.width, ((to.y - HAND.y) / 100) * box.height];
          // Which way it went, and then how far.
          return Math.abs(Math.atan2(y, x) - way) * 260 + Math.abs(Math.hypot(x, y) - far * 1.7) * 0.25;
        };
        lob([...milk.SPOTS].sort((a, b) => off(a) - off(b))[0]!);
      }}
    >
      <span ref={cup}>
        <Milkshake />
      </span>
    </span>
  );
}

const SMEAR_MS = 5_000;
/** Somebody's got you in the screen, or you've got yourself. Wipe it off. */
function Smears() {
  const { view, now, nameOf } = useRoom();
  const { play: v } = view.round as RoundOf<'milk'>;
  const [on, setOn] = useState<{ id: number; by: string | null } | null>(null);
  useEachNew(
    v.splats.filter((s) => s.on === view.me),
    (s) => s.id,
    (s) => {
      setTimeout(() => {
        setOn({ id: s.id, by: s.by });
        noise('splat', 1, 0.7);
        buzz([90, 30, 60]);
      }, Math.max(0, s.at - now()));
    },
  );
  if (!on) return null;
  return <Smear key={on.id} from={on.by === null ? 'That was yours' : nameOf(on.by)} done={() => setOn(null)} />;
}
function Smear({ from, done }: { from: string; done: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const finished = useRef(done);
  finished.current = done;
  const wiped = useRef(new Set<number>());
  useEffect(() => {
    const c = canvas.current!;
    [c.width, c.height] = [c.offsetWidth, c.offsetHeight];
    const g = c.getContext('2d')!;
    for (let i = 0; i < 26; i++) {
      const [x, y, r] = [Math.random() * c.width, Math.random() * c.height * 0.92, c.width * (0.13 + Math.random() * 0.17)];
      g.fillStyle = i % 5 === 0 ? '#fbdfe6' : i % 3 === 0 ? '#eeb1c3' : '#f7c6d4';
      g.beginPath();
      for (let a = 0; a <= 12; a++) {
        const out = r * (0.78 + Math.random() * 0.34);
        g.lineTo(x + Math.cos((a / 12) * Math.PI * 2) * out, y + Math.sin((a / 12) * Math.PI * 2) * out);
      }
      g.fill();
      // It runs.
      g.beginPath();
      g.roundRect(x - r * 0.15, y, r * 0.3, r * (1.2 + Math.random() * 1.4), r * 0.15);
      g.fill();
    }
    const t = setTimeout(() => finished.current(), SMEAR_MS);
    return () => clearTimeout(t);
  }, []);
  const last = useRef<{ x: number; y: number } | null>(null);
  const wipe = (e: Pointing<HTMLCanvasElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const c = canvas.current!;
    const box = c.getBoundingClientRect();
    const turned = c.closest('[data-flip]') !== null;
    const x = turned ? box.right - e.clientX : e.clientX - box.left;
    const y = turned ? box.bottom - e.clientY : e.clientY - box.top;
    const g = c.getContext('2d')!;
    g.globalCompositeOperation = 'destination-out';
    g.lineWidth = c.width * 0.26;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(last.current?.x ?? x - 1, last.current?.y ?? y);
    g.lineTo(x, y);
    g.stroke();
    last.current = { x, y };
    const [col, row] = [Math.floor((x / c.width) * 5), Math.floor((y / c.height) * 7)];
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (col + a >= 0 && col + a < 5 && row + b >= 0 && row + b < 7) wiped.current.add((row + b) * 5 + col + a);
    // Near enough.
    if (wiped.current.size >= 21) finished.current();
  };
  return (
    <div className="smear">
      <canvas ref={canvas} onPointerDown={(e) => { last.current = null; e.currentTarget.setPointerCapture(e.pointerId); wipe(e); }} onPointerMove={wipe} />
      <p>
        <b>{from}</b> Wipe it off!
      </p>
    </div>
  );
}
