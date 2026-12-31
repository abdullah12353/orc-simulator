import { useEffect, useRef, useState } from 'react';
import { beer, pour, type PlayerId } from '@orc/pint';
import { buzz } from '../../party/sound.ts';
import { noise } from '../noises.ts';
import { isOn, whatsOn } from '../happenings.tsx';
import { rivals, useEachNew, useFrame, useRoom, useTicking, type RoundOf } from '../room.ts';
import { Speaker } from '../screens.tsx';

// Pull Yourself Together. The pump's on the right, and how far you've dragged it's how hard you're pulling. The beer's
// worked out here every frame and drawn straight onto the glass, and React only hears about it when it's been served.

/** How far the handle goes, in pixels. */
const REACH = 150;
const CALLED: Record<pour.Trick, { name: string; does: string }> = {
  elbow: { name: 'Nudge his elbow', does: 'Somebody nudged your elbow' },
  barrel: { name: 'Change his barrel', does: 'Your barrel’s all froth' },
  phone: { name: 'Give Susan his number', does: '' },
};
const CALLS: Record<pour.Order['who'], string> = { barry: 'Barry', krug: 'Krúg', mudgut: 'Mudgut', snarlbottom: 'Snarlbottom', skagrot: 'Skagrot', grizzock: 'Grizzock', vorgash: 'Vorgash' };
const VERDICT = (points: number): string => (points === 10 ? 'PERFECT!' : points >= 8 ? 'Lovely, that.' : points >= pour.PROPER ? 'I’d drink it.' : points >= 4 ? 'It’s wet.' : points >= 2 ? 'What’s this?' : 'That’s soup.');

