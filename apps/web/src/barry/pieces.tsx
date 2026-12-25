import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { orcName } from '@orc/party';
import { words, type PlaceId, type PlayerId, type View } from '@orc/barry';
import { Face } from '../party/pieces.tsx';
import { playClip, wakeSound } from '../party/sound.ts';
import { COUNT_MS, fileOf, recorded, TAPPED } from './score.ts';

// What the pub's screens are built out of (#89): Barry in his frame, Susan's notebook, the beer mat with his advice
// on it, how close she's got, and the clocks. Whatever game one already has (../party/pieces.tsx), it uses as it is.

export const mateOf = (view: View, id: PlayerId | null | undefined): string => view.players.find((p) => p.id === id)?.name ?? 'somebody';

/** Roughly how many ems wide a word comes out in the poster type. */
const wide = (word: string): number => [...word].reduce((n, c) => n + (c === '…' ? 0.85 : /[mw]/i.test(c) ? 0.72 : /[^\p{L}\d]|i/iu.test(c) ? 0.28 : 0.49), 0);
/** For the poster type: how wide its longest word is, so it's never bigger than the phone. */
export const fits = (text: string): CSSProperties => ({ '--wide': Math.max(...text.split(/\s+/).map(wide)).toFixed(2) }) as CSSProperties;

/** Something shouted, or a noise. It's as big as it'll go without a word breaking in half. */
export const Shout = ({ as: Tag = 'p', className = '', children }: { as?: 'p' | 'h1'; className?: string; children: string }) => (
  <Tag className={`shout ${className}`} style={fits(children)}>
    {children}
  </Tag>
);

// ---- clocks

