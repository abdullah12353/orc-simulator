import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { couldHave, GO_MS, goesLeft, MAX_PLAYERS, MIN_PLAYERS, TARGETS, type Action, type CardId, type Playable, type PlayerId, type View } from '@orc/goose';
import { OtherGame } from '../games/OtherGame.tsx';
import { Cue, Dock, Face, listed, QrCode, Scraps } from '../party/pieces.tsx';
import { buzz, honk, playClip, tick, wakeSound } from '../party/sound.ts';
import { Angry, Splash } from './antics.tsx';
import { satOf } from './beats.tsx';
import { CardFace, Chip, Turnips } from './cards.tsx';
import { CardList, Guide, InShort, Popup } from './Guide.tsx';
import { clipFor, lasts, pipeUp } from './noises.ts';
import { TableTop } from './TableTop.tsx';
import { aCard, CARDS, hopped, nameOf, news, said, secretly } from './words.ts';

// One screen for each part of Who's Got the Goose? (#95). Every one of them starts with the one thing you should be
// doing, and it's the same thing in the same place on every phone unless it's your go. Anything secret is under the
// cover, and the cover never says there's anything new under it that it doesn't say to everybody.

type Act = (action: Action) => void;
interface Props {
  view: View;
  act: Act;
}

export function Screen({ skew, ...props }: Props & { skew: number }) {
  const { view } = props;
  switch (view.phase) {
    case 'lobby':
      return <Lobby {...props} />;
    case 'turn':
    case 'bell':
      return <Round key={view.round} {...props} skew={skew} />;
    case 'told':
      return <Told key={view.round} {...props} />;
    case 'over':
      return <Over {...props} />;
  }
}

const isHost = (view: View) => view.host === view.me;
/** One phone and a table full of orcs: he's learning. */
const isAlone = (view: View) => view.players.filter((p) => !p.standIn).length === 1;

/** Purple's the table. Orange is your go, and red's the bell: you can tell from across the room. */
type Mood = 'table' | 'go' | 'red' | 'ink';
const BARS: Record<Mood, string> = { table: '#35203c', go: '#f09a2b', red: '#a81e14', ink: '#1d1a16' };
function useMood(mood: Mood): void {
  // Before it's painted, or the last screen's colour would flash up under this one.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (mood !== 'table') root.dataset.mood = mood;
    if (bar) bar.content = BARS[mood];
    return () => void delete root.dataset.mood;
  }, [mood]);
}

