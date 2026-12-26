import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { MIN_PLAYERS, TARGETS, type Action, type CardId, type Playable, type PlayerId, type View } from '@orc/goose';
import { OtherGame } from '../games/OtherGame.tsx';
import { Cue, Dock, Face, listed, QrCode, Scraps, useMood } from '../party/pieces.tsx';
import { honk, playClip, wakeSound } from '../party/sound.ts';
import { aCard, CARDS, nameOf, news, said, secretly } from './words.ts';

// One screen for each part of Who's Got the Goose? (#95). Every one of them starts with the one thing you should be
// doing, and it's the same thing in the same place on every phone unless it's your go. Anything secret is under the
// cover, and the cover never says there's anything new under it that it doesn't say to everybody.

type Act = (action: Action) => void;
interface Props {
  view: View;
  act: Act;
}

export function Screen(props: Props) {
  const { view } = props;
  switch (view.phase) {
    case 'lobby':
      return <Lobby {...props} />;
    case 'turn':
    case 'bell':
      return <Round key={view.round} {...props} />;
    case 'told':
      return <Told key={view.round} {...props} />;
    case 'over':
      return <Over {...props} />;
  }
}

const isHost = (view: View) => view.host === view.me;

function Mug({ view, id, className = '', children }: { view: View; id: PlayerId; className?: string; children?: ReactNode }) {
  const p = view.players.find((x) => x.id === id);
  return (
    <span className={`mug${id === view.me ? ' you' : ''}${p?.away ? ' asleep' : ''} ${className}`}>
      <Face orc={p?.orc ?? ''} />
      <b>{p?.name ?? '?'}</b>
      {children}
    </span>
  );
}

const across = (n: number): CSSProperties => ({ '--across': n === 4 || n > 6 ? 4 : 3 }) as CSSProperties;

function PickMug({ view, id, on, pick }: { view: View; id: PlayerId; on: boolean; pick: () => void }) {
  return (
    <button type="button" className={`pick-mug${on ? ' on' : ''}`} aria-pressed={on} onClick={pick}>
      <Mug view={view} id={id} />
    </button>
  );
}

// ---- the cards

const ICONS: Record<CardId, ReactNode> = {
  listen: (
    <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
      <path d="M20 26c0-9 6-16 15-16s15 7 15 15c0 11-10 12-10 21 0 6-4 9-8 9-5 0-8-3-9-8" />
      <path d="M28 27c0-5 3-8 7-8s7 3 7 7c0 5-6 6-6 12" strokeWidth="4" />
      <path d="M12 18c-3 5-3 11 0 16" stroke="#a81e14" strokeWidth="4" />
    </g>
  ),
  peek: (
    <>
      <path d="M6 32c8-12 17-17 26-17s18 5 26 17c-8 12-17 17-26 17S14 44 6 32z" fill="#fff" stroke="currentColor" strokeWidth="4" />
      <circle cx="32" cy="32" r="9" fill="currentColor" />
    </>
  ),
  swap: (
    <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 23h42M42 12l11 11-11 10" />
      <path d="M54 43H12M22 32L11 43l11 10" />
    </g>
  ),
  pass: (
    <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M50 22A20 20 0 1 0 52 36" />
      <path d="M52 9v14H38" />
    </g>
  ),
  goose: (
    <>
      <path d="M27 52v8M35 52v8" stroke="#c9771d" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M41 5c6 0 9 4 9 9 0 6-3 9-3 14 0 4 5 5 7 9 0 10-9 17-22 17C18 54 8 46 5 32c8 4 14 5 20 3 6-2 9-6 9-11 0-4-2-6-2-10 0-5 3-9 9-9z" fill="#fff" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <path d="M49 10l12 4-12 4z" fill="#c9771d" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="43" cy="12" r="2" fill="currentColor" />
    </>
  ),
};
const CardFace = ({ card }: { card: CardId }) => (
  <span className="card-face">
    <svg viewBox="0 0 64 64" aria-hidden="true">
      {ICONS[card]}
    </svg>
    <b>{CARDS[card].name}</b>
  </span>
);

