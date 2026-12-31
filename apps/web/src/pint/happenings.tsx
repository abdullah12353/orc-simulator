import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { words, type nonsense, type PlayerId, type View } from '@orc/pint';
import { Face } from '../party/pieces.tsx';
import { buzz, honk } from '../party/sound.ts';
import { Barry, Boris, Goose, Nigel, Rishi, SusansShadow } from './art.tsx';
import { allShout, everybody, noise, speak } from './noises.ts';
import { useRoom, useTicking } from './room.ts';

// The things that go wrong with the pub in the middle of a round (@orc/pint's nonsense.ts decides which, and when). Every
// one of them does something to the game, and none of them's just somebody talking, apart from Barry, who always is.

type Happening = nonsense.Happening;
type Kind = nonsense.Kind;

export const whatsOn = (view: View, now: number): Happening[] => view.happenings.filter((h) => h.at <= now && now < h.at + h.ms);
export const isOn = (on: Happening[], kind: Kind): boolean => on.some((h) => h.kind === kind);

/** What he's called while Skagrot's in charge. */
export function aliasOf(view: View, now: number, id: PlayerId | null): string | null {
  const h = whatsOn(view, now).find((x) => x.kind === 'pm');
  const seat = view.players.findIndex((p) => p.id === id);
  return h && seat >= 0 ? words.RENAMED[(h.seed + seat * 2) % words.RENAMED.length]! : null;
}

/** Everything that's going on, over the top of the game. */
export function Happenings() {
  const { view, now, aloud } = useRoom();
  useTicking(80);
  const t = now();
  const on = whatsOn(view, t);
  // One that's been going a while when he gets here doesn't start again.
  const begun = useRef(new Set(view.happenings.filter((h) => h.at < t - 1_000).map((h) => h.id)));
  useEffect(() => {
    for (const h of on) {
      if (begun.current.has(h.id)) continue;
      begun.current.add(h.id);
      arrive(h, aloud);
    }
  });
  return (
    <>
      {on.map((h) => (
        <One key={h.id} h={h} />
      ))}
      {view.happenings.map((h) => (
        <After key={h.id} h={h} />
      ))}
    </>
  );
}

/** What it sounds like. */
function arrive(h: Happening, aloud: boolean): void {
  switch (h.kind) {
    case 'susan':
      everybody('barry/knock', aloud);
      if (h.said) setTimeout(() => speak(h.said!, aloud), 500);
      buzz([80, 60, 80]);
      break;
    case 'barry':
      everybody('pint/fuse', aloud, 0.6);
      break;
    case 'wall':
      everybody('party/crash', aloud);
      setTimeout(() => everybody('party/skagrot-heckle-2', aloud), 700);
      buzz(200);
      break;
    case 'dark':
      everybody('party/bang', aloud);
      break;
    case 'pm':
      everybody('party/horn', aloud);
      break;
    case 'door':
      everybody('pint/whirl', aloud);
      break;
    case 'slides':
      everybody('pint/click', aloud);
      break;
    case 'border':
      everybody('pint/stamp', aloud);
      break;
    case 'goose':
    case 'geese':
      if (aloud) honk();
      break;
    case 'clock':
      everybody('party/chew', aloud);
      setTimeout(() => everybody('party/burp', aloud), 1_100);
      break;
    case 'brussels':
      everybody('barry/brussels', aloud);
      break;
    case 'wisdom':
      if (h.said) speak(h.said, aloud);
      break;
  }
}

function One({ h }: { h: Happening }) {
  switch (h.kind) {
    case 'susan':
      return <Susan h={h} />;
    case 'barry':
      return <ShoutForHim h={h} />;
    case 'wall':
      return (
        <Banner h={h} face="skagrot" title="Skagrot didn’t use the door">
          The pub’s upside down.
        </Banner>
      );
    case 'dark':
      return <Dark h={h} />;
    case 'pm':
      return (
        <Banner h={h} face="skagrot" title="PRIME MINISTER SKAGROT">
          “YOU’RE ALL CALLED KEITH. Some of you, other things.”
        </Banner>
      );
    case 'door':
      return (
        <>
          <div className="boris-goes-round" aria-hidden="true">
            <Boris />
          </div>
          <Banner h={h} title="Boris is stuck in the revolving door">It’s taking the pub with it.</Banner>
        </>
      );
    case 'slides':
      return <Slides h={h} />;
    case 'border':
      return <Border h={h} />;
    case 'goose':
      return <Honker h={h} n={0} />;
    case 'geese':
      return (
        <>
          <Honker h={h} n={0} />
          <Honker h={h} n={1} />
          <Honker h={h} n={2} />
        </>
      );
    case 'brussels':
      return <Brussels h={h} />;
    case 'wisdom':
      return h.said ? <Wisdom said={h.said} /> : null;
    default:
      return null;
  }
}

/** Says what's happened, and then gets out of the way, though it's still happening. */
const BANNER_MS = 3_200;
function Banner({ h, face, title, children }: { h: Happening; face?: string; title: string; children: string }) {
  const { now } = useRoom();
  if (now() > h.at + BANNER_MS) return null;
  return (
    <div className="banner" role="status">
      {face && <Face orc={face} />}
      <p>
        <b>{title}</b>
        {children}
      </p>
    </div>
  );
}

