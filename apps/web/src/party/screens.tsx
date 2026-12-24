import { useEffect, useState } from 'react';
import { content } from '@orc/content';
import { MIN_PLAYERS, NOBODY, orcName, type PlayerId, type View } from '@orc/party';
import { bareFace, Portrait } from '../Portrait.tsx';
import { buzz, honk } from './sound.ts';
import { Laws, listed, MySecret, nameOf, Noises, orcOf, Secret, type Act } from './furniture.tsx';
import { moatMs } from './score.ts';
import { Tutorial } from './Tutorial.tsx';

// One screen for each phase of the party (#83). The game happens in the room: a phone says who should be
// talking, holds what only its owner may see, and otherwise gets out of the way.

interface Props {
  view: View;
  /** Add it to one of the room's times to get this phone's. */
  skew: number;
  act: Act;
}

export function Screen(props: Props) {
  const { view } = props;
  switch (view.phase) {
    case 'lobby':
      return <Lobby {...props} />;
    case 'moat':
      return <Moat key={view.game} {...props} />;
    case 'paper':
      return <LastEdition {...props} />;
    default:
      return (
        <>
          {!view.you && <p className="notice">You’re watching this one. You’re in from the next game.</p>}
          <Phase {...props} />
          <Waiting {...props} />
        </>
      );
  }
}

function Phase(props: Props) {
  switch (props.view.phase) {
    case 'deal':
      return <Deal {...props} />;
    case 'intros':
      return <Intros {...props} />;
    case 'crisis':
      return <CrisisRead {...props} />;
    case 'row':
    case 'plan':
      return <Row {...props} />;
    case 'deeds':
      return <Deeds {...props} />;
    case 'result':
      return <ResultScreen key={props.view.round} {...props} />;
    case 'bills':
      return <Bills key={props.view.round} {...props} />;
    case 'ballot':
      return <Ballot {...props} />;
    case 'law':
      return <NewLaw {...props} />;
    case 'last-row':
      return <LastRow {...props} />;
    case 'accuse':
      return <Accuse {...props} />;
    default:
      return null;
  }
}

/** Who everyone's waiting for, and the host's way past somebody who's gone to the toilet. */
function Waiting({ view, act }: Props) {
  const { waiting, me, host, phase } = view;
  const mine = waiting.includes(me);
  const others = waiting.filter((id) => id !== me);
  const [sure, setSure] = useState('');
  const place = `${phase}.${view.round}.${view.intro}`;
  const everyone = ['deal', 'deeds', 'bills', 'ballot', 'accuse'].includes(phase);
  return (
    <footer className="waiting">
      {!mine && everyone && others.length > 0 && <p>Waiting for {listed(others.map((id) => (view.players.find((p) => p.id === id)?.away ? `${nameOf(view, id)}, whose phone’s asleep` : nameOf(view, id))))}.</p>}
      {host === me && !(mine && others.length === 0) && (
        <button className="link" onClick={() => (sure === place ? (setSure(''), act({ t: 'force', phase })) : setSure(place))}>
          {sure === place ? 'Sure? Tap again to move everyone on' : 'Move on without waiting'}
        </button>
      )}
    </footer>
  );
}

const Face = ({ orc, size }: { orc: string; size: number }) => (
  <span className="newsprint face">
    <Portrait face={bareFace(orc)} name={orcName(orc)} size={size} />
  </span>
);

// ---- before the game

