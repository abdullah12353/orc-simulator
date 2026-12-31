import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { MAX_PLAYERS, MIN_PLAYERS, words, type MiniId, type PlayerId, type View } from '@orc/pint';
import { OtherGame } from '../games/OtherGame.tsx';
import { Dock, Face, QrCode, Scraps } from '../party/pieces.tsx';
import { wakeSound } from '../party/sound.ts';
import { Barry, Boris, Goose, Lettuce, Milkshake, Nigel, Rishi, SausageRoll, Stool, BoatFor, SusansShadow, type Mood } from './art.tsx';
import { allShout, everybody, noise, speak } from './noises.ts';
import { Play } from './Play.tsx';
import { useRoom, useTicking } from './room.ts';

// Everything in A Pint Too Farage that isn't a round (that's ./Play.tsx): the lobby, what's next, who won it, Barry's honours,
// and the paper.

export const Title = () => (
  <h1 className="pint-title">
    <span>A Pint Too</span> Farage
  </h1>
);

export function Screen() {
  const { view } = useRoom();
  switch (view.phase) {
    case 'lobby':
      return <Lobby />;
    case 'intro':
      return <Intro key={view.at} />;
    case 'play':
      return <Play key={view.at} />;
    case 'result':
      return <Outcome key={view.at} />;
    case 'honours':
      return <Honours key={view.at} />;
    case 'paper':
      return <Morning key={view.at} />;
  }
}

export function Mug({ view, id, className = '', children, style }: { view: View; id: PlayerId; className?: string; children?: ReactNode; style?: CSSProperties }) {
  const p = view.players.find((x) => x.id === id);
  return (
    <span className={`mug${id === view.me ? ' you' : ''}${p?.away ? ' asleep' : ''} ${className}`} style={style}>
      <Face orc={p?.orc ?? ''} />
      <b>{id === view.me ? 'You' : (p?.name ?? '?')}</b>
      {children}
    </span>
  );
}

/** Whoever it is, saying it. Barry's drawn, the orcs have got their portraits, and the politicians are cartoons. */
export function Speaker({ who, mood = 'proud' }: { who: words.Speaker; mood?: Mood }) {
  if (who === 'barry') return <Barry mood={mood} />;
  if (who === 'nigel') return <Nigel />;
  if (who === 'boris') return <Boris />;
  if (who === 'rishi') return <Rishi />;
  return <Face orc={who} />;
}
const CALLED: Record<words.Speaker, string> = { barry: 'Barry', skagrot: 'Skagrot', krug: 'Krúg', mudgut: 'Mudgut', snarlbottom: 'Snarlbottom', grizzock: 'Grizzock', vorgash: 'Vorgash', nigel: 'Nigel', boris: 'Boris', rishi: 'Rishi' };
export const Says = ({ said, mood }: { said: words.Said; mood?: Mood }) => (
  <figure className="says">
    <span className="head">
      <Speaker who={said.who} {...(mood ? { mood } : {})} />
    </span>
    <blockquote>
      <cite>{CALLED[said.who]}</cite>
      <p>{said.line}</p>
    </blockquote>
  </figure>
);

/** How many he's got on the tab, drawn. */
export const Tab = ({ n }: { n: number }) => (
  <span className="tab" role="img" aria-label={`${n} pint${n === 1 ? '' : 's'}`}>
    {Array.from({ length: n }, (_, i) => (
      <i key={i} />
    ))}
    {n === 0 && <em>nothing</em>}
  </span>
);

// ---- before