export function Pour() {
  const room = useRoom();
  const { view, now, play, glance } = room;
  const { play: v } = view.round as RoundOf<'pour'>;
  useTicking(100);
  const mine = v.pints[view.me] ?? [];
  // How many he's sent off, whether or not the room's heard yet.
  const [sent, setSent] = useState(mine.length);
  const sentAt = useRef(0);
  const n = Math.max(sent, mine.length);
  useEffect(() => {
    // It never got there. He'll have to have another go at it.
    if (sent <= mine.length) return;
    const t = setTimeout(() => setSent(mine.length), 2_500);
    return () => clearTimeout(t);
  }, [sent, mine.length]);
  const order = pour.nth(v.orders, n);
  const [verdict, setVerdict] = useState<{ id: number; points: number } | null>(null);

  const glass = useRef<beer.Glass>(beer.EMPTY);
  const pull = useRef(0);
  const el = { beer: useRef<HTMLElement>(null), foam: useRef<HTMLElement>(null), stream: useRef<HTMLElement>(null), handle: useRef<HTMLDivElement>(null), glass: useRef<HTMLDivElement>(null), puddle: useRef<HTMLElement>(null) };
  const glugged = useRef(0);

  // What's been done to him, and until when.
  const suffering = (trick: pour.Trick, t: number) => v.played.some((p) => p.on === view.me && p.trick === trick && p.at <= t && t < p.at + pour.TRICK_MS[trick]);
  const [ringing, setRinging] = useState(false);
  const [nudge, setNudge] = useState<{ id: number; line: string } | null>(null);
  useEachNew(
    v.played.filter((p) => p.on === view.me),
    (p) => p.id,
    (p) => {
      buzz([60, 40, 60]);
      if (p.trick === 'phone') setRinging(true);
      noise(p.trick === 'phone' ? 'ding' : p.trick === 'elbow' ? 'boing' : 'whirl');
      setNudge({ id: p.id, line: p.trick === 'phone' ? `${room.nameOf(p.by)} gave Susan your number` : `${CALLED[p.trick].does}. It was ${room.nameOf(p.by)}` });
    },
  );
  useEffect(() => {
    if (!nudge) return;
    const t = setTimeout(() => setNudge(null), 2_600);
    return () => clearTimeout(t);
  }, [nudge]);
  useEffect(() => {
    if (!ringing) return;
    const t = setTimeout(() => setRinging(false), pour.TRICK_MS.phone);
    return () => clearTimeout(t);
  }, [ringing]);

  useFrame((dt) => {
    const t = now();
    const open = t >= v.from && t <= v.ends;
    const elbowed = suffering('elbow', t);
    const hard = !open ? 0 : elbowed ? 1 : pull.current;
    const was = glass.current;
    const g = beer.pour(was, hard, dt, { allFroth: suffering('barrel', t), leaks: v.twist === 'leak' && was.beer > 0.02 });
    glass.current = g;
    if (el.beer.current) el.beer.current.style.transform = `scaleY(${g.beer})`;
    if (el.foam.current) el.foam.current.style.transform = `translateY(${-g.beer * 100}%) scaleY(${g.foam})`;
    if (el.stream.current) {
      el.stream.current.style.opacity = g.flow > 0.03 ? '1' : '0';
      el.stream.current.style.transform = `scaleX(${0.35 + g.flow * 1.1})`;
    }
    if (el.puddle.current) el.puddle.current.style.transform = `scaleX(${Math.min(1, g.spilled * 3)})`;
    if (el.glass.current) el.glass.current.classList.toggle('elbowed', elbowed);
    if (el.handle.current && elbowed) el.handle.current.style.transform = `translateY(${REACH}px)`;
    if (g.flow > 0.05 && t - glugged.current > 330 - g.flow * 160) {
      glugged.current = t;
      noise('glug', 0.18 + g.flow * 0.3, 0.8 + (g.beer + g.foam) * 0.7);
    }
    if (g.flow > 0.03) glance([Math.round(g.beer * 100) / 100, Math.round(g.foam * 100) / 100]);
  });

  const drag = useRef<{ y: number; from: number } | null>(null);
  const set = (to: number) => {
    pull.current = Math.max(0, Math.min(1, to));
    if (el.handle.current) el.handle.current.style.transform = `translateY(${pull.current * REACH}px)`;
  };
  const letGo = () => {
    drag.current = null;
    set(0);
  };
  const serve = () => {
    const t = now();
    const g = glass.current;
    if (t < v.from || t > v.ends + 200 || g.beer + g.foam < 0.05 || t - sentAt.current < 750) return;
    sentAt.current = t;
    const points = pour.judge(order, g.beer, g.foam, g.spilled);
    play({ t: 'serve', n, beer: g.beer, foam: g.foam, spilled: g.spilled });
    setVerdict({ id: n, points });
    setSent(n + 1);
    glass.current = beer.EMPTY;
    // Once it's been long enough since the last one that it'll be sent.
    setTimeout(() => glance([0, 0]), 250);
    noise('serve');
    if (points >= pour.PROPER) setTimeout(() => noise('ding'), 180);
    else if (points <= 2) setTimeout(() => noise('wrong', 0.6), 180);
  };
  useEffect(() => {
    if (!verdict) return;
    const t = setTimeout(() => setVerdict(null), 1_500);
    return () => clearTimeout(t);
  }, [verdict]);

  const trick = v.tricks[0];
  const susan = isOn(whatsOn(view, now()), 'susan');
  useEffect(() => {
    if (susan) letGo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [susan]);
  return (
    <div className="pouring">
      <div className="order" key={`o${n}`}>
        <span className="head">
          <Speaker who={order.who} />
        </span>
        <p>
          <cite>{CALLS[order.who]}</cite>
          {order.says}
        </p>
      </div>
      <div className="pump-room">
        <div className="others" aria-hidden="true">
          {rivals(view).map((id) => (
            <TheirGlass key={id} id={id} pints={(v.pints[id] ?? []).length} />
          ))}
        </div>
        <div className="glass-box" ref={el.glass}>
          <i className="spout" />
          <div className="glass">
            <i className="stream" ref={el.stream} />
            <i className="beer" ref={el.beer} />
            <i className="foam" ref={el.foam} />
            <i className="line beer-line" style={{ bottom: `${order.beer * 100}%` }}>
              <b>beer</b>
            </i>
            <i className="line foam-line" style={{ bottom: `${Math.min(1, order.beer + order.foam) * 100}%` }}>
              <b>froth</b>
            </i>
          </div>
          <i className="puddle" ref={el.puddle} />
          {verdict && (
            <p className={`tasting${verdict.points >= pour.PROPER ? ' good' : ''}`} key={`v${verdict.id}`}>
              <b>{verdict.points}</b> {VERDICT(verdict.points)}
            </p>
          )}
        </div>
        <div
          className="pump"
          role="slider"
          tabIndex={0}
          aria-label="The pump. Drag it down to pour"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pull.current * 100)}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { y: e.clientY, from: pull.current };
            // A touch gets it dripping, so you can tell it's working.
            set(Math.max(pull.current, 0.08));
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const turned = e.currentTarget.closest('[data-flip]') ? -1 : 1;
            set(0.08 + d.from + ((e.clientY - d.y) * turned) / REACH);
          }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') set(pull.current + 0.15);
            if (e.key === 'ArrowUp') set(pull.current - 0.15);
          }}
        >
          <span className="soft">soft</span>
          <span className="hard">hard</span>
          <div className="handle" ref={el.handle}>
            <b>Pull</b>
          </div>
        </div>
        {ringing && (
          <button type="button" className="ringing" onClick={() => { setRinging(false); noise('click'); }}>
            <span>Susan</span>
            <small>37 missed calls</small>
            <b>Pretend you’re dead</b>
          </button>
        )}
      </div>
      {nudge && (
        <p className="toast" key={`n${nudge.id}`}>
          {nudge.line}
        </p>
      )}
      <div className="bar-top">
        <div className="tricks">
          {trick ? (
            rivals(view).map((id) => (
              <button key={id} type="button" className="fire" onClick={() => { play({ t: 'trick', on: id }); noise('throw', 0.5); }}>
                {CALLED[trick].name}
                <small>{room.nameOf(id)}</small>
              </button>
            ))
          ) : (
            <p>A good pint gets you a dirty trick</p>
          )}
        </div>
        <button type="button" className="serve" onClick={serve}>
          Serve it
        </button>
      </div>
    </div>
  );
}

/** How he's getting on, more or less. */
function TheirGlass({ id, pints }: { id: PlayerId; pints: number }) {
  const { glances, nameOf } = useRoom();
  const [level, foam] = glances.get(id) ?? [0, 0];
  return (
    <span className="their-glass">
      <i>
        <u style={{ height: `${Math.min(1, level) * 100}%` }} />
        <s style={{ height: `${Math.min(1 - Math.min(1, level), foam) * 100}%`, bottom: `${Math.min(1, level) * 100}%` }} />
      </i>
      <b>{nameOf(id)}</b>
      <small>{pints} served</small>
    </span>
  );
}
