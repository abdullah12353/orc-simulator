import { useEffect, useRef, useState } from 'react';
import { harbour } from '@orc/pint';
import { buzz } from '../../party/sound.ts';
import { BoatFor } from '../art.tsx';
import { noise, everybody } from '../noises.ts';
import { rivals, useRoom, useTicking, type RoundOf } from '../room.ts';

// Taking Back Control. The next boat's a card, and it goes where you send it: in, back out, or to the airport. The phone
// works out whether that was right by itself, so it doesn't have to wait to be told.

type Way = 'in' | 'out' | 'rwanda';
const HULL: Record<harbour.Hull, string> = { red: 'Red boat', blue: 'Blue boat', green: 'Green boat' };
const CARGO: Record<harbour.Cargo, string> = { cheese: 'cheese', sausages: 'sausages', wine: 'wine', fish: 'fish', flamingo: 'flamingos', goose: 'geese', pie: 'pies' };
const FAR = 90;

export function Harbour() {
  const room = useRoom();
  const { view, now, play, aloud } = room;
  const { play: v } = view.round as RoundOf<'harbour'>;
  useTicking(100);
  const t = now();
  /** The ones he's dealt with, that the room might not have heard about. */
  const [sent, setSent] = useState<string[]>([]);
  const key = (b: harbour.Boat) => `${b.id}${b.back ? 'b' : ''}`;
  const queue = v.queue.filter((b) => !sent.includes(key(b)));
  const b = queue[0];
  const [said, setSaid] = useState<{ id: number; right: boolean | null; text: string; to: Way } | null>(null);
  const count = useRef(0);
  const stamp = (to: Way) => {
    const at = now();
    if (!b || at < v.from || at > v.ends) return false;
    setSent((all) => [...all.slice(-20), key(b)]);
    play({ t: 'stamp', id: b.id, to });
    // The same sums the room's about to do.
    const { in: yes, rule } = harbour.verdict(v.rules, b, at);
    const right = to === 'rwanda' ? null : b.whose === 'barry' && to === 'in' && v.home[b.id] ? null : yes === (to === 'in');
    const text =
      to === 'rwanda'
        ? b.back
          ? 'Another £58 million. It’s in a hotel now.'
          : '£58 million. Flight cancelled.'
        : b.whose === 'barry'
          ? to === 'out'
            ? 'THAT WAS ME BOAT!'
            : right === null
              ? 'He’s already got one.'
              : 'ME BOAT! ME LOVELY BOAT!'
          : b.whose === 'bote'
            ? right
              ? 'It’s Skagrot. He’s furious.'
              : 'That was Skagrot. He’s in the country now.'
            : right
              ? 'Quite right.'
              : (rule?.text ?? 'Wrong.');
    setSaid({ id: ++count.current, right, text, to });
    noise(right === false ? 'wrong' : 'stamp', right === false ? 0.7 : 0.8);
    if (right === false) buzz([60, 40, 60]);
    if (b.whose === 'barry' && to === 'in' && right) everybody('barry/cheer-4', aloud);
    if (b.whose === 'bote') everybody('pint/barry-skagrot', true, 0.9);
    return true;
  };
  useEffect(() => {
    if (!said) return;
    const x = setTimeout(() => setSaid(null), 1_500);
    return () => clearTimeout(x);
  }, [said]);

  const wall = harbour.wall(v.rules, t);
  const newest = Math.max(...wall.map((r) => r.at));
  const heard = useRef(newest);
  useEffect(() => {
    if (newest <= heard.current) return;
    heard.current = newest;
    noise('ding', 0.7);
    buzz(30);
  }, [newest]);
  const home = Object.values(v.home).at(-1);

  return (
    <div className="harbour">
      <ol className="wall" aria-label="The regulations. Whichever’s newest wins.">
        {wall.map((r, i) => (
          <li key={r.id} className={`${r.in ? 'yes' : 'no'}${t - r.at < 1_600 ? ' new' : ''}${r.by ? ' his' : ''}`}>
            <b aria-hidden="true">{r.in ? 'IN' : 'OUT'}</b>
            <span>
              {r.text}
              {r.by && <small>{room.nameOf(r.by)} passed that</small>}
            </span>
            {i === 0 && wall.length > 1 && <em>newest</em>}
          </li>
        ))}
      </ol>
      <div className="quay">
        {queue[1] && (
          <div className="boat-card next" key={`n${key(queue[1])}`} aria-hidden="true">
            <Boat b={queue[1]} />
          </div>
        )}
        {b ? <Card key={key(b)} b={b} go={stamp} /> : <p className="hang">The sea’s empty. That’s sovereignty.</p>}
        {said && (
          <p key={`said${said.id}`} className={`ruling ${said.right === null ? 'meh' : said.right ? 'good' : 'bad'}`} role="status">
            {said.text}
          </p>
        )}
      </div>
      <div className="lawmaking">
        {v.laws > 0 ? (
          rivals(view).map((id) => (
            <button key={id} type="button" className="fire" onClick={() => { noise('stamp'); play({ t: 'law', on: id }); }}>
              Pass a law on {room.nameOf(id)}
            </button>
          ))
        ) : (
          <span className="pips" aria-label={`${v.streak} of ${harbour.STREAK} for a law of your own`}>
            {Array.from({ length: harbour.STREAK }, (_, i) => (
              <i key={i} className={i < v.streak ? 'on' : ''} />
            ))}
            <small>{home ? `${home === view.me ? 'You’ve' : `${room.nameOf(home)}’s`} got Barry’s boat` : 'for a law of your own'}</small>
          </span>
        )}
      </div>
      <div className="ways">
        <button type="button" className="out" onClick={() => stamp('out')}>
          Send it back
        </button>
        <button type="button" className="rwanda" onClick={() => stamp('rwanda')}>
          Rwanda
          <small>{v.millions > 0 ? `£${v.millions}m so far` : '£58m a go'}</small>
        </button>
        <button type="button" className="in" onClick={() => stamp('in')}>
          Let it in
        </button>
      </div>
    </div>
  );
}