function Lobby() {
  const { view, act } = useRoom();
  const link = `${location.origin}/pint/${view.code}`;
  const [copied, setCopied] = useState(false);
  const [out, setOut] = useState<PlayerId | null>(null);
  const mine = view.host === view.me;
  const here = view.players.filter((p) => !p.away).length;
  const share = async () => {
    try {
      if ('share' in navigator) return await navigator.share({ title: 'A Pint Too Farage', text: 'Barry’s buying. He isn’t.', url: link });
      await (navigator as Navigator).clipboard.writeText(link);
      setCopied(true);
    } catch {
      // he changed his mind
    }
  };
  return (
    <>
      <Title />
      <div className="join-at">
        <QrCode text={link} />
        <div>
          <p>Get them to point a camera at it, or type</p>
          <p className="code">{view.code}</p>
          <button onClick={() => void share()}>{copied ? 'Copied' : 'Send the link'}</button>
        </div>
      </div>
      <ul className="stools">
        {Array.from({ length: MAX_PLAYERS }, (_, i) => {
          const p = view.players[i];
          return (
            <li key={p?.id ?? i} className={p ? '' : 'empty'}>
              {p ? (
                <Mug view={view} id={p.id} />
              ) : (
                <span className="vacant">
                  <Stool />
                  <b>{i < MIN_PLAYERS ? 'Who’s this?' : 'If he turns up'}</b>
                </span>
              )}
              {p && p.nights > 0 && <small>{p.nights === 1 ? 'won a night' : `won ${p.nights} nights`}</small>}
              {p && mine && p.id !== view.me && (
                <button className={`out${out === p.id ? ' sure' : ''}`} aria-label={`Throw ${p.name} out`} onClick={() => (out === p.id ? act({ t: 'kick', who: p.id }) : setOut(p.id))}>
                  {out === p.id ? 'Out' : '×'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {mine ? (
        <fieldset className="length">
          <legend>Where is everybody?</legend>
          {[
            { on: true, title: 'Same room', under: 'One phone does the voices' },
            { on: false, title: 'Miles apart', under: 'They all do' },
          ].map((x) => (
            <label key={x.title} className={view.together === x.on ? 'on' : ''}>
              <input type="radio" name="together" checked={view.together === x.on} onChange={() => act({ t: 'together', on: x.on })} />
              {x.title}
              <small>{x.under}</small>
            </label>
          ))}
        </fieldset>
      ) : (
        <p className="quiet">{view.players.find((p) => p.id === view.host)?.name ?? 'The host'} starts it.</p>
      )}
      <button
        className="tap-barry"
        onClick={() => {
          wakeSound();
          setTimeout(() => speak({ who: 'barry', line: '', clip: `barry/${['oi-oi', 'just-the-one', 'hello'][Math.floor(Math.random() * 3)]!}` }, true), 120);
        }}
      >
        <Barry mood="smug" />
        <span>Tap Barry. If you can’t hear him, turn it up.</span>
      </button>
      {mine && (
        <Dock>
          <button className="main" disabled={here < MIN_PLAYERS} onClick={() => act({ t: 'start' })}>
            {here < MIN_PLAYERS ? 'You need a mate' : here === 2 ? 'Start, just the two of you' : 'Start, all three of you'}
          </button>
        </Dock>
      )}
    </>
  );
}

// ---- what's next

const PICTURE: Record<MiniId, ReactNode> = {
  milk: (
    <>
      <Nigel look="hit" />
      <Milkshake />
      <Boris />
    </>
  ),
  pour: <PintGlass />,
  spin: (
    <>
      <Boris />
      <Rishi />
    </>
  ),
  harbour: <BoatFor cargo="flamingo" hull="red" form={false} />,
  hide: (
    <>
      <Barry mood="panic" />
      <SusansShadow />
    </>
  ),
  roll: (
    <>
      <SausageRoll />
      <Lettuce droop={false} />
    </>
  ),
  order: <Stool />,
};
function PintGlass() {
  return (
    <svg className="doodle" viewBox="0 0 200 200" aria-hidden="true">
      <g stroke="#1d1a16" strokeWidth="5" strokeLinejoin="round">
        <path fill="#d98a1f" d="M58 52h84l-10 136H68z" />
        <path fill="#fff6e6" d="M54 56c-8-22 16-34 30-22 8-18 36-16 40 2 18-8 32 8 22 24-10 12-82 10-92-4z" />
        <path fill="none" stroke="#fff6e6" d="M76 80l6 90" opacity=".6" />
      </g>
    </svg>
  );
}

/** Ready, and who isn't. */
function Ready({ children }: { children: string }) {
  const { view, act } = useRoom();
  const seats = view.round?.seats ?? view.players.map((p) => p.id);
  const said = view.ready.includes(view.me);
  const slow = view.players.filter((p) => seats.includes(p.id) && !p.away && !view.ready.includes(p.id));
  return (
    <Dock>
      <button
        className="main"
        disabled={said}
        onClick={() => {
          noise('click');
          act({ t: 'ready', at: view.at });
        }}
      >
        {said ? `Waiting for ${slow.map((p) => p.name).join(' and ') || 'the bell'}` : children}
      </button>
    </Dock>
  );
}

function Intro() {
  const { view, aloud } = useRoom();
  const r = view.round!;
  const game = words.GAMES[r.mini];
  useEffect(() => {
    const t = setTimeout(() => speak(r.said, aloud), 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <p className="round-no">
        {view.no === view.rounds - 1 ? 'Last orders. Double pints.' : `Round ${view.no + 1} of ${view.rounds}`}
      </p>
      <h1 className="game-title">{game.title}</h1>
      <div className={`picture for-${r.mini}`} aria-hidden="true">
        {PICTURE[r.mini]}
      </div>
      <p className="brief">{game.brief}</p>
      <ul className="how-to">
        {game.how.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {r.twistName && (
        <p className="twist">
          <b>{r.twistName}</b> {r.twistLine}
        </p>
      )}
      <Says said={r.said} />
      <Ready>I’m ready</Ready>
    </>
  );
}

// ---- how it went

export const inWords = (mini: MiniId, score: number): string => {
  switch (mini) {
    case 'roll':
      return `£${(score / 100).toFixed(2)}`;
    case 'hide':
      return `${score.toFixed(1)}s`;
    case 'order':
      return `${score} shout${score === 1 ? '' : 's'}`;
    default:
      return `${score}`;
  }
};

function Outcome() {
  const { view, aloud } = useRoom();
  const r = view.result;
  useEffect(() => {
    if (!r) return;
    everybody(r.winner ? 'party/cheer' : 'party/groan', aloud, 0.6);
    const t = setTimeout(() => speak(r.said, aloud), 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!r) return null;
  const name = (id: PlayerId | null) => view.players.find((p) => p.id === id)?.name ?? 'Nobody';
  const won = r.winner === view.me;
  return (
    <>
      {won && <Scraps />}
      <p className="round-no">{words.GAMES[r.mini].title}</p>
      <h1 className="game-title">{r.winner === null ? 'Nobody won' : won ? 'You won' : `${name(r.winner)} won`}</h1>
      <ol className="scores">
        {r.table.map((row, i) => (
          <li key={row.who} className={row.who === view.me ? 'me' : ''} style={{ '--i': i } as CSSProperties}>
            <Face orc={view.players.find((p) => p.id === row.who)?.orc ?? ''} />
            <b>{row.who === view.me ? 'You' : name(row.who)}</b>
            <span>{inWords(r.mini, row.score)}</span>
            <Tab n={row.pints} />
          </li>
        ))}
      </ol>
      {r.double && <p className="twist"><b>Last orders</b> Pints were double. Barry’s idea.</p>}
      <Says said={r.said} mood={r.winner === null ? 'weepy' : 'shout'} />
      <section className="on-tab">
        <h2>On the tab</h2>
        {[...view.players]
          .sort((a, b) => b.pints - a.pints)
          .map((p) => (
            <p key={p.id}>
              <b>{p.id === view.me ? 'You' : p.name}</b> <Tab n={p.pints} />
            </p>
          ))}
      </section>
      <Ready>{view.no === view.rounds - 1 ? 'Who’s won, then?' : 'Next'}</Ready>
    </>
  );
}

function Honours() {
  const { view, aloud, now } = useRoom();
  const [shown, setShown] = useState(0);
  useTicking(1_000);
  void now;
  useEffect(() => {
    everybody('party/drumroll', aloud, 0.7);
    const timers = view.honours.map((_, i) =>
      setTimeout(() => {
        setShown(i + 1);
        everybody('party/horn', aloud, 0.7);
      }, 1_900 + i * 2_600),
    );
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <p className="round-no">Before anybody goes home</p>
      <h1 className="game-title">Barry’s Honours</h1>
      <Says said={{ who: 'barry', line: view.honours.length > 0 ? 'They’re a pint each, they’re official, and I’ve written them on a crisp packet.' : 'Nobody’s earned one. I’ve given it to the dog.' }} mood="smug" />
      <ol className="honours">
        {view.honours.map((h, i) => (
          <li key={h.title} className={i < shown ? 'in' : ''} aria-hidden={i >= shown}>
            <Mug view={view} id={h.who} />
            <div>
              <h2>{h.title}</h2>
              <p>{h.why}</p>
              <small>and a pint</small>
            </div>
          </li>
        ))}
      </ol>
      <Ready>Get the paper</Ready>
    </>
  );
}

// ---- the morning after

function Morning() {
  const { view, act, aloud } = useRoom();
  const paper = view.paper;
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    everybody('barry/shutter', aloud, 0.7);
    if (view.champion) setTimeout(() => allShout(aloud), 700);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!paper) return null;
  const sorted = [...view.players].sort((a, b) => b.pints - a.pints);
  const champ = view.players.find((p) => p.id === view.champion);
  const face = (id: PlayerId | null) => view.players.find((p) => p.id === id)?.orc ?? null;
  const lead = face(paper.lead.who);
  return (
    <>
      {view.champion === view.me && <Scraps />}
      <article className="herald-front">
        <header>
          <p className="ears">
            <span>{paper.price}</span>
            <span>{paper.weather}</span>
          </p>
          <h1>The Gutter Herald</h1>
          <p className="yours">{paper.yours[view.me]}</p>
        </header>
        <section className="splash-story">
          <p className="kicker">{paper.lead.kicker}</p>
          <h2>{paper.lead.head}</h2>
          <div className="photo">{lead ? <Face orc={lead} size={400} /> : <Goose />}</div>
          <p>{paper.lead.body}</p>
        </section>
        <section className="final" aria-label="Final score">
          <h3>{champ ? `${champ.name} wins it` : 'It’s a draw, and an inquiry'}</h3>
          {sorted.map((p) => (
            <p key={p.id}>
              <b>{p.name}</b> <Tab n={p.pints} />
              {p.nights > 0 && <small>{p.nights === 1 ? '1 night' : `${p.nights} nights`}</small>}
            </p>
          ))}
        </section>
        <div className="columns">
          {paper.stories.map((s) => (
            <section key={s.head}>
              <h3>{s.head}</h3>
              <p>{s.body}</p>
            </section>
          ))}
        </div>
        <aside className="column-inches">
          <Barry mood="smug" />
          <div>
            <h3>Barry writes</h3>
            <p>{paper.barry}</p>
          </div>
        </aside>
        <ul className="small-ads" aria-label="Small ads">
          {paper.ads.map((ad) => (
            <li key={ad}>{ad}</li>
          ))}
        </ul>
        <p className="small-print">
          <b>Correction.</b> {paper.correction}
        </p>
        <p className="small-print">This is a parody. None of these politicians said or did any of it, in this pub or any other.</p>
      </article>
      <OtherGame>There are other games. They need more of you.</OtherGame>
      <Dock>
        <button className="main" onClick={() => act({ t: 'start' })}>
          Same again
        </button>
      </Dock>
    </>
  );
}
