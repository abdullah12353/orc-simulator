import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { Playable } from '@orc/goose';
import { CardFace, Chip, Turnip } from './cards.tsx';
import { TableTop, type Doing, type Sat } from './TableTop.tsx';
import { CARDS } from './words.ts';

// How it works, in pictures (#95). The last game was explained in words, and nobody read them. Each picture's the real
// table doing the real thing, once, and then it stops and waits for you.

const SAT: Sat[] = [
  { id: 'you', name: 'You', orc: 'krug', you: true },
  { id: 'baz', name: 'Baz', orc: 'mudgut' },
  { id: 'tom', name: 'Tom', orc: 'snarlbottom' },
  { id: 'gaz', name: 'Gaz', orc: 'skagrot' },
];
const PLAYABLE: Playable[] = ['listen', 'peek', 'swap', 'pass'];

interface Page {
  title: string;
  text: string;
  /** `n` is how far through it is: one more every so often, up to `steps`. */
  picture: (n: number) => ReactNode;
  steps: number;
}
const listen = (n: number): Doing => ({ t: 'listen', on: ['baz', 'gaz'], honk: n > 1 ? true : null });

const PAGES: Page[] = [
  {
    title: 'Everybody gets a secret card',
    text: 'One of them’s the goose. Only whoever’s holding it knows.',
    steps: 1,
    picture: (n) => (
      <TableTop sat={SAT} goose={n > 0 ? 'tom' : null} className="dealing">
        {n > 0 && <b>Tom’s saying nothing</b>}
      </TableTop>
    ),
  },
  {
    title: 'On your go, play a card',
    text: 'You get a second card. Pick one of the two, do what it says, and keep the other.',
    steps: 1,
    picture: (n) => (
      <div className={`choose${n > 0 ? ' chosen-one' : ''}`}>
        <CardFace card="listen" />
        <CardFace card="swap" />
      </div>
    ),
  },
  {
    title: 'There are only four to play',
    text: 'The goose can’t be played. You’re stuck with it until somebody takes it off you.',
    steps: 0,
    picture: () => <CardList cards={PLAYABLE} />,
  },
  {
    title: 'A honk’s a clue',
    text: 'You listened to Baz and Gaz. A honk means one of them’s got the goose. A burp means neither has.',
    steps: 2,
    picture: (n) => (
      <TableTop sat={SAT} going="you" doing={n > 0 ? listen(n) : null}>
        {n > 1 && <strong>Honk!</strong>}
      </TableTop>
    ),
  },
  {
    title: 'But it won’t sit still',
    text: 'It moves when cards are swapped or passed on. Everyone sees that there’s been a swap, but not who with.',
    steps: 3,
    picture: (n) => (
      <TableTop sat={SAT} goose={n > 1 ? 'tom' : 'baz'} doing={n === 1 ? { t: 'pass' } : null}>
        {n > 0 && <b>{n === 1 ? 'Everybody pass' : 'Now Tom’s got it'}</b>}
      </TableTop>
    ),
  },
  {
    title: 'Then the bell goes',
    text: 'You never know when. Everybody points at who they think’s got it.',
    steps: 0,
    picture: () => (
      <div className="prizes">
        <p>
          <Turnip /> <span>if you point at the goose</span>
        </p>
        <p>
          <Turnip />
          <Turnip />
          <Turnip /> <span>if you’ve got it, one for everybody you fooled</span>
        </p>
        <p>
          <b>Most turnips wins. Fewest goes in the moat.</b>
        </p>
      </div>
    ),
  },
];
const STEP_MS = 1_500;

export function CardList({ cards }: { cards: readonly (keyof typeof CARDS)[] }) {
  return (
    <dl className="card-list">
      {cards.map((c) => (
        <div key={c}>
          <Chip card={c} />
          <dt>{CARDS[c].name}</dt>
          <dd>{CARDS[c].does}</dd>
        </div>
      ))}
    </dl>
  );
}