/** Covered until it's tapped, and covered again by itself: there are people sat either side of you. */
function Cover({ label, fresh, open, setOpen, children }: { label: string; fresh: boolean; open: boolean; setOpen: (open: boolean) => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setOpen(false), 25_000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  if (!open)
    return (
      <button type="button" className={`secret${fresh ? ' fresh' : ''}`} aria-expanded={false} onClick={() => setOpen(true)}>
        <span className="cover">
          <strong>{label}</strong>
          <span>Shield your phone, then tap</span>
        </span>
      </button>
    );
  return (
    <section className="hand">
      {children}
      <button type="button" className="link" onClick={() => setOpen(false)}>
        Hide it
      </button>
    </section>
  );
}

/** Everything only you know, newest first. */
function Known({ view }: { view: View }) {
  // The last one's at the top already, on its own.
  const known = view.moves.slice(0, -1).map((m) => ({ no: m.no, line: secretly(view, m) })).filter((k) => k.line !== null);
  if (known.length === 0) return null;
  return (
    <div className="known">
      <h2>Only you know</h2>
      <ul>
        {known.reverse().map((k) => (
          <li key={k.no}>{k.line}</li>
        ))}
      </ul>
    </div>
  );
}

// ---- before the game

function Lobby({ view, act }: Props) {
  useMood('paper');
  const link = `${location.origin}/goose/${view.code}`;
  const [copied, setCopied] = useState(false);
  const [out, setOut] = useState<PlayerId | null>(null);
  const mine = isHost(view);
  const missing = MIN_PLAYERS - view.players.filter((p) => !p.away).length;
  const share = async () => {
    try {
      if ('share' in navigator) return await navigator.share({ title: 'Who’s Got the Goose?', text: 'One of you’s got the goose.', url: link });
      await (navigator as Navigator).clipboard.writeText(link);
      setCopied(true);
    } catch {
      // he changed his mind
    }
  };
  return (
    <>
      <h1 className="nameplate-title">Who’s Got the Goose?</h1>
      <section className="join-at" aria-label="How to get in">
        <QrCode text={link} />
        <div>
          <p>
            <b>Point a camera at this</b> to get in
          </p>
          <strong className="code">{view.code}</strong>
          <button onClick={() => void share()}>{copied ? 'Link copied' : 'Send the link'}</button>
        </div>
      </section>
      <h2 className="rule">
        Who’s in <span>{view.players.length} of 8</span>
      </h2>
      <p>Cards get passed down this list, so it should go the way you’re sat.{mine && ' Tap an arrow to move somebody up.'}</p>
      <ol className="sat">
        {view.players.map((p, i) => (
          <li key={p.id}>
            <Face orc={p.orc} size={60} />
            <b>
              {p.name}
              {p.id === view.me && ' (you)'}
              {p.away && <small>phone asleep</small>}
            </b>
            {mine && p.id !== view.me && (
              <button onClick={() => (out === p.id ? (setOut(null), act({ t: 'kick', who: p.id })) : setOut(p.id))} aria-label={out === p.id ? `Sure? Tap again to take ${p.name} off the list` : `Take ${p.name} off the list`}>
                {out === p.id ? 'Out?' : '×'}
              </button>
            )}
            {mine && i > 0 && (
              <button onClick={() => act({ t: 'earlier', who: p.id })} aria-label={`Move ${p.name} up`}>
                ↑
              </button>
            )}
          </li>
        ))}
      </ol>
      <h2 className="rule">How it works</h2>
      <ol className="rules">
        <li>Everyone’s got one secret card. One of them’s the goose.</li>
        <li>On your go, you get another card. Play one of your two, and do what it says.</li>
        <li>The goose moves about. Keep up with it.</li>
        <li>When the bell goes, everyone picks who they think has got it.</li>
        <li>Get it right for a turnip. Or have it yourself, and get one for everyone you’ve fooled.</li>
      </ol>
      <p>
        First to <b>{view.target} turnips</b> wins. Fewest goes in the moat.
      </p>
      <Noises view={view} act={act} />
      <Dock>
        {mine ? (
          <button className="main" disabled={missing > 0} onClick={() => act({ t: 'start' })}>
            {missing > 0 ? `${missing} more and you can start` : 'Everyone’s here. Start'}
          </button>
        ) : (
          <p className="standfirst">You’re in. {nameOf(view, view.host)} starts it when everyone’s here.</p>
        )}
      </Dock>
    </>
  );
}

/** The noises are clues, so they come out of one phone, for the whole room. */
function Noises({ view, act }: Props) {
  const mine = view.speaker === view.me;
  return (
    <section className="noises">
      <h2>The noises</h2>
      <p>
        {mine
          ? 'The honks and burps come out of this phone. Turn it up and put it in the middle.'
          : view.speaker === null
            ? 'They’re off. They still come up on the screen.'
            : `They come out of ${nameOf(view, view.speaker)}’s phone.`}
      </p>
      {mine && (
        <button
          type="button"
          onClick={() => {
            wakeSound();
            // A phone that's only just been woken takes a moment.
            setTimeout(() => void playClip('burp'), 150);
          }}
        >
          Check it’s loud enough
        </button>
      )}
      <button type="button" onClick={() => act({ t: 'speaker', on: !mine })}>
        {mine ? 'Turn the noises off' : view.speaker ? 'Do them on my phone' : 'Turn them on'}
      </button>
    </section>
  );
}

// ---- a round

function Round({ view, act }: Props) {
  const { you, turn, me, phase } = view;
  const [open, setOpen] = useState(false);
  /** The last move this phone's had a look at its card since. */
  const [looked, setLooked] = useState(-1);
  const myGo = turn === me;
  useMood(phase === 'bell' ? 'red' : myGo ? 'ink' : 'paper');

  // The game's moved: cover it up again, on every phone, whatever's happened.
  const [at, setAt] = useState(view.at);
  if (at !== view.at) {
    setAt(view.at);
    setOpen(false);
  }
  const show = (yes: boolean) => {
    setOpen(yes);
    if (yes) setLooked(view.moves.length);
  };
  // Worth another look if anybody's card could have moved since, or you've just had a peek. Everyone can see you peek.
  const fresh = looked < 0 || view.moves.slice(looked).some((m) => m.card === 'swap' || m.card === 'pass' || (m.card === 'peek' && m.by === me));

  const last = view.moves.at(-1);
  const peeked = last?.card === 'peek' && last.by === me && looked < view.moves.length;

  return (
    <>
      {!you && <p className="notice">You’re watching this round. You’re in from the next one.</p>}
      {phase === 'bell' ? <Point view={view} act={act} /> : myGo ? <Cue tag="Your go">{open ? 'Play one of these' : 'Have a look at your two cards'}</Cue> : <Cue tag={`${nameOf(view, turn)}’s go`}>Watch, and work out who’s got the goose</Cue>}
      {you && (
        <Cover label={peeked ? 'What you peeked at' : myGo ? 'Your two cards' : fresh ? 'Check your card' : 'Your card'} fresh={fresh} open={open} setOpen={show}>
          {news(view) && <p className="news">{news(view)}</p>}
          {myGo && you.drawn ? <Play key={view.at} view={view} act={act} /> : <Holding card={you.card} />}
          <Known view={view} />
        </Cover>
      )}
      {turn && <Seats view={view} />}
      <Log view={view} />
      <Waiting view={view} act={act} />
    </>
  );
}

const Holding = ({ card }: { card: CardId }) => (
  <div className="holding">
    <CardFace card={card} />
    <p>
      {card === 'goose' ? (
        <>
          <strong>You’ve got the goose.</strong> Keep a straight face.
        </>
      ) : (
        <>
          <strong>You haven’t got the goose.</strong> This is only {aCard(card)}.
        </>
      )}
    </p>
  </div>
);

/** Your go: pick a card, pick who, and it says what's about to happen before it does. */
function Play({ view, act }: Props) {
  const { card: held, drawn } = view.you!;
  const [card, setCard] = useState<Playable | null>(null);
  const [on, setOn] = useState<PlayerId[]>([]);
  const needs = card ? TARGETS[card] : 0;
  const kept = card === held ? drawn! : held;
  const pick = (id: PlayerId) => setOn((was) => (was.includes(id) ? was.filter((x) => x !== id) : [...was, id].slice(-needs)));
  const go = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // Who to pick can be off the bottom of a small phone.
    if (card) go.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [card]);
  const seat = view.seats.indexOf(view.me);
  const next = view.seats[(seat + 1) % view.seats.length]!;
  const ready = card !== null && on.length === needs;
  const names = on.map((id) => (id === view.me ? 'yourself' : nameOf(view, id)));
  return (
    <>
      <div className="two-cards">
        {[held, drawn!].map((c) => (
          <button
            key={c}
            type="button"
            className={card === c ? 'on' : ''}
            aria-pressed={card === c}
            disabled={c === 'goose'}
            onClick={() => {
              setCard(c as Playable);
              setOn([]);
            }}
          >
            <CardFace card={c} />
            <small>{c === 'goose' ? 'You’ve got the goose. You can’t play it.' : CARDS[c].does}</small>
          </button>
        ))}
      </div>
      {needs > 0 && (
        <>
          <h2>{card === 'listen' ? 'Which two? You can be one.' : card === 'peek' ? 'Whose card?' : 'Who with?'}</h2>
          <div className="line-up" style={across(card === 'listen' ? view.seats.length : view.seats.length - 1)}>
            {view.seats
              .filter((id) => card === 'listen' || id !== view.me)
              .map((id) => (
                <PickMug key={id} view={view} id={id} on={on.includes(id)} pick={() => pick(id)} />
              ))}
          </div>
        </>
      )}
      {card === 'swap' && <p>{kept === 'goose' ? 'You’ll be giving away the goose.' : `They’ll get your ${CARDS[kept].name}, and you’ll get whatever they’ve got.`}</p>}
      {card === 'pass' && <p>{`${nameOf(view, next)} gets ${kept === 'goose' ? 'the goose' : `your ${CARDS[kept].name}`}, and you get whatever ${nameOf(view, view.seats[(seat - 1 + view.seats.length) % view.seats.length])}’s got.`}</p>}
      {card && (
        <button ref={go} className="main" disabled={!ready} onClick={() => act({ t: 'play', at: view.at, card, on })}>
          {!ready ? `Pick ${needs - on.length === 2 ? 'two' : 'one'}${on.length > 0 ? ' more' : ''}` : card === 'pass' ? 'Everybody pass' : card === 'listen' ? `Listen to ${listed(names)}` : card === 'peek' ? `Peek at ${names[0]}’s card` : `Swap with ${names[0]}`}
        </button>
      )}
    </>
  );
}