const Wisdom = ({ said }: { said: words.Said }) => (
  <div className="wisdom" role="status">
    <span className="head">{said.who === 'barry' ? <Barry mood="proud" /> : <Face orc={said.who} />}</span>
    <p>{said.line}</p>
  </div>
);

/** Long enough to get a thumb off the glass. */
const LET_GO_MS = 650;
const CAUGHT_MS = 1_800;

/** She's at the window. Whoever moves, she's seen. */
function Susan({ h }: { h: Happening }) {
  const { act, now, view } = useRoom();
  const [seen, setSeen] = useState(false);
  const told = useRef(false);
  useEffect(() => {
    let moved = 0;
    const caught = () => {
      if (told.current || now() < h.at + LET_GO_MS) return;
      told.current = true;
      setSeen(true);
      noise('wrong');
      buzz([200, 80, 200]);
      act({ t: 'happening', at: view.at, id: h.id, what: 'caught' });
    };
    const move = (e: PointerEvent) => {
      if (e.buttons === 0 || now() < h.at + LET_GO_MS) return;
      moved += Math.abs(e.movementX) + Math.abs(e.movementY);
      if (moved > 24) caught();
    };
    addEventListener('pointerdown', caught, true);
    addEventListener('pointermove', move, true);
    return () => {
      removeEventListener('pointerdown', caught, true);
      removeEventListener('pointermove', move, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className={`susan${seen ? ' seen' : ''}`} role="alert">
      <div className="pane">
        <SusansShadow />
        <i className="net" />
      </div>
      <strong>{seen ? 'She saw you' : 'Nobody move'}</strong>
      <div className="his-face">
        <Barry mood="panic" />
        <p>{h.said?.line}</p>
      </div>
    </div>
  );
}

/** The bit that comes after: a penalty, or a face full of Barry. */
function After({ h }: { h: Happening }) {
  const { view, now, nameOf, aloud } = useRoom();
  const t = now();
  const ended = h.at + h.ms;
  const over = useRef(t > ended + 200);
  useEffect(() => {
    if (h.kind !== 'susan' || over.current || t < ended) return;
    over.current = true;
    if (h.after) speak(h.after, aloud);
  });
  // How long ago somebody won it, by this phone. The room only says who.
  const wonAt = useRef<number | null>(null);
  const winner = h.won[0];
  useEffect(() => {
    if (!winner || wonAt.current !== null) return;
    wonAt.current = now();
    if (h.kind === 'barry') allShout(aloud);
    if ((h.kind === 'goose' || h.kind === 'geese') && winner === view.me) noise('ding');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [winner]);
  if (h.kind === 'susan' && t >= ended) {
    if (h.caught.includes(view.me) && t < ended + CAUGHT_MS)
      return (
        <div className="punished" role="alert">
          <SusansShadow />
          <strong>You moved</strong>
          <p>Stand there and think about what you’ve done.</p>
        </div>
      );
    if (h.after && t < ended + words.sayingIt(h.after)) return <Wisdom said={h.after} />;
  }
  const since = wonAt.current === null ? (winner ? 0 : Infinity) : t - wonAt.current;
  if (h.kind === 'barry' && winner && since < 1_700)
    return winner === view.me ? (
      <p className="toast">You were first. He’s gone to see them about it.</p>
    ) : (
      <div className="faceful" role="alert">
        <Barry mood="shout" />
        <strong>WHAT? WHO WANTS ME?</strong>
        <small>{nameOf(winner)} shouted first</small>
      </div>
    );
  if ((h.kind === 'goose' || h.kind === 'geese') && winner && since < 1_900) return <p className="toast">{h.won.includes(view.me) ? 'You’ve got a turnip!' : `${nameOf(winner)}’s got a turnip.`}</p>;
  return null;
}

/** First one to shout gets everybody else a faceful of him. It's not in the way, so you have to want to. */
function ShoutForHim({ h }: { h: Happening }) {
  const { act, view } = useRoom();
  const [mine, setMine] = useState(false);
  if (h.won.length > 0) return null;
  return (
    <button
      type="button"
      className="shout-for-him"
      style={{ '--y': `${14 + (h.seed % 56)}%`, '--tilt': `${(h.seed % 13) - 6}deg` } as CSSProperties}
      disabled={mine}
      onPointerDown={(e) => {
        e.stopPropagation();
        setMine(true);
        buzz(60);
        act({ t: 'happening', at: view.at, id: h.id, what: 'won' });
      }}
    >
      BAAAAARRRYYY!
      <small>Shout it first</small>
    </button>
  );
}

/** Skagrot's headbutted the fruit machine. There's a torch, and it's wherever your thumb is. */
function Dark({ h }: { h: Happening }) {
  const night = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const el = night.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      el.style.setProperty('--x', `${e.clientX - box.left}px`);
      el.style.setProperty('--y', `${e.clientY - box.top}px`);
    };
    addEventListener('pointerdown', move, true);
    addEventListener('pointermove', move, true);
    return () => {
      removeEventListener('pointerdown', move, true);
      removeEventListener('pointermove', move, true);
    };
  }, []);
  return (
    <>
      <div className="dark" ref={night} aria-hidden="true" />
      <Banner h={h} face="skagrot" title="Skagrot’s headbutted the fruit machine">
        The lights went. The torch’s wherever your thumb is.
      </Banner>
    </>
  );
}

const DECK = [
  { title: 'Pub productivity', under: 'As you can see, it goes up. Then somebody opened the crisps.', bars: [3, 5, 7, 2] },
  { title: 'Sausage roll output', under: 'By 2030 every family will be shown one.', bars: [1, 1, 2, 9] },
  { title: 'Umbrella roadmap', under: 'Phase one: rain. Phase two: umbrella. We’re in phase one.', bars: [9, 9, 9, 0] },
  { title: 'My five pledges', under: 'Four of them are this slide.', bars: [5, 4, 3, 2] },
  { title: 'Moist: an update', under: 'The numbers are good. The room isn’t.', bars: [2, 6, 4, 8] },
] as const;

/** He's got a deck. Nobody's getting anywhere until it's been sat through, and the button won't keep still. */
function Slides({ h }: { h: Happening }) {
  const [n, setN] = useState(0);
  if (n >= 3) return null;
  const slide = DECK[(h.seed + n) % DECK.length]!;
  return (
    <div className="slides" role="dialog" aria-label="Rishi’s slides">
      <div className="slide" key={n}>
        <small>
          Slide {n + 1} of 3 <span>Confidential</span>
        </small>
        <h2>{slide.title}</h2>
        <div className="bars" aria-hidden="true">
          {slide.bars.map((b, i) => (
            <i key={i} style={{ height: `${8 + b * 10}%` }} />
          ))}
        </div>
        <p>{slide.under}</p>
      </div>
      <div className="presenter" aria-hidden="true">
        <Rishi />
      </div>
      <button
        type="button"
        className={`next-slide at-${(h.seed + n * 2) % 4}`}
        onClick={() => {
          noise('click');
          setN(n + 1);
        }}
      >
        {n === 2 ? 'Thank you, Rishi' : 'Next slide'}
      </button>
    </div>
  );
}

/** Nigel's smoking area is a country now, and you're in the wrong queue. Find him a blue one. */
function Border({ h }: { h: Happening }) {
  const [tries, setTries] = useState(0);
  const [through, setThrough] = useState(false);
  if (through) return null;
  const blue = (h.seed + tries * 5) % 6;
  return (
    <div className="border" role="dialog" aria-label="Nigel’s border">
      <div className="guard" aria-hidden="true">
        <Nigel />
      </div>
      <h2>The Smoking Area is a sovereign nation</h2>
      <p>{tries === 0 ? 'Show him a blue passport.' : ['That’s burgundy. Back of the queue.', 'Burgundy again! Who let you in?', 'He’s ringing his mate at the radio.'][(tries - 1) % 3]}</p>
      <div className="passports">
        {Array.from({ length: 6 }, (_, i) => (
          <button
            key={`${tries}.${i}`}
            type="button"
            className={i === blue ? 'blue' : ''}
            aria-label={i === blue ? 'A blue passport' : 'A burgundy passport'}
            onClick={() => {
              if (i === blue) {
                noise('stamp');
                setThrough(true);
              } else {
                noise('wrong');
                setTries(tries + 1);
              }
            }}
          >
            <i />
          </button>
        ))}
      </div>
    </div>
  );
}

/** She's got a turnip, and she's not stopping. */
function Honker({ h, n }: { h: Happening; n: number }) {
  const { act, view } = useRoom();
  const [had, setHad] = useState(false);
  const roll = Math.floor(h.seed / (n * 7 + 1));
  if (had || h.won.length > n) return null;
  return (
    <button
      type="button"
      className={`honker${(roll + n) % 2 ? ' back' : ''}`}
      style={{ '--y': `${18 + ((roll * 13 + n * 24) % 60)}%`, '--ms': `${h.ms - n * 500}ms`, '--wait': `${n * 350}ms` } as CSSProperties}
      aria-label="Grab the goose’s turnip"
      onPointerDown={(e) => {
        e.stopPropagation();
        setHad(true);
        buzz(40);
        noise('boing');
        act({ t: 'happening', at: view.at, id: h.id, what: 'won' });
      }}
    >
      <Goose />
    </button>
  );
}

/** He's rung them up to complain, and they've been very nice about it. */
function Brussels({ h }: { h: Happening }) {
  const { view, nameOf } = useRoom();
  const who = h.won[0];
  return (
    <div className="banner brussels" role="status">
      <Barry mood="shout" />
      <p>
        <b>Barry’s rung Brussels to complain</b>
        {who ? (who === view.me ? 'You’re losing, so they’ve sent you something. He’s livid.' : `They’ve sent ${nameOf(who)} compensation. He’s livid.`) : 'They’ve put him on hold. It’s Ode to Joy.'}
      </p>
    </div>
  );
}