function Mug({ view, id, className = '', children }: { view: View; id: PlayerId; className?: string; children?: ReactNode }) {
  const p = view.players.find((x) => x.id === id);
  return (
    <span className={`mug${id === view.me ? ' you' : ''}${p?.away ? ' asleep' : ''} ${className}`}>
      <Face orc={p?.orc ?? ''} />
      <b>{id === view.me ? 'You' : (p?.name ?? '?')}</b>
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

/** Covered until it's tapped, and covered again by itself: there are people sat either side of you. On your go it `stays`
 *  open, because the clock's running and it'd take what you've picked with it. */
function Cover({ label, fresh, stays, open, setOpen, children }: { label: string; fresh: boolean; stays: boolean; open: boolean; setOpen: (open: boolean) => void; children: ReactNode }) {
  useEffect(() => {
    if (!open || stays) return;
    const t = setTimeout(() => setOpen(false), 25_000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, stays]);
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
  useMood('table');
  const link = `${location.origin}/goose/${view.code}`;
  const [copied, setCopied] = useState(false);
  const [out, setOut] = useState<PlayerId | null>(null);
  const mine = isHost(view);
  const missing = Math.max(0, MIN_PLAYERS - view.players.filter((p) => !p.away).length);
  const share = async () => {
    try {
      if ('share' in navigator) return await navigator.share({ title: 'Who’s Got the Goose?', text: 'One of you’s got the goose.', url: link });
      await (navigator as Navigator).clipboard.writeText(link);
      setCopied(true);
    } catch {
      // he changed his mind
    }
  };
  const how = (
    <>
      <h2 className="rule">How it works</h2>
      <InShort />
      <p>
        First to <b>{view.target} turnips</b> wins. Fewest goes in the moat.
      </p>
      <Guide />
    </>
  );
  return (
    <>
      <Title />
      {/* Everybody but the host's only waiting, so they might as well find out what they've let themselves in for. */}
      {!mine && how}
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
      <p>This should be the way you’re sat, going round to the left.{mine && ' Tap an arrow to move somebody up.'}</p>
      <ol className="sat">
        {view.players.map((p, i) => (
          <li key={p.id}>
            <Face orc={p.orc} size={60} />
            <b>
              {p.name}
              {p.id === view.me && ' (you)'}
              {p.away && <small>phone asleep</small>}
              {p.standIn && <small>making up the numbers</small>}
            </b>
            {mine && p.id !== view.me && (
              <button onClick={() => (out === p.id || p.standIn ? (setOut(null), act({ t: 'kick', who: p.id })) : setOut(p.id))} aria-label={out === p.id ? `Sure? Tap again to take ${p.name} off the list` : `Take ${p.name} off the list`}>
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
      {mine && view.players.length < MAX_PLAYERS && (
        <p className="spare">
          Not enough of you? An orc’ll sit in and play his own cards.
          <button type="button" onClick={() => act({ t: 'stand-in' })}>
            Get an orc in
          </button>
        </p>
      )}
      {mine && how}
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

export const Title = () => (
  <h1 className="goose-title">
    <span>Who’s got the</span> Goose?
  </h1>
);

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

function Round({ view, act, skew }: Props & { skew: number }) {
  const { you, turn, me, phase } = view;
  const [open, setOpen] = useState(false);
  /** The last move this phone's had a look at its card since. */
  const [looked, setLooked] = useState(-1);
  const myGo = turn === me;
  useMood(phase === 'bell' ? 'red' : myGo ? 'go' : 'table');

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
      {phase === 'bell' ? <Point view={view} act={act} /> : myGo ? <Cue tag="Your go">{open ? 'Play one of these' : 'Have a look at your two cards'}</Cue> : <Cue tag={`${nameOf(view, turn)}’s go`}>Watch. Who’s got the goose?</Cue>}
      {view.deadline !== null && <GoClock key={view.at} ends={view.deadline + skew} mine={myGo} who={nameOf(view, turn)} open={open} speaking={view.speaker === me} />}
      {you && (
        <Cover label={peeked ? 'What you peeked at' : myGo ? 'Your two cards' : fresh ? 'Check your card' : 'Your card'} fresh={fresh} stays={myGo && view.deadline !== null} open={open} setOpen={show}>
          {news(view) && <p className="news">{news(view)}</p>}
          {myGo && you.drawn ? <Play key={view.at} view={view} act={act} /> : <Holding card={you.card} />}
          <Known view={view} />
          {isAlone(view) && <Clue key={`clue.${view.at}`} view={view} />}
        </Cover>
      )}
      {turn && <Table view={view} />}
      <Log view={view} />
      <Popup label="What do the cards do?" title="The cards">
        <CardList cards={['listen', 'peek', 'swap', 'pass', 'goose']} />
      </Popup>
      <Waiting view={view} act={act} />
    </>
  );
}

/** How long whoever's go it is has got left, on every phone. It's full till everyone's seen the last thing that happened. */
function GoClock({ ends, mine, who, open, speaking }: { ends: number; mine: boolean; who: string; open: boolean; speaking: boolean }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, []);
  const left = Math.min(GO_MS, Math.max(0, ends - now));
  const s = Math.ceil(left / 1000);
  // The last few seconds, in your hand, and out loud for the whole table.
  useEffect(() => {
    if (s > 10 || s < 1 || document.hidden) return;
    if (mine && (s <= 5 || s === 10)) buzz(s === 10 ? [90, 60, 90] : 70);
    if (!speaking) return;
    if (s === 10 || s === 5) void playClip('bang');
    else tick(s < 5);
  }, [mine, speaking, s]);
  // Two seconds of it each time, or he'd not be able to see his cards. The rest of them only get the last one.
  const shout = s === 5 || s === 4 || (mine && (s === 10 || s === 9));
  return (
    <>
      <div className={`go-clock${mine ? ' mine' : ''}${s <= 10 ? ' last' : ''}`} role="timer" aria-label={`${s} seconds left`}>
        <span className="fuse" style={{ '--left': left / GO_MS } as CSSProperties} />
        <b aria-hidden="true">{s}</b>
      </div>
      {mine && s <= 5 && <div className="edge" aria-hidden="true" />}
      {shout && (
        <div className={`hurry${mine ? ' mine' : ''}${s <= 5 ? ' now' : ''}`} role="alert">
          <strong key={s} aria-hidden="true">
            {s}
          </strong>
          <span>{!mine ? `Hurry up, ${who}!` : !open ? 'Look at your cards!' : s <= 5 ? 'Pick one!' : 'seconds left'}</span>
        </div>
      )}
    </>
  );
}

/** Everybody where they're sat, whose go it is, and how long there is to go. Nobody knows that last one exactly. */
function Table({ view }: { view: View }) {
  const left = goesLeft(view);
  /** He gets one go at it each time something's played, or nobody'd hear the honks. */
  const [said, setSaid] = useState(-1);
  const orc = view.players.find((p) => p.id === view.me)?.orc ?? '';
  const quiet = said === view.at;
  return (
    <>
      <TableTop
        sat={satOf(view)}
        going={view.turn}
        tap={
          quiet
            ? null
            : () => {
                setSaid(view.at);
                pipeUp(orc, 'heckle', Math.floor(Math.random() * 4));
              }
        }
      >
        {left > 0 ? (
          <>
            <strong>{left}+</strong> <b>goes to go</b>
          </>
        ) : (
          <>
            <Bell /> <b>Any go now</b>
          </>
        )}
      </TableTop>
      <p className="under-table">{quiet ? 'He’s had his say. He can have another after this go.' : view.seats.includes(view.me) ? 'Cards go round to the left. Tap your orc if he’s got something to say.' : 'Cards go round to the left.'}</p>
    </>
  );
}
const Bell = () => (
  <svg className="bell" viewBox="0 0 48 48" role="img" aria-label="The bell">
    <path d="M24 5c9 0 13 6 13 14 0 9 2 13 6 17H5c4-4 6-8 6-17C11 11 15 5 24 5z" fill="#f3c04b" stroke="#1d1a16" strokeWidth="3" strokeLinejoin="round" />
    <circle cx="24" cy="40" r="4.5" fill="#1d1a16" />
  </svg>
);

/** Only for somebody on his own with the orcs, because working it out's the whole game. */
function Clue({ view }: { view: View }) {
  const [on, setOn] = useState(false);
  if (view.you?.card === 'goose') return null;
  if (!on)
    return (
      <button type="button" onClick={() => setOn(true)}>
        Help me. Who could it be?
      </button>
    );
  const could = couldHave(view);
  return (
    <div className="clue">
      <div className="line-up" style={across(view.seats.length - 1)}>
        {view.seats
          .filter((id) => id !== view.me)
          .map((id) => (
            <Mug key={id} view={view} id={id} className={could.includes(id) ? '' : 'ruled-out'} />
          ))}
      </div>
      <p>{could.length === 1 ? `It’s got to be ${nameOf(view, could[0])}.` : could.length === view.seats.length - 1 ? 'It could be any of them. Nobody’s ruled out yet.' : `Going by everything you’ve seen, it’s ${listed(could.map((id) => nameOf(view, id))).replace(/ and ([^ ]*)$/, ' or $1')}.`}</p>
    </div>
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
            <small>{c === 'goose' ? 'You’re stuck with it. You can’t play it.' : CARDS[c].does}</small>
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

/** Everything that's happened this round, the same on every phone. */
function Log({ view }: { view: View }) {
  if (view.moves.length === 0) return null;
  return (
    <section className="so-far">
      <h2 className="rule">So far</h2>
      <ol>
        {[...view.moves].reverse().map((m) => (
          <li key={m.no}>
            <Chip card={m.card} />
            <span>
              {said(view, m)}
              {m.late && <small> Ran out of time.</small>}
              {m.honk !== null && <b className={m.honk ? 'honk' : ''}>{m.honk ? 'Honk' : 'Burp'}</b>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Nobody's hurried at the bell before this. A go's got a clock of its own. */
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
      {isHost(view) && (asleep.length > 0 || (view.phase === 'bell' && slow === view.at)) && (
        <button className="link" onClick={() => (sure === view.at ? (setSure(-1), act({ t: 'force', at: view.at })) : setSure(view.at))}>
          {sure === view.at ? 'Sure? Tap again' : view.phase === 'bell' ? 'Move on without them' : `Take ${nameOf(view, view.turn)}’s go for them`}
        </button>
      )}
    </footer>
  );
}

// ---- who had it

const TELL_MS = 2_600;
/** When whoever had it owns up, after the honk. */
const OWN_UP_MS = 2_100;
const HOP_MS = 1_900;

function Told({ view, act }: Props) {
  const [told, setTold] = useState(false);
  useMood(told ? 'table' : 'ink');
  const { goose, picks, won, trail } = view.told!;
  const speaking = view.speaker === view.me;
  const fooled = won[goose] ?? 0;
  const asked = view.seats.length - 1;
  useEffect(() => {
    if (speaking) void playClip('drumroll');
    const t = [
      setTimeout(() => {
        setTold(true);
        if (speaking) honk();
      }, TELL_MS),
      setTimeout(() => {
        if (!speaking) return;
        if (fooled < asked) pipeUp(view.players.find((p) => p.id === goose)?.orc ?? '', 'float', view.round);
        else void playClip('groan');
      }, TELL_MS + OWN_UP_MS),
    ];
    return () => t.forEach(clearTimeout);
    // Once, when it's told.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Where it's been: it hops round the table from one of them to the next.
  const [hop, setHop] = useState<number | null>(null);
  /** He only bursts out the once, not every time he's back where he ended up. */
  const [followed, setFollowed] = useState(false);
  useEffect(() => {
    if (hop === null) return;
    const t = setTimeout(() => setHop(hop + 1 < trail.length ? hop + 1 : null), hop + 1 < trail.length ? HOP_MS : HOP_MS * 1.6);
    return () => clearTimeout(t);
  }, [hop, trail.length]);
  const now = hop === null ? undefined : trail[hop];
  const hadIt = `${goose === view.me ? 'You’ve' : `${nameOf(view, goose)}’s`} got the goose!`;

  if (!told)
    return (
      <div className="hang-on">
        <h1 className="headline">Who’s got the goose?</h1>
        <TableTop sat={satOf(view)} />
        <p>Everybody look up.</p>
      </div>
    );
  const asleep = view.players.filter((p) => p.away).map((p) => p.name);
  const finished = Math.max(...view.players.map((p) => p.turnips)) >= view.target;
  return (
    <>
      <div className="told">
        <h1 className="headline">{now ? 'Where it’s been' : hadIt}</h1>
        <p className="standfirst" aria-live="polite">
          {now
            ? `${now.no > 0 ? `Go ${now.no}. ` : ''}${hopped(view, now)}`
            : fooled === 0
              ? 'And everybody knew.'
              : fooled === asked
                ? 'And nobody had a clue.'
                : `And fooled ${fooled} of ${goose === view.me ? 'them' : 'you'}.`}
        </p>
        <TableTop sat={satOf(view)} goose={now?.who ?? goose} bursts={!followed}>
          <button type="button" disabled={hop !== null} onClick={() => (setFollowed(true), setHop(0))}>
            {hop === null ? 'Where’s it been?' : `${hop + 1} of ${trail.length}`}
          </button>
        </TableTop>
      </div>
      <Scores view={view} pick={(id) => (id === goose ? 'Had the goose' : picks[id] ? `Said ${picks[id] === view.me ? 'you' : nameOf(view, picks[id])}` : 'Never picked')} won={won} />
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

/** How long everyone gets to look at whoever's won, before somebody has to pay for it. */
const WON_MS = 3_800;
/** From letting go of him to the splash, and from there to him coming back up. Both are in ./antics.css. */
const FALLS_MS = 280;
const UNDER_MS = 1_020;
/** One at a time, and after that they can share. */
const NAMED = 3;

function Over({ view, act }: Props) {
  const all = view.players.map((p) => p.turnips);
  const best = view.players.filter((p) => p.turnips === Math.max(...all));
  const worst = view.players.filter((p) => p.turnips === Math.min(...all));
  const speaking = view.speaker === view.me;
  /** 0: who's won. 1: "Into the moat goes…". 2: who, and he's not happy. 3: splash. */
  const [part, setPart] = useState(0);
  useMood(part === 1 || part === 2 ? 'ink' : 'table');
  useEffect(() => {
    // Every phone does it to the length of the clips, whether it's the one playing them or not.
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 0;
    const then = (wait: number, what: () => void) => {
      at += wait;
      timers.push(setTimeout(what, at));
    };
    const play = (clip: string) => speaking && void playClip(clip);
    then(250, () => play('cheer'));
    then(WON_MS, () => (setPart(1), play('say-moat')));
    let wait = lasts('say-moat') + 150;
    worst.slice(0, NAMED).forEach((p, i) => {
      const name = clipFor(p.orc, 'name', 0);
      then(wait, () => (i === 0 && setPart(2), play(name)));
      wait = lasts(name) + 100;
    });
    const no = clipFor(worst[0]!.orc, 'deny', view.at);
    then(wait, () => play(no));
    then(lasts(no) - 200, () => setPart(3));
    then(FALLS_MS, () => play('splash'));
    then(UNDER_MS, () => play('goose'));
    return () => timers.forEach(clearTimeout);
    // Once, when it's over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const names = (ps: typeof best) => listed(ps.map((p) => (p.id === view.me ? 'you' : p.name)));
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  const oneOther = (ps: typeof best) => ps.length === 1 && ps[0]!.id !== view.me;
  const moat = (
    <div className={`scene${part === 3 ? ' in' : ' over-it'}`} aria-hidden="true">
      <div className="water far" />
      {part > 1 && (
        <div className="body" style={{ '--n': worst.length } as CSSProperties}>
          {worst.map((p, i) => (
            <Mug key={p.id} view={view} id={p.id}>
              {part === 3 && i === Math.floor(worst.length / 2) && <Angry className="rides" />}
            </Mug>
          ))}
        </div>
      )}
      {part === 3 && <Splash />}
      <div className="water" />
    </div>
  );
  if (part === 1 || part === 2)
    return (
      <div className="hang-on" role="status">
        <h1 className="headline">{part === 1 ? 'Into the moat goes…' : `${cap(names(worst))}!`}</h1>
        {moat}
      </div>
    );
  const winner = (
    <>
      <h1 className="headline">
        {cap(names(best))} {oneOther(best) ? 'wins!' : 'win!'}
      </h1>
      <div className="had-it">
        {best.map((p) => (
          <Mug key={p.id} view={view} id={p.id}>
            <Turnips n={p.turnips} />
          </Mug>
        ))}
      </div>
    </>
  );
  if (part === 0)
    return (
      <>
        {best.some((p) => p.id === view.me) && <Scraps />}
        <div className="hang-on won-it">{winner}</div>
      </>
    );
  return (
    <>
      {winner}
      {moat}
      <h2 className="headline small">
        {cap(names(worst))} {oneOther(worst) ? 'goes' : 'go'} in the moat.
      </h2>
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