/** The bell's gone. */
function Point({ view, act }: Props) {
  const { you, me } = view;
  if (!you) return <Cue tag="Bell!">They’re picking who’s got the goose</Cue>;
  const others = view.seats.filter((id) => id !== me);
  return (
    <>
      <Cue tag="Bell!">Who’s got the goose?</Cue>
      <div className="line-up" style={across(others.length)}>
        {others.map((id) => (
          <PickMug key={id} view={view} id={id} on={you.pick === id} pick={() => act({ t: 'point', at: view.at, who: id })} />
        ))}
      </div>
      <p>{you.pick ? 'You can change your mind until everyone’s picked.' : 'It’s secret. If you’ve got it, pick somebody anyway, or they’ll know.'}</p>
    </>
  );
}

/** Which way the cards go, and whose go it is. */
const Seats = ({ view }: { view: View }) => (
  <div className="seats">
    {view.seats.map((id) => (
      <Mug key={id} view={view} id={id} className={view.turn === id ? 'going' : ''} />
    ))}
    <p>Cards pass this way →</p>
  </div>
);

/** Everything that's happened this round, the same on every phone. */
function Log({ view }: { view: View }) {
  if (view.moves.length === 0) return null;
  return (
    <section className="so-far">
      <h2 className="rule">So far</h2>
      <ol reversed>
        {[...view.moves].reverse().map((m) => (
          <li key={m.no}>
            {said(view, m)}
            {m.honk !== null && <b className={m.honk ? 'honk' : ''}>{m.honk ? 'Honk' : 'Burp'}</b>}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Nobody's hurried before this. */
const SLOW_MS = 30_000;

/** Who everyone's waiting for, and the host's way past somebody who's gone to the toilet. */
function Waiting({ view, act }: Props) {
  const [sure, setSure] = useState(-1);
  const [slow, setSlow] = useState(-1);
  useEffect(() => {
    const t = setTimeout(() => setSlow(view.at), SLOW_MS);
    return () => clearTimeout(t);
  }, [view.at]);
  const others = view.waiting.filter((id) => id !== view.me);
  if (others.length === 0) return null;
  const asleep = others.filter((id) => view.players.find((p) => p.id === id)?.away).map((id) => nameOf(view, id));
  const done = view.phase === 'bell' && !view.waiting.includes(view.me);
  return (
    <footer className="waiting">
      {(done || asleep.length > 0) && (
        <p>
          {done && `Waiting for ${listed(others.map((id) => nameOf(view, id)))}. `}
          {asleep.length > 0 && `Wake ${listed(asleep)}’s phone up.`}
        </p>
      )}
      {isHost(view) && (asleep.length > 0 || slow === view.at) && (
        <button className="link" onClick={() => (sure === view.at ? (setSure(-1), act({ t: 'force', at: view.at })) : setSure(view.at))}>
          {sure === view.at ? 'Sure? Tap again' : view.phase === 'bell' ? 'Move on without them' : `Take ${nameOf(view, view.turn)}’s go for them`}
        </button>
      )}
    </footer>
  );
}

// ---- who had it

const TELL_MS = 2_600;

const Turnips = ({ n }: { n: number }) => (
  <span className="turnips" aria-label={`${n} turnip${n === 1 ? '' : 's'}`}>
    {Array.from({ length: n }, (_, i) => (
      <svg key={i} viewBox="0 0 40 44" aria-hidden="true">
        <path d="M20 15C17 9 11 6 7 8c2 5 7 8 12 8M20 15c0-7 3-12 7-13 2 5-1 10-6 13" fill="#6f8f3c" stroke="#1d1a16" strokeWidth="2" strokeLinejoin="round" />
        <path d="M20 15c9-3 16 1 16 9 0 9-9 13-15 19C16 37 4 33 4 24c0-8 7-12 16-9z" fill="#fbf4e2" stroke="#1d1a16" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M5 22c1-7 8-10 15-7 8-3 14 0 15.5 7-8 4-22 4-30.5 0z" fill="#8d4a86" />
      </svg>
    ))}
  </span>
);

function Told({ view, act }: Props) {
  const [told, setTold] = useState(false);
  useMood(told ? 'paper' : 'ink');
  const { goose, picks, won } = view.told!;
  const speaking = view.speaker === view.me;
  useEffect(() => {
    if (speaking) void playClip('drumroll');
    const t = setTimeout(() => {
      setTold(true);
      if (speaking) honk();
    }, TELL_MS);
    return () => clearTimeout(t);
    // Once, when it's told.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!told)
    return (
      <div className="hang-on">
        <h1 className="headline">Who’s got the goose?</h1>
        <p>Everybody look up.</p>
      </div>
    );
  const fooled = won[goose] ?? 0;
  const asked = view.seats.length - 1;
  const asleep = view.players.filter((p) => p.away).map((p) => p.name);
  const finished = Math.max(...view.players.map((p) => p.turnips)) >= view.target;
  return (
    <>
      <div className="had-it">
        <Mug view={view} id={goose} />
        <CardFace card="goose" />
      </div>
      <h1 className="headline">{goose === view.me ? 'You’ve' : `${nameOf(view, goose)}’s`} got the goose!</h1>
      <p className="standfirst">
        {fooled === 0 ? 'And everybody knew.' : fooled === asked ? 'And nobody had a clue.' : `And fooled ${fooled} of ${goose === view.me ? 'them' : 'you'}.`}
      </p>
      <Scores view={view} pick={(id) => (id === goose ? 'Had the goose' : picks[id] ? `Said ${nameOf(view, picks[id])}` : 'Never picked')} won={won} />
      <Dock>
        {isHost(view) ? (
          <button className="main" onClick={() => act({ t: 'next', at: view.at })}>
            {finished ? 'So who’s won?' : 'Next round'}
          </button>
        ) : (
          <p className="standfirst">{finished ? 'That’s it. Somebody’s won.' : `${nameOf(view, view.host)} starts the next one.`}</p>
        )}
        {!finished && asleep.length > 0 && <p>{listed(asleep)} will miss the next round unless that phone’s woken up.</p>}
      </Dock>
    </>
  );
}

function Scores({ view, pick, won }: { view: View; pick?: (id: PlayerId) => string; won?: Record<PlayerId, number> }) {
  const order = [...view.players].filter((p) => pick === undefined || view.seats.includes(p.id)).sort((a, b) => b.turnips - a.turnips);
  return (
    <table className="scores">
      <thead>
        <tr>
          <th>{pick ? 'What they said' : 'The lot of you'}</th>
          <th>
            {view.target} wins
          </th>
        </tr>
      </thead>
      <tbody>
        {order.map((p) => (
          <tr key={p.id}>
            <td>
              <b>{p.id === view.me ? 'You' : p.name}</b> {pick && <small>{pick(p.id)}</small>}
              {won && <Turnips n={won[p.id] ?? 0} />}
            </td>
            <td>{p.turnips}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Over({ view, act }: Props) {
  useMood('paper');
  const speaking = view.speaker === view.me;
  useEffect(() => {
    if (!speaking) return;
    const t = setTimeout(() => void playClip('splash'), 900);
    return () => clearTimeout(t);
    // Once, when it's over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const all = view.players.map((p) => p.turnips);
  const best = view.players.filter((p) => p.turnips === Math.max(...all));
  const worst = view.players.filter((p) => p.turnips === Math.min(...all));
  const names = (ps: typeof best) => listed(ps.map((p) => (p.id === view.me ? 'you' : p.name)));
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  const oneOther = (ps: typeof best) => ps.length === 1 && ps[0]!.id !== view.me;
  return (
    <>
      {best.some((p) => p.id === view.me) && <Scraps />}
      <h1 className="headline">
        {cap(names(best))} {oneOther(best) ? 'wins!' : 'win!'}
      </h1>
      <div className="had-it">
        {best.map((p) => (
          <Mug key={p.id} view={view} id={p.id} />
        ))}
      </div>
      <h2 className="headline small">
        {cap(names(worst))} {oneOther(worst) ? 'goes' : 'go'} in the moat.
      </h2>
      <div className="had-it wet">
        {worst.map((p) => (
          <Mug key={p.id} view={view} id={p.id} />
        ))}
      </div>
      <Scores view={view} />
      <Dock>
        {isHost(view) ? (
          <button className="main" onClick={() => act({ t: 'next', at: view.at })}>
            Go again
          </button>
        ) : (
          <p className="standfirst">{nameOf(view, view.host)} can start another.</p>
        )}
      </Dock>
      <OtherGame>Had enough? There are other games.</OtherGame>
    </>
  );
}