const Boat = ({ b }: { b: harbour.Boat }) => (
  <>
    <BoatFor cargo={b.cargo} hull={b.hull} form={b.form} {...(b.whose ? { whose: b.whose } : {})} />
    <p>
      {b.whose === 'barry' ? (
        <>
          <b>“That’s mine!”</b> Barry, crying
        </>
      ) : b.whose === 'bote' ? (
        <>
          <b>“I’M BARRY.”</b> A man with tusks
        </>
      ) : (
        <>
          <b>
            {HULL[b.hull]}, {CARGO[b.cargo]}
          </b>
          {b.back ? 'It’s back, with a lawyer' : b.form ? 'Has a Form 27B' : 'No form'}
        </>
      )}
    </p>
  </>
);

/** It's under his thumb, and then it's gone wherever it was going. */
function Card({ b, go }: { b: harbour.Boat; go: (to: Way) => boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; at: number } | null>(null);
  const [leans, setLeans] = useState<Way | null>(null);
  const lean = (dx: number, dy: number, far = 34): Way | null => (dy < -far && -dy > Math.abs(dx) ? 'rwanda' : dx > far ? 'in' : dx < -far ? 'out' : null);
  const turned = () => (el.current?.closest('[data-flip]') ? -1 : 1);
  const back = () => {
    drag.current = null;
    setLeans(null);
    if (!el.current) return;
    el.current.style.transition = 'transform .18s cubic-bezier(.2,.9,.3,1.2)';
    el.current.style.transform = '';
  };
  return (
    <div
      ref={el}
      className={`boat-card${leans ? ` leans ${leans}` : ''}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, y: e.clientY, at: e.timeStamp };
        e.currentTarget.style.transition = 'none';
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const [dx, dy] = [(e.clientX - d.x) * turned(), (e.clientY - d.y) * turned()];
        e.currentTarget.style.transform = `translate(${dx}px,${Math.min(20, dy)}px) rotate(${dx * 0.06}deg)`;
        const l = lean(dx, dy);
        if (l !== leans) setLeans(l);
      }}
      onPointerCancel={back}
      onPointerUp={(e) => {
        const d = drag.current;
        if (!d) return;
        const [dx, dy] = [(e.clientX - d.x) * turned(), (e.clientY - d.y) * turned()];
        const quick = Math.hypot(dx, dy) / Math.max(1, e.timeStamp - d.at) > 0.45;
        const to = lean(dx, dy, quick ? 24 : FAR);
        if (!to) return back();
        drag.current = null;
        // It's not started yet, or it's finished.
        if (!go(to)) back();
      }}
    >
      <Boat b={b} />
      {leans && <strong className={`going ${leans}`}>{leans === 'in' ? 'IN' : leans === 'out' ? 'OUT' : 'RWANDA'}</strong>}
    </div>
  );
}