function Lobby({ view, act }: Props) {
  const link = `${location.origin}/party/${view.code}`;
  const [copied, setCopied] = useState(false);
  const isHost = view.host === view.me;
  const missing = MIN_PLAYERS - view.players.filter((p) => !p.away).length;
  const share = async () => {
    try {
      if ('share' in navigator) return await navigator.share({ title: 'Moat Means Moat', text: 'Get in the Cabinet.', url: link });
      await (navigator as Navigator).clipboard.writeText(link);
      setCopied(true);
    } catch {
      // he changed his mind
    }
  };
  return (
    <>
      <h1 className="nameplate-title">Moat Means Moat</h1>
      <p className="room-code">
        <span>Room</span> <strong>{view.code}</strong>
      </p>
      <div className="join-at">
        <p>
          Go to <b>{location.host}/party</b>
        </p>
        <button onClick={() => void share()}>{copied ? 'Link copied' : 'Or send them the link'}</button>
      </div>
      <h2 className="rule">In the Cabinet</h2>
      <ul className="lads">
        {view.players.map((p) => (
          <li key={p.id} className={p.away ? 'away' : ''}>
            <span>
              {p.name}
              {p.id === view.me && ' (you)'}
              {p.away && ' (phone asleep)'}
            </span>
            {isHost && p.id !== view.me && (
              <button className="link" onClick={() => act({ t: 'kick', who: p.id })} aria-label={`Take ${p.name} off the list`}>
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
      <Tutorial view={view} act={act} className="watch" label="Never played? Watch this (1 minute)" />
      {isHost ? (
        <>
          <Length view={view} act={act} />
          <button className="main" disabled={missing > 0} onClick={() => act({ t: 'start' })}>
            {missing > 0 ? `${missing} more and you can start` : 'Everyone’s here. Start'}
          </button>
        </>
      ) : (
        <p className="standfirst">{nameOf(view, view.host)} starts it when everyone’s in.</p>
      )}
      <Noises view={view} act={act} />
      <details className="how">
        <summary>How it works</summary>
        <ol>
          <li>You each get an orc to play, a pointless job and a secret.</li>
          <li>There’s a crisis. Somebody reads it out, and you all argue about it as your orcs. Your phone whispers something for you to do.</li>
          <li>The Chair picks a plan and who to send. Each orc who’s sent secretly does his bit or wrecks it. One wrecker’s enough.</li>
          <li>Then you pass a law. It’s real, it’s for the rest of the game, and anyone can snitch.</li>
          <li>At the end you decide who’s the goose, and throw him in the moat.</li>
        </ol>
      </details>
    </>
  );
}

function Length({ view, act }: Pick<Props, 'view' | 'act'>) {
  return (
    <fieldset className="length">
      <legend>How long have you got?</legend>
      {([3, 4] as const).map((n) => (
        <label key={n} className={view.crises === n ? 'on' : ''}>
          <input type="radio" name="crises" checked={view.crises === n} onChange={() => act({ t: 'crises', n })} />
          {n} crises<small>about {n === 3 ? 20 : 25} minutes</small>
        </label>
      ))}
    </fieldset>
  );
}

function Deal({ view, act }: Props) {
  const you = view.you;
  if (!you) return <p className="standfirst">They’re finding out who they are.</p>;
  const card = content.cast.find((c) => c.id === you.orc)!;
  const ready = !view.waiting.includes(view.me);
  return (
    <>
      <p className="kicker">Tonight, you are</p>
      <div className="orc-card">
        <Face orc={you.orc} size={132} />
        <div>
          <h1>{card.name}</h1>
          {/* Not for the ones that are said how they're spelt. */}
          {card.sayAs.toLowerCase() !== card.name.toLowerCase() && <p className="say">Say it “{card.sayAs}”</p>}
          <p>{you.job}</p>
        </div>
      </div>
      <p>
        <b>Play him</b> {you.manner.charAt(0).toLowerCase() + you.manner.slice(1)}. He’s always saying, “{card.catchphrase.replaceAll("'", '’')}”
      </p>
      {view.twist && (
        <p className="notice">
          <b>{view.twist.title}.</b> {view.twist.text}
        </p>
      )}
      <Secret label="Your secret. Don’t let anyone see">
        <MySecret view={view} />
      </Secret>
      <Laws view={view} />
      <button className="main" disabled={ready} onClick={() => act({ t: 'ready' })}>
        {ready ? 'You’re ready' : 'I know who I am'}
      </button>
    </>
  );
}

function Intros({ view, act }: Props) {
  const mine = view.intro === view.me;
  const p = view.players.find((x) => x.id === view.intro)!;
  if (mine) {
    return (
      <>
        <p className="kicker">You’re up. Say it like you mean it</p>
        <blockquote className="script">
          <p>
            “I’m {orcName(view.you!.orc)}, {view.you!.job}.
          </p>
          <p>{view.you!.reason}”</p>
        </blockquote>
        <p className="quiet">Finish the sentence however you like. {view.you!.manner}.</p>
        <button className="main" onClick={() => act({ t: 'next' })}>
          I’ve said my piece
        </button>
      </>
    );
  }
  const next = view.seats[view.seats.indexOf(view.intro!) + 1];
  return (
    <>
      <p className="kicker">Eyes up. Phones down</p>
      <div className="orc-card">
        <Face orc={p.orc} size={132} />
        <div>
          <h1>{orcName(p.orc)}</h1>
          <p>
            {p.name}, {p.job}
          </p>
        </div>
      </div>
      <p className="standfirst">He’s telling the Cabinet why he voted Leave.{next === view.me && ' You’re next.'}</p>
      <Laws view={view} />
    </>
  );
}

// ---- a crisis

function CrisisRead({ view, act }: Props) {
  const c = view.crisis!;
  if (view.reader === view.me) {
    return (
      <>
        <p className="kicker">Read this out loud, as your orc</p>
        <h1 className="headline">{c.headline}</h1>
        <p className="aloud">{c.text}</p>
        <button className="main" onClick={() => act({ t: 'next' })}>
          Start the row
        </button>
      </>
    );
  }
  return (
    <>
      <p className="kicker">Crisis {view.round}</p>
      <h1 className="headline">{c.headline}</h1>
      <p className="standfirst">{nameOf(view, view.reader)} has the details. Listen to him.</p>
      {view.chair === view.me && <p className="notice">You’re the Chair for this one. When they’ve finished shouting, you decide.</p>}
    </>
  );
}

/** Seconds left on the room's clock. */
function useSeconds(deadline: number | null, skew: number): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (deadline === null) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [deadline]);
  return deadline === null ? 0 : Math.max(0, Math.ceil((deadline + skew - now) / 1000));
}

function Clock({ view, skew }: Pick<Props, 'view' | 'skew'>) {
  const s = useSeconds(view.deadline, skew);
  if (view.deadline === null) return <p className="clock over">Time’s up</p>;
  return (
    <p className={`clock${s <= 10 ? ' last' : ''}`} role="timer">
      {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}
    </p>
  );
}

function Row({ view, skew, act }: Props) {
  const c = view.crisis!;
  const chair = view.chair === view.me;
  const [more, setMore] = useState(false);
  return (
    <>
      <Clock view={view} skew={skew} />
      <h1 className="headline small">{c.headline}</h1>
      {/* The cover never says there's a bribe under it. */}
      {view.whisper && (
        <Secret label="A word in your ear">
          <span>{view.whisper}</span>
          {view.bribe && <span className="bribe">{view.bribe}</span>}
        </Secret>
      )}
      {chair ? (
        <Decide view={view} act={act} />
      ) : (
        <>
          <p className="standfirst">
            {view.phase === 'row' ? 'Argue about it. ' : 'That’s enough. '}
            {nameOf(view, view.chair)} is the Chair, and {view.phase === 'row' ? 'he’ll decide' : 'he’s deciding'} what to do and who to send.
          </p>
          <ol className="plans" type="A">
            {c.plans.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
        </>
      )}
      <button className="link" onClick={() => setMore(!more)} aria-expanded={more}>
        {more ? 'Hide the details' : 'What was the crisis again?'}
      </button>
      {more && <p>{c.text}</p>}
    </>
  );
}

function Decide({ view, act }: Pick<Props, 'view' | 'act'>) {
  const [plan, setPlan] = useState<0 | 1 | null>(null);
  const [crew, setCrew] = useState<PlayerId[]>([]);
  const n = view.crewSize;
  const toggle = (id: PlayerId) => setCrew(crew.includes(id) ? crew.filter((x) => x !== id) : [...crew, id].slice(-n));
  return (
    <section className="decide">
      <p className="notice">You’re the Chair. {view.phase === 'row' ? 'Let them shout, then decide. You can do it before the time’s up.' : 'They’re all looking at you. Decide.'}</p>
      <h2>What’s the plan?</h2>
      <div className="picks">
        {view.crisis!.plans.map((p, i) => (
          <button key={p} type="button" className={plan === i ? 'on' : ''} aria-pressed={plan === i} onClick={() => setPlan(i as 0 | 1)}>
            {p}
          </button>
        ))}
      </div>
      <h2>Who’s going? Pick {n}</h2>
      <div className="picks two">
        {view.seats.map((id) => {
          const bad = view.history.filter((h) => h.crew.includes(id) && h.wreckers > 0).length;
          return (
            <button key={id} type="button" className={crew.includes(id) ? 'on' : ''} aria-pressed={crew.includes(id)} onClick={() => toggle(id)}>
              {orcOf(view, id)}
              <small>
                {id === view.me ? 'you' : view.players.find((p) => p.id === id)?.name}
                {bad > 0 && `, on ${bad} disaster${bad > 1 ? 's' : ''}`}
              </small>
            </button>
          );
        })}
      </div>
      <button className="main" disabled={plan === null || crew.length !== n} onClick={() => act({ t: 'plan', plan: plan!, crew })}>
        {plan === null ? 'Pick a plan' : crew.length !== n ? `Pick ${n - crew.length} more to send` : 'Send them'}
      </button>
    </section>
  );
}

function Deeds({ view, act }: Props) {
  // The same thumb in the same place would give him away, so the two swap about.
  const [flip] = useState(() => Math.random() < 0.5);
  const sent = view.crew.includes(view.me);
  const done = !view.waiting.includes(view.me);
  const names = listed(view.crew.map((id) => nameOf(view, id)));
  if (!view.you || done) {
    return (
      <>
        <p className="kicker">{view.crisis!.plans[view.plan!]}</p>
        <h1 className="headline">Off they go</h1>
        <p className="standfirst">{names} {sent && view.you ? 'are on it. Look innocent.' : 'are on it. Watch their faces.'}</p>
      </>
    );
  }
  if (!sent) {
    return (
      <>
        <p className="kicker">Side bet, for a turnip</p>
        <h1 className="headline">How’s this going to go?</h1>
        <p className="standfirst">
          {names} are going. The plan: “{view.crisis!.plans[view.plan!]}.”
        </p>
        <div className={`choices${flip ? ' flip' : ''}`}>
          <button onClick={() => act({ t: 'bet', disaster: false })}>It’ll be fine</button>
          <button onClick={() => act({ t: 'bet', disaster: true })}>Disaster</button>
        </div>
        <p className="quiet">Everyone sees what you bet, once it’s over.</p>
      </>
    );
  }
  return (
    <>
      <p className="kicker">You’ve been sent</p>
      <h1 className="headline">What do you do?</h1>
      <p className="standfirst">The plan: “{view.crisis!.plans[view.plan!]}.” Nobody will know it was you. They’ll only know how many.</p>
      <Secret label="Choose in secret">
        <span>{view.you.goose ? 'You’re a goose. Wrecking it is rather the point, but they do keep count.' : 'You’re an orc. If anyone wrecks it, it’s a disaster.'}</span>
        {view.bribe && <span className="bribe">{view.bribe}</span>}
      </Secret>
      <div className={`choices${flip ? ' flip' : ''}`}>
        <button onClick={() => act({ t: 'deed', wreck: false })}>Do your bit</button>
        <button onClick={() => act({ t: 'deed', wreck: true })}>Wreck it</button>
      </div>
    </>
  );
}

function ResultScreen({ view, act }: Props) {
  const r = view.result!;
  const bad = r.wreckers > 0;
  const chair = view.chair === view.me;
  const backed = (disaster: boolean) => r.bets.filter((b) => b.disaster === disaster).map((b) => nameOf(view, b.who));
  return (
    <>
      <p className="kicker">{chair ? 'Read this one out, Chair' : `${nameOf(view, view.chair)} has the news`}</p>
      <h1 className={`stamp${bad ? ' bad' : ''}`}>{bad ? 'Disaster' : 'Sorted'}</h1>
      <p className="aloud">{r.text}</p>
      <p>
        <b>
          {bad
            ? r.wreckers === r.crew.length
              ? `All ${r.crew.length} of them wrecked it. All of them.`
              : `${r.wreckers === 1 ? 'One of them' : `${r.wreckers} of them`} wrecked it.`
            : 'Everybody did his bit. Suspicious.'}
        </b>{' '}
        Sent: {listed(r.crew.map((id) => nameOf(view, id)))}.
      </p>
      {r.bets.length > 0 && (
        <p>
          {backed(true).length > 0 && `Bet on a disaster: ${listed(backed(true))}. `}
          {backed(false).length > 0 && `Thought it’d be fine: ${listed(backed(false))}.`}
        </p>
      )}
      <h2 className="rule">Why everyone was being so weird</h2>
      <ul className="weird">
        {r.whispers.map((w) => (
          <li key={w.who}>
            <b>{nameOf(view, w.who)}</b> <span>{w.told}</span>
          </li>
        ))}
      </ul>
      {chair && (
        <button className="main" onClick={() => act({ t: 'next' })}>
          {view.round >= view.crises ? 'On to the goose' : 'Pass a law about it'}
        </button>
      )}
    </>
  );
}

// ---- the law

function Bills({ view, act }: Props) {
  const [trigger, setTrigger] = useState<string | null>(null);
  const [penalty, setPenalty] = useState<string | null>(null);
  const done = !view.waiting.includes(view.me);
  if (!view.hand || done) {
    return (
      <>
        <p className="kicker">Something must be done</p>
        <h1 className="headline">{view.hand ? 'Your bill’s in' : 'They’re writing laws'}</h1>
        <p className="standfirst">The best one becomes the law, for real, until the game ends.</p>
      </>
    );
  }
  return (
    <>
      <p className="kicker">Something must be done</p>
      <h1 className="headline small">Write a law</h1>
      <h2>Anyone who…</h2>
      <Picks items={view.hand.triggers} on={trigger} pick={setTrigger} />
      <h2>…must</h2>
      <Picks items={view.hand.penalties} on={penalty} pick={setPenalty} />
      <button className="main" disabled={!trigger || !penalty} onClick={() => act({ t: 'bill', trigger: trigger!, penalty: penalty! })}>
        Put it to the Cabinet
      </button>
    </>
  );
}

const Picks = ({ items, on, pick }: { items: string[]; on: string | null; pick: (item: string) => void }) => (
  <div className="picks">
    {items.map((t) => (
      <button key={t} type="button" className={on === t ? 'on' : ''} aria-pressed={on === t} onClick={() => pick(t)}>
        {t}
      </button>
    ))}
  </div>
);

function Ballot({ view, act }: Props) {
  return (
    <>
      <p className="kicker">All those in favour</p>
      <h1 className="headline small">Which one’s the law?</h1>
      <div className="picks">
        {view.bills.map((b, i) => (
          <button key={b.text} type="button" disabled={b.mine || !view.you} className={view.ballot === i ? 'on' : ''} aria-pressed={view.ballot === i} onClick={() => act({ t: 'ballot', bill: i })}>
            {b.text}
            {b.mine && <small>yours, so you can’t</small>}
          </button>
        ))}
      </div>
    </>
  );
}

function NewLaw({ view, act }: Props) {
  const law = view.laws.at(-1)!;
  return (
    <>
      <p className="kicker">It’s the law</p>
      <h1 className="headline">{law.text}</h1>
      <p className="standfirst">
        {law.by === view.me ? 'You wrote this. Read it out, slowly, and enjoy it.' : `${nameOf(view, law.by)} wrote this. It starts now. Anyone can snitch.`}
      </p>
      {law.by === view.me && (
        <button className="main" onClick={() => act({ t: 'next' })}>
          So it is written
        </button>
      )}
    </>
  );
}

// ---- the goose

function Evidence({ view }: Pick<Props, 'view'>) {
  return (
    <section>
      <h2 className="rule">The evidence</h2>
      <ul className="evidence">
        {view.history.map((h) => (
          <li key={h.headline}>
            <b>{h.headline}</b>
            <span>
              {listed(h.crew.map((id) => nameOf(view, id)))}. {h.wreckers === 0 ? 'Nobody wrecked it.' : h.wreckers === 1 ? 'One of them wrecked it.' : `${h.wreckers} of them wrecked it.`}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LastRow({ view, skew, act }: Props) {
  return (
    <>
      <Clock view={view} skew={skew} />
      <h1 className="headline">Which one of you is a goose?</h1>
      <p className="standfirst">Point fingers. Make speeches. When the time’s up, somebody’s going in the moat.</p>
      <Evidence view={view} />
      {view.chair === view.me && (
        <button className="main" onClick={() => act({ t: 'next' })}>
          Enough. Vote now
        </button>
      )}
    </>
  );
}

function Accuse({ view, act }: Props) {
  const others = view.seats.filter((id) => id !== view.me);
  if (!view.you) return <h1 className="headline">They’re voting</h1>;
  return (
    <>
      <p className="kicker">In secret</p>
      <h1 className="headline small">Who goes in the moat?</h1>
      <div className="picks two">
        {others.map((id) => (
          <button key={id} type="button" className={view.accused === id ? 'on' : ''} aria-pressed={view.accused === id} onClick={() => act({ t: 'accuse', who: id })}>
            {orcOf(view, id)}
            <small>{view.players.find((p) => p.id === id)?.name}</small>
          </button>
        ))}
      </div>
      <div className="picks">
        <button type="button" className={view.accused === NOBODY ? 'on' : ''} aria-pressed={view.accused === NOBODY} onClick={() => act({ t: 'accuse', who: NOBODY })}>
          Nobody’s a goose. We did this ourselves
        </button>
      </div>
      {view.accused ? <p className="quiet">You can change your mind until the last vote’s in.</p> : null}
      <Evidence view={view} />
    </>
  );
}

/** The moat: who, then a wait, then what he was. */
function Moat({ view, act }: Props) {
  const e = view.ending!;
  const [shown, setShown] = useState(0);
  // As it was when they voted: the speaker going to sleep mustn't start it again.
  const [ms] = useState(() => moatMs(view));
  useEffect(() => {
    const t = [setTimeout(() => setShown(1), ms.who), setTimeout(() => setShown(2), ms.what)];
    return () => t.forEach(clearTimeout);
  }, [ms]);
  const goose = e.thrown !== null && e.geese.includes(e.thrown);
  useEffect(() => {
    if (shown !== 2) return;
    buzz(goose ? [100, 60, 100, 60, 400] : 300);
    if (goose && view.speaker === null && view.me === view.host) honk();
  }, [shown, goose, view.me, view.host, view.speaker]);
  const p = view.players.find((x) => x.id === e.thrown);
  const verdict = p
    ? goose
      ? { word: 'He floats', text: `${orcName(p.orc)} is a goose.` }
      : { word: 'He sinks', text: `${orcName(p.orc)} is an orc. He was always an orc.${e.geese.length === 0 ? ' There was never a goose.' : ''}` }
    : e.geese.length === 0
      ? { word: 'Silence', text: 'And nobody was a goose. You did this to yourselves.' }
      : { word: 'Honk', text: `${listed(e.geese.map((id) => nameOf(view, id)))} ${e.geese.length > 1 ? 'were geese' : 'was a goose'}. Dry as a bone.` };
  return (
    <section className="moat" aria-live="polite">
      <p className="kicker">The Cabinet has decided</p>
      {shown === 0 && <h1 className="headline">Into the moat goes…</h1>}
      {shown > 0 && (
        <>
          {p ? (
            <>
              <Face orc={p.orc} size={190} />
              <h1 className="headline">{nameOf(view, p.id)}</h1>
            </>
          ) : (
            <h1 className="headline">{e.tied ? 'Nobody. You couldn’t agree' : 'Nobody'}</h1>
          )}
          {shown === 1 && <p className="standfirst">{p ? 'Splash. He says he’s not a goose. They all say that.' : 'The moat’s very still.'}</p>}
        </>
      )}
      {shown > 1 && (
        <>
          <p className={`stamp${goose ? '' : ' bad'}`}>{verdict.word}</p>
          <p className="standfirst">{verdict.text}</p>
          {view.host === view.me ? (
            <button className="main" onClick={() => act({ t: 'next' })}>
              Read the last edition
            </button>
          ) : (
            <p className="quiet">{nameOf(view, view.host)} has the paper.</p>
          )}
        </>
      )}
    </section>
  );
}

function LastEdition({ view, act }: Props) {
  const e = view.ending!;
  const won = {
    fortress: 'The fortress wins',
    geese: e.geese.length > 1 ? 'The geese win' : 'The goose wins',
    nobody: 'Nobody wins',
  }[e.winner];
  const isHost = view.host === view.me;
  return (
    <article className="last-edition">
      <header className="masthead">
        <h1>The Gutter Herald</h1>
        <p className="strap">
          <span>Last edition</span>
          <span>{won}</span>
        </p>
      </header>
      {e.paper.map((piece, i) => (
        <section key={piece.title} className={`piece${i === 0 ? ' first' : ''}${piece.reader === view.me ? ' mine' : ''}`}>
          <h2>{piece.title}</h2>
          <p className="reader">{piece.reader === view.me ? 'You read this one out' : `${nameOf(view, piece.reader)} reads this one`}</p>
          {piece.text.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </section>
      ))}
      <section className="piece">
        <h2>Turnips</h2>
        <table className="turnips">
          <thead>
            <tr>
              <th scope="col">Orc</th>
              <th scope="col">Tonight</th>
              {view.game > 1 && <th scope="col">In all</th>}
            </tr>
          </thead>
          <tbody>
            {e.score.map((s) => (
              <tr key={s.who} className={s.who === view.me ? 'me' : ''}>
                <th scope="row">
                  {nameOf(view, s.who)}
                  <small>
                    {e.geese.includes(s.who) ? 'Was a goose.' : s.aim && `${s.got ? 'Did it' : 'Didn’t manage it'}: ${s.aim}`}
                  </small>
                </th>
                <td>{s.now}</td>
                {view.game > 1 && <td>{s.total}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="piece">
        <h2>How you voted</h2>
        <ul className="weird">
          {e.votes.map((v) => (
            <li key={v.who}>
              <b>{nameOf(view, v.who)}</b> <span>{v.on === NOBODY ? 'said nobody was a goose' : `wanted ${nameOf(view, v.on)} in the moat`}</span>
            </li>
          ))}
        </ul>
      </section>
      {isHost ? (
        <>
          <Length view={view} act={act} />
          <button className="main" onClick={() => act({ t: 'again' })}>
            Another go
          </button>
          <p className="quiet">New orcs, new crises, new laws. And maybe not one goose.</p>
        </>
      ) : (
        <p className="standfirst">{nameOf(view, view.host)} can start another go.</p>
      )}
    </article>
  );
}