function Picture({ page, on }: { page: Page; on: boolean }) {
  const [n, setN] = useState(0);
  const [again, setAgain] = useState(0);
  // Off the page: put it back to the start, for the next time.
  const [was, setWas] = useState(on);
  if (was !== on) {
    setWas(on);
    setN(0);
  }
  useEffect(() => {
    if (!on || n >= page.steps) return;
    const t = setTimeout(() => setN(n + 1), n === 0 ? 1_100 : STEP_MS);
    return () => clearTimeout(t);
  }, [on, n, page]);
  return (
    <div className="picture">
      <div key={again}>{page.picture(n)}</div>
      {page.steps > 0 && (
        <button type="button" className="again" aria-label="Show me again" style={{ visibility: n >= page.steps ? 'visible' : 'hidden' }} onClick={() => (setN(0), setAgain(again + 1))}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 8a8 8 0 1 0 1 5M20 3v5.5h-5.5" />
          </svg>
        </button>
      )}
    </div>
  );
}

/** The whole game, for somebody who's only going to read one thing. */
export const InShort = () => (
  <ol className="in-short">
    <li>
      Everybody’s got a secret card. <b>One of them’s the goose.</b>
    </li>
    <li>
      On your go, <b>play a card</b>. It’ll help you find the goose, or move it on.
    </li>
    <li>
      When the bell goes, everybody <b>points at who they think’s got it</b>.
    </li>
    <li>
      Get it right and you win <b>a turnip</b>. If you had it, you win one for everybody you fooled.
    </li>
  </ol>
);

/** Swipe it, or use the buttons. It stops at both ends. */
export function Guide() {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const last = PAGES.length - 1;
  useEffect(() => {
    const el = track.current!;
    // Whichever one's mostly on the screen. It only ever goes by where it's been scrolled to, so it can't get out of step.
    const seen = new IntersectionObserver((all) => all.forEach((e) => e.isIntersecting && setAt([...el.children].indexOf(e.target))), { root: el, threshold: 0.6 });
    for (const page of el.children) seen.observe(page);
    return () => seen.disconnect();
  }, []);
  const go = (to: number) => {
    const el = track.current!;
    const page = el.children[Math.min(last, Math.max(0, to))] as HTMLElement;
    el.scrollTo({ left: page.offsetLeft - el.offsetLeft });
  };
  return (
    <section className="guide" aria-roledescription="carousel" aria-label="How it works, in pictures">
      <div className="track" ref={track} role="group" aria-label="Pictures" tabIndex={0}>
        {PAGES.map((page, i) => (
          <div key={page.title} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${PAGES.length}`}>
            <Picture page={page} on={i === at} />
            <h3>{page.title}</h3>
            <p>{page.text}</p>
          </div>
        ))}
      </div>
      <p className="sr" role="status">
        {at > 0 && `${at + 1} of ${PAGES.length}`}
      </p>
      <nav aria-label="Pictures">
        <button type="button" aria-disabled={at === 0} onClick={() => go(at - 1)}>
          Back
        </button>
        <span>
          {PAGES.map((page, i) => (
            <button key={page.title} type="button" className="dot" aria-label={`Picture ${i + 1}`} aria-current={i === at || undefined} onClick={() => go(i)} />
          ))}
        </span>
        <button type="button" className="on" aria-disabled={at === last} onClick={() => go(at + 1)}>
          Next
        </button>
      </nav>
    </section>
  );
}

/** Something to look at without leaving where you are. */
export function Popup({ label, title, className = 'link', children }: { label: string; title: string; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <button type="button" className={className} onClick={() => (setOpen(true), box.current!.showModal())}>
        {label}
      </button>
      <dialog ref={box} className="popup" aria-labelledby={id} onClose={() => setOpen(false)} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div>
          <h1 id={id}>{title}</h1>
          {open && children}
          <form method="dialog">
            <button className="main">Got it</button>
          </form>
        </div>
      </dialog>
    </>
  );
}
