import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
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
    title: 'One of you’s got the goose',
    text: 'Everybody gets a secret card, and one of them’s the goose. If it’s yours, act normal.',
    steps: 1,
    picture: (n) => (
      <TableTop sat={SAT} goose={n > 0 ? 'tom' : null} className="dealing">
        {n > 0 && <b>Tom’s saying nothing</b>}
      </TableTop>
    ),
  },
  {
    title: 'On your go, tap a card',
    text: 'You get two, and 20 seconds to pick. Each one says what it does, so there’s nothing to learn.',
    steps: 1,
    picture: (n) => (
      <div className={`choose${n > 0 ? ' chosen-one' : ''}`}>
        <CardFace card="listen" />
        <CardFace card="swap" />
      </div>
    ),
  },
  {
    title: 'Some cards give you a clue',
    text: 'You listened to Baz and Gaz, and it honked. So one of those two’s got the goose. A burp means neither has.',
    steps: 2,
    picture: (n) => (
      <TableTop sat={SAT} going="you" doing={n > 0 ? listen(n) : null}>
        {n > 1 && <strong>Honk!</strong>}
      </TableTop>
    ),
  },
  {
    title: 'Some cards move the goose',
    text: 'Everybody passed their card on, so now Tom’s got it. You could be next, so keep checking your card.',
    steps: 3,
    picture: (n) => (
      <TableTop sat={SAT} goose={n > 1 ? 'tom' : 'baz'} doing={n === 1 ? { t: 'pass' } : null}>
        {n > 0 && <b>{n === 1 ? 'Everybody pass' : 'Now Tom’s got it'}</b>}
      </TableTop>
    ),
  },
  {
    title: 'Then a bell goes',
    text: 'You never know when. Everybody picks who they think’s got the goose.',
    steps: 0,
    picture: () => (
      <div className="prizes">
        <p>
          <Turnip /> <span>if you get it right</span>
        </p>
        <p>
          <Turnip />
          <Turnip />
          <Turnip /> <span>if you’ve got the goose, one for everybody who gets it wrong</span>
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
  <>
    <p className="standfirst">One of you’s secretly got a goose. The rest of you have to work out who.</p>
    <ol className="in-short">
      <li>
        Your phone shows you a card. <b>If it’s the goose, act normal.</b>
      </li>
      <li>
        On your go, you get two cards and 20 seconds. <b>Tap one.</b> It’ll give you a clue, or move the cards round.
      </li>
      <li>
        A bell goes. <b>Everybody picks who they think’s got the goose.</b>
      </li>
      <li>
        Get it right and you win <b>a turnip</b>. If you’ve got the goose, you win one for everybody who gets it wrong.
      </li>
    </ol>
  </>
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