/** How many of these times have gone by on this phone. It only ever goes up: the room's clock is only nearly right. */
export function usePassed(times: readonly number[]): number {
  const count = () => times.filter((t) => Date.now() >= t).length;
  const [passed, setPassed] = useState(count);
  const key = times.join();
  useEffect(() => {
    const look = () => setPassed((n) => Math.max(n, count()));
    look();
    const timers = times.filter((t) => t > Date.now()).map((t) => setTimeout(look, t - Date.now() + 5));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return passed;
}

/** 3, 2, 1 before `go`. Null until it starts, and nought once it's gone. */
export function useCount(go: number): number | null {
  const passed = usePassed([3, 2, 1, 0].map((n) => go - n * COUNT_MS));
  return passed === 0 ? null : 4 - passed;
}
export const Count = ({ n }: { n: number | null }) => (
  <p className="count" aria-hidden="true">
    {n !== null && <b key={n}>{n}</b>}
  </p>
);

/** How long he's got left. It burns down, and it only says a number when there's not many left. */
export function Fuse({ view, skew }: { view: View; skew: number }) {
  const { deadline, movedAt } = view;
  const left = () => (deadline === null ? 0 : Math.max(0, deadline + skew - Date.now()));
  const [ms, setMs] = useState(left);
  useEffect(() => {
    if (deadline === null) return;
    setMs(left());
    const t = setInterval(() => setMs(left()), 200);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadline]);
  if (deadline === null) return null;
  const s = Math.ceil(ms / 1000);
  return (
    <div className={`burning${s <= 5 ? ' last' : ''}`} role="timer" aria-label={`${s} seconds`}>
      <span className="fuse" style={{ '--left': Math.min(1, ms / Math.max(1, deadline - movedAt)) } as CSSProperties} />
      <b aria-hidden="true">{s}</b>
    </div>
  );
}

// ---- Barry

/** The drawing of him (#91). It's made from a photo of a real man and this repo's public, so it isn't in here:
 *  `npm run provision` and `npm run barry` put it on the page. */
export const CARTOON = import.meta.env.VITE_BARRY_CARTOON as string | undefined;

/** The host's picture of him (./picture.ts), just as it came. Until there's one he's drawn, and failing that it's him
 *  from behind, which is how most people see him. */
const Him = ({ picture }: { picture: string | null }) =>
  picture ? <img src={picture} alt="Barry" /> : CARTOON ? <img src={CARTOON} alt="Barry" width={720} height={720} /> : <BackOfHisHead />;

/** He's behind the bar, and he's got the best frame in the pub. */
export const Frame = ({ picture, className = '', caption }: { picture: string | null; className?: string; caption?: ReactNode }) => (
  <figure className={`frame ${className}`}>
    <span>
      <Him picture={picture} />
    </span>
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
);

/** The brass plate under him, for when there's another year on it. */
export const Plaque = ({ years, flips }: { years: number; flips: boolean }) => (
  <p className="plaque" aria-label={`Barry’s been out for ${years} years`}>
    <span>Been out for</span>
    <strong className={flips ? 'flips' : ''}>
      {flips && <i aria-hidden="true">{years - 1}</i>}
      <b>{years}</b>
    </strong>
    <span>years</span>
  </p>
);

/** Tap him and he'll say something, which is also how you find out your phone's on silent. */
export function TapHim({ picture, caption }: { picture: string | null; caption: ReactNode }) {
  const next = useRef(0);
  return (
    <button
      type="button"
      className="tap-him"
      aria-label="Barry. Tap him to check your sound"
      onClick={() => {
        wakeSound();
        const clip = TAPPED[next.current++ % TAPPED.length]!;
        // A phone that's only just been woken takes a moment.
        setTimeout(() => void playClip(fileOf(clip)), 150);
      }}
    >
      <Frame picture={picture} caption={caption} />
    </button>
  );
}

/** Something he's shouted from the bar. */
export const FromTheBar = ({ picture, children }: { picture: string | null; children: ReactNode }) => (
  <div className="from-the-bar">
    <Frame picture={picture} />
    <p>
      <small>Barry, from the bar</small>“{children}”
    </p>
  </div>
);

export const BackOfHisHead = () => (
  <svg viewBox="0 0 200 240" role="img" aria-label="The back of Barry’s head">
    <path fill="#24452f" d="M0 0h200v240H0z" />
    <path stroke="#1b3524" strokeWidth="6" d="M20 0v240M60 0v240M100 0v240M140 0v240M180 0v240" />
    <g stroke="#1d1a16" strokeWidth="3">
      <circle cx="38" cy="40" r="28" fill="#1d1a16" />
      <circle cx="38" cy="40" r="21" fill="#efe7d3" />
      <circle cx="38" cy="40" r="12" fill="#a81e14" />
      <circle cx="38" cy="40" r="4" fill="#efe7d3" />
      <path fill="none" d="M38 40 58 22M54 18l8-2-1 8" />
    </g>
    <g stroke="#1d1a16" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <path fill="#e9e2d0" d="M8 244C10 194 40 172 74 164h52c34 8 64 30 66 80z" />
      <path fill="#d58f72" d="M74 124h52v42c-14 12-38 12-52 0z" />
      <path fill="#d58f72" d="M52 88c-8-6-16 0-15 11s9 19 17 15zM148 88c8-6 16 0 15 11s-9 19-17 15z" />
      <path fill="#d58f72" d="M100 34c30 0 49 24 49 56 0 34-20 58-49 58S51 124 51 90c0-32 19-56 49-56z" />
      <path fill="#8d877a" d="M51 84c6 22 20 30 49 30s43-8 49-30c4 36-16 64-49 64S47 120 51 84z" />
      <path fill="none" d="M80 152c12 6 28 6 40 0M78 162c14 7 30 7 44 0" />
      <path fill="#c9bfa6" d="M66 166c20 14 48 14 68 0l8 12c-26 18-58 18-84 0z" />
      <path fill="#e9e2d0" d="M168 244c-6-30-4-52 6-74l20 8c2 24 2 44-2 66z" />
      <path fill="#d98a1f" d="M160 106h34l-4 62h-26z" />
      <path fill="#fff6e6" d="M156 104c-3-12 8-17 14-12 5-7 17-6 18 2 8-2 12 8 7 14-12 5-28 5-39-4z" />
      <path fill="#d58f72" d="M158 134c10-4 24-4 34 1l2 26c-12 7-24 7-34 1z" />
      <path fill="none" d="M160 143h32M161 152h31" />
    </g>
    <path fill="#fff6e6" opacity=".45" d="M74 56c8-9 20-12 30-10-12 3-20 9-25 18z" />
  </svg>
);

// ---- Susan

/** She's never seen, and never heard. It's her notebook. */
export const Notebook = ({ hello, children, className = '' }: { hello?: string | null; children: ReactNode; className?: string }) => (
  <blockquote className={`notebook ${className}`}>
    <cite>Susan</cite>
    {hello && <p className="hello">{hello}</p>}
    <p>{children}</p>
  </blockquote>
);

const ICONS: Record<PlaceId | 'home', ReactNode> = {
  home: <path d="M3 11.5 12 4l9 7.5M5 10v10.5h14V10M10 20.500v-6h4v6" />,
  coat: <path d="M8.500 3 12 6l3.500-3L21 8.500l-3 3V21H6v-9.500l-3-3zM12 6v15M8.500 15h1M14.500 15h1" />,
  car: <path d="M3 16.500V12l3-1 2.300-4.500h7.400L18 11l3 1v4.500zM6 11h12M7 14.300h.010M17 14.300h.010M5.500 16.500V19h2v-2.500M16.500 16.500V19h2v-2.500" />,
  lights: <path d="M8 2.500h8V17H8zM12 17v5M12 5.500v.010M12 9.700v.010M12 13.900v.010" />,
  park: <path d="M4 3.500h16v17H4zM10 17V7.500h3a3 3 0 0 1 0 6h-3" />,
  door: <path d="M6 21V3h12v18M3.500 21h17M14.800 12v.010" />,
};
const placeName = (id: PlaceId | 'home'): string => (id === 'home' ? 'At home' : words.PLACES[id].at);
const Place = ({ id }: { id: PlaceId | 'home' }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {ICONS[id]}
  </svg>
);

/** She's just got a bit closer, and she's told you. */
export const Nearer = ({ view, children }: { view: View; children: ReactNode }) => (
  <div className="nearer">
    <Place id={view.steps[Math.min(view.closer, view.steps.length) - 1] ?? 'home'} />
    <Notebook className="small">{children}</Notebook>
  </div>
);

/** How close she's got. */
export function Strip({ view, closer }: { view: View; closer: number }) {
  const stops: (PlaceId | 'home')[] = ['home', ...view.steps];
  const here = Math.min(closer, view.steps.length);
  return (
    <div className="strip">
      <ol aria-label={`Susan’s ${placeName(stops[here]!).toLowerCase()}. ${view.steps.length - here} more and she’s here.`}>
        {stops.map((id, i) => (
          <li key={id} className={i < here ? 'past' : i === here ? 'here' : ''}>
            <Place id={id} />
          </li>
        ))}
      </ol>
      <p>
        <b>Susan</b>
        {placeName(stops[here]!)}
      </p>
    </div>
  );
}

// ---- the table

/** Somebody at the table. If he's being Barry tonight, he looks like Barry. */
export function Mug({ view, id, barry, className = '', style, children }: { view: View; id: PlayerId; barry?: { picture: string | null }; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const p = view.players.find((x) => x.id === id);
  return (
    <span className={`mug${id === view.me ? ' you' : ''}${p?.away ? ' asleep' : ''} ${className}`} style={style}>
      {barry ? (
        <span className="face as-barry">
          <Him picture={barry.picture} />
        </span>
      ) : (
        <Face orc={p?.orc ?? ''} />
      )}
      <b>{p?.name ?? '?'}</b>
      {children}
    </span>
  );
}

export const Mugs = ({ view, ids, className = '' }: { view: View; ids: readonly PlayerId[]; className?: string }) => (
  <div className={`mugs ${className}`}>
    {ids.map((id, i) => (
      <Mug key={id} view={view} id={id} style={{ '--i': i } as CSSProperties} />
    ))}
  </div>
);

/** Whoever she's talking to, big, with the phone to his ear. */
export const OnThePhone = ({ view, id, as, picture }: { view: View; id: PlayerId; as?: string | null; picture: string | null }) => (
  <div className="on-the-phone">
    <Mug view={view} id={id} {...(as === 'Barry' ? { barry: { picture } } : {})} />
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M8 20C18 6 46 6 56 20c3 5 2 12-3 13l-9 1c-4 0-5-3-5-7 0-3-14-3-14 0 0 4-1 7-5 7l-9-1c-5-1-6-8-3-13z" />
    </svg>
    {as && <small>being {as}</small>}
  </div>
);

export const orcOf = (view: View, id: PlayerId): string => orcName(view.players.find((p) => p.id === id)?.orc ?? '');

/** Barry's advice, on the only thing he had to write on. Anything he's quoting is in quotes inside his own. */
export const Mat = ({ says, rule }: { says: string; rule: string }) => (
  <div className="mat">
    <small>Barry says</small>
    <q>{says.replaceAll('“', '‘').replaceAll('”', '’')}</q>
    <b>{rule}</b>
  </div>
);

/** What everybody's holding whoever's on the phone to. The advice was for whoever picked it up, so "Barry" doesn't have to. */
export const Rules = ({ view, whose }: { view: View; whose: string }) => (
  <>
    {view.tip && !view.as && (
      <p className="rule-of-his">
        <b>{whose}</b> {view.tip.rule}
      </p>
    )}
    {view.twist?.house && (
      <p className="rule-of-his">
        <b>House rule</b> {view.twist.house}
      </p>
    )}
  </>
);

// ---- between one part and the next

export interface Card {
  title: string;
  under: string;
  mood: 'paper' | 'red' | 'ink';
}
const CARD_MS = 1_700;

/** A title card over the top of the next part, on every phone at once. A tap gets rid of it. */
export function Curtain({ place, card: next }: { place: string; card: Card | null }) {
  const [card, setCard] = useState<Card | null>(null);
  // While it's rendering, not after: the screen underneath mustn't show first.
  const [shown, setShown] = useState(place);
  if (shown !== place) {
    setShown(place);
    setCard(next);
  }
  useEffect(() => {
    if (!card) return;
    const t = setTimeout(() => setCard(null), CARD_MS);
    return () => clearTimeout(t);
  }, [card]);
  if (!card) return null;
  return (
    <div className={`curtain ${card.mood}`} role="status" onClick={() => setCard(null)}>
      <strong style={fits(card.title)}>{card.title}</strong>
      <span>{card.under}</span>
    </div>
  );
}

/** Whether somebody's phone will say Barry's line, or somebody's got to. */
export const saysItself = (view: View, clip: string): boolean => view.speaker !== null && recorded(clip);
