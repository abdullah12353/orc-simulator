import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { content } from '@orc/content';
import { MIN_PLAYERS, NOBODY, orcName, type PlayerId, type View } from '@orc/party';
import { OtherGame } from '../games/OtherGame.tsx';
import { buzz, honk } from './sound.ts';
import { MySecret, Noises, Secret, TryNoise, type Act } from './furniture.tsx';
import { columns, Cue, Dock, Face, Goose, listed, mateOf, Mug, Mugs, nameOf, orcOf, OrcHead, PickMug, QrCode, Scraps, useMood, useReached } from './pieces.tsx';
import { moatMs, revealMs } from './score.ts';
import { Tutorial } from './Tutorial.tsx';

// One screen for each phase of the party (#83, #87). The game happens in the room: a phone says in one line
// what you should be doing, asks for one thing at a time, and otherwise gets out of the way.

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
  const { view } = props;
  switch (view.phase) {
    case 'deal':
      return <Deal key={view.game} {...props} />;
    case 'intros':
      return <Intros key={view.intro} {...props} />;
    case 'crisis':
      return <CrisisRead key={view.round} {...props} />;
    case 'row':
    case 'plan':
      return <Row key={view.round} {...props} />;
    case 'deeds':
      return <Deeds key={view.round} {...props} />;
    case 'result':
      return <ResultScreen key={view.round} {...props} />;
    case 'bills':
      return <Bills key={view.round} {...props} />;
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
  const asleep = others.filter((id) => view.players.find((p) => p.id === id)?.away).map((id) => mateOf(view, id));
  return (
    <footer className="waiting">
      {!mine && everyone && others.length > 0 && (
        <>
          <p>
            Waiting for {listed(others.map((id) => mateOf(view, id)))}.{asleep.length > 0 && ` Wake ${listed(asleep)}’s phone up.`}
          </p>
          <div className="mugs tiny" aria-hidden="true">
            {view.seats.map((id) => (
              <Mug key={id} view={view} id={id} className={waiting.includes(id) ? 'pending' : 'done'} />
            ))}
          </div>
        </>
      )}
      {host === me && !mine && others.length > 0 && (
        <button className="link" onClick={() => (sure === place ? (setSure(''), act({ t: 'force', phase })) : setSure(place))}>
          {sure === place ? 'Sure? Tap again to move everyone on' : 'Move on without waiting'}
        </button>
      )}
    </footer>
  );
}

// ---- before the game

function Lobby({ view, act }: Props) {
  useMood('paper');
  const link = `${location.origin}/party/${view.code}`;
  const [copied, setCopied] = useState(false);
  const [out, setOut] = useState<PlayerId | null>(null);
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
      <p className="quiet by-hand">
        No camera? Go to <b>{location.host}/party</b>
      </p>
      <h2 className="rule">
        In the Cabinet <span>{view.players.length} of 8</span>
      </h2>
      <ul className="lads">
        {view.players.map((p) => (
          <li key={p.id}>
            <Mug view={view} id={p.id} />
            {p.away && <small>phone asleep</small>}
            {isHost && p.id !== view.me && (
              <button
                className={out === p.id ? 'out sure' : 'out'}
                onClick={() => (out === p.id ? (setOut(null), act({ t: 'kick', who: p.id })) : setOut(p.id))}
                aria-label={out === p.id ? `Sure? Tap again to throw ${p.name} out` : `Take ${p.name} off the list`}
              >
                {out === p.id ? 'Out?' : '×'}
              </button>
            )}
          </li>
        ))}
        {Array.from({ length: Math.max(0, MIN_PLAYERS - view.players.length) }, (_, i) => (
          <li key={`empty${i}`} className="empty" aria-hidden="true">
            <span className="mug">
              <span className="face" />
              <b>Empty</b>
            </span>
          </li>
        ))}
      </ul>
      <Tutorial view={view} act={act} className="watch" label="Never played? Watch this (1 minute)" />
      {isHost && <Length view={view} act={act} />}
      <Noises view={view} act={act} />
      <details className="how">
        <summary>Rather read how it works?</summary>
        <ol>
          <li>You each get an orc to play, a pointless job and a secret. One of you might be a goose.</li>
          <li>There’s a crisis. You all argue about it as your orcs. Your phone whispers something for you to do.</li>
          <li>The Chair picks a plan and who to send. Each orc who’s sent secretly does his bit or wrecks it. One wrecker’s enough.</li>
          <li>Then you pass a law. It’s real, it’s for the rest of the game, and anyone can snitch.</li>
          <li>At the end you decide who’s the goose, and throw him in the moat.</li>
        </ol>
      </details>
      <Dock>
        {isHost ? (
          <button className="main" disabled={missing > 0} onClick={() => act({ t: 'start' })}>
            {missing > 0 ? `${missing} more and you can start` : 'Everyone’s here. Start'}
          </button>
        ) : (
          <p className="standfirst">You’re in. {mateOf(view, view.host)} starts it when everyone’s here.</p>
        )}
      </Dock>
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
          {n === 3 ? 20 : 25} minutes<small>{n} crises</small>
        </label>
      ))}
    </fieldset>
  );
}

/** Who you are, then your secret, then the law: one at a time, because it's the first thing anybody sees. */
function Deal({ view, act }: Props) {
  const [step, setStep] = useState(0);
  const [seen, setSeen] = useState(false);
  const you = view.you;
  const ready = !view.waiting.includes(view.me);
  useMood(you && !ready && step === 1 ? 'ink' : 'paper');
  useEffect(() => {
    void scrollTo(0, 0);
  }, [step]);
  if (!you) return <p className="standfirst">They’re finding out who they are.</p>;
  const card = content.cast.find((c) => c.id === you.orc)!;
  if (ready)
    return (
      <>
        <Cue tag="Hang on">They’re still reading</Cue>
        <Big orc={you.orc} under={you.job} />
        <p className="standfirst">Practise your orc. {you.manner}.</p>
      </>
    );
  const steps = (
    <p className="steps">
      <span className="sr">Step {step + 1} of 3</span>
      {[0, 1, 2].map((i) => (
        <i key={i} className={i <= step ? 'on' : ''} />
      ))}
    </p>
  );
  if (step === 0)
    return (
      <>
        {steps}
        <Cue tag="Tonight">You are</Cue>
        <Big orc={you.orc} under={you.job} />
        <p className="play-him">
          <b>Play him</b> {you.manner.charAt(0).toLowerCase() + you.manner.slice(1)}. He’s always saying, “{card.catchphrase.replaceAll("'", '’')}”
          {/* Not for the ones that are said how they're spelt. */}
          {card.sayAs.toLowerCase() !== card.name.toLowerCase() && <small>You say it “{card.sayAs}”.</small>}
        </p>
        <Dock>
          <button className="main" onClick={() => setStep(1)}>
            That’s me
          </button>
        </Dock>
      </>
    );
  if (step === 1)
    return (
      <>
        {steps}
        <Cue tag="Secret">Don’t let anyone see this one</Cue>
        <h1 className="headline">Orc or goose?</h1>
        <Secret label="Your secret" onSeen={() => setSeen(true)}>
          <MySecret view={view} />
        </Secret>
        <Dock>
          <button className="main" disabled={!seen} onClick={() => setStep(2)}>
            {seen ? 'Got it' : 'Have a look first'}
          </button>
        </Dock>
      </>
    );
  return (
    <>
      {steps}
      <Cue tag="The law">It’s real, and it starts now</Cue>
      {view.laws.map((l) => (
        <Decree key={l.text}>{l.text}</Decree>
      ))}
      <p className="standfirst">Break it and get caught, and you pay up. See somebody else break it? Hit Snitch.</p>
      {view.twist && (
        <p className="notice">
          <b>{view.twist.title}.</b> {view.twist.text}
        </p>
      )}
      <Dock>
        <button className="main" onClick={() => act({ t: 'ready' })}>
          I know who I am
        </button>
      </Dock>
    </>
  );
}

/** An orc, as big as the phone allows. */
const Big = ({ orc, name, under }: { orc: string; name?: string; under: string }) => (
  <div className="big-orc">
    <Face orc={orc} size={340} />
    <div>
      <h1>{orcName(orc)}</h1>
      <p>
        {name && <b>{name}, </b>}
        {under}
      </p>
    </div>
  </div>
);

/** A law, nailed to the gate. */
const Decree = ({ children }: { children: ReactNode }) => (
  <blockquote className="decree">
    <small>By order of the Cabinet</small>
    <p>{children}</p>
  </blockquote>
);

function Intros({ view, act }: Props) {
  const mine = view.intro === view.me;
  useMood(mine ? 'red' : 'paper');
  const p = view.players.find((x) => x.id === view.intro)!;
  if (mine) {
    return (
      <>
        <Cue tag="You’re on">Say it like you mean it</Cue>
        <blockquote className="script">
          <p>
            “I’m {orcName(view.you!.orc)}, {view.you!.job}.
          </p>
          <p>{view.you!.reason}”</p>
        </blockquote>
        <p className="quiet">Finish the sentence however you like. {view.you!.manner}.</p>
        <Dock>
          <button className="main" onClick={() => act({ t: 'next' })}>
            I’ve said my piece
          </button>
        </Dock>
      </>
    );
  }
  const next = view.seats[view.seats.indexOf(view.intro!) + 1];
  return (
    <>
      <Cue tag="Look up">{p.name}’s introducing himself</Cue>
      <Big orc={p.orc} name={p.name} under={p.job} />
      <p className="standfirst">He’s telling the Cabinet why he voted Leave.{next === view.me && <b> You’re next.</b>}</p>
    </>
  );
}

// ---- a crisis

function CrisisRead({ view, act }: Props) {
  const c = view.crisis!;
  const mine = view.reader === view.me;
  useMood(mine ? 'red' : 'paper');
  if (mine) {
    return (
      <>
        <Cue tag="You’re on">Read it all out, as your orc</Cue>
        <h1 className="headline">{c.headline}</h1>
        <p className="aloud">{c.text}</p>
        <Dock>
          <button className="main" onClick={() => act({ t: 'next' })}>
            Start the row
          </button>
        </Dock>
      </>
    );
  }
  return (
    <>
      <Cue tag="Listen">{mateOf(view, view.reader)}’s got the details</Cue>
      {/* Fresh off the press, spinning. */}
      <article className="front-page">
        <p className="name">The Gutter Herald</p>
        <p className="date">
          Crisis {view.round} of {view.crises}
        </p>
        <h1 className="headline">{c.headline}</h1>
      </article>
      {view.chair === view.me && <p className="notice">You’re the Chair for this one. When they’ve finished shouting, you decide.</p>}
    </>
  );
}

/** Milliseconds left on the room's clock. */
function useLeft(deadline: number | null, skew: number): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (deadline === null) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [deadline]);
  return deadline === null ? 0 : Math.max(0, deadline + skew - now);
}

function Clock({ view, skew }: Pick<Props, 'view' | 'skew'>) {
  const left = useLeft(view.deadline, skew);
  const s = Math.ceil(left / 1000);
  const last = view.deadline !== null && s <= 10;
  // The last three seconds, in your hand.
  useEffect(() => {
    if (last && s <= 3 && s > 0) buzz(40);
  }, [last, s]);
  if (view.deadline === null) return null;
  return (
    <div className={`clock${last ? ' last' : ''}`}>
      <p role="timer">
        {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}
      </p>
      <span className="fuse" style={{ '--left': Math.min(1, left / Math.max(1, view.deadline - view.movedAt)) } as CSSProperties} />
    </div>
  );
}

function Row({ view, skew, act }: Props) {
  const c = view.crisis!;
  const chair = view.chair === view.me;
  const arguing = view.phase === 'row';
  const [more, setMore] = useState(false);
  useMood(chair && !arguing ? 'red' : 'paper');
  return (
    <>
      <Clock view={view} skew={skew} />
      {chair ? (
        <Cue tag="You’re the Chair">{arguing ? 'Let them shout, then decide' : 'They’re all looking at you'}</Cue>
      ) : (
        <Cue tag={arguing ? 'Argue' : 'Shush'}>{arguing ? `${mateOf(view, view.chair)}’s the Chair, so work on him` : `${mateOf(view, view.chair)}’s deciding`}</Cue>
      )}
      <h1 className="headline small">{c.headline}</h1>
      {chair && <Decide view={view} act={act} />}
      {/* The cover never says there's a bribe under it. */}
      {view.whisper && (
        <Secret label="A word in your ear">
          <span>{view.whisper}</span>
          {view.bribe && <span className="bribe">{view.bribe}</span>}
        </Secret>
      )}
      {!chair && (
        <div className="plans">
          {c.plans.map((p, i) => (
            <p key={p}>
              <b>{'AB'[i]}</b> {p}
            </p>
          ))}
        </div>
      )}
      <button className="link again" onClick={() => setMore(!more)} aria-expanded={more}>
        {more ? 'Hide the details' : 'What was the crisis again?'}
      </button>
      {more && <p>{c.text}</p>}
    </>
  );
}

/** The plan, then who's going. */
function Decide({ view, act }: Pick<Props, 'view' | 'act'>) {
  const [plan, setPlan] = useState<0 | 1 | null>(null);
  const [crew, setCrew] = useState<PlayerId[]>([]);
  const n = view.crewSize;
  const toggle = (id: PlayerId) => setCrew(crew.includes(id) ? crew.filter((x) => x !== id) : [...crew, id].slice(-n));
  if (plan === null)
    return (
      <section className="decide">
        <h2>First, what’s the plan?</h2>
        <div className="plans">
          {view.crisis!.plans.map((p, i) => (
            <button key={p} type="button" onClick={() => setPlan(i as 0 | 1)}>
              <b>{'AB'[i]}</b> {p}
            </button>
          ))}
        </div>
      </section>
    );
  return (
    <>
      <section className="decide">
        <p className="chosen">
          <span>{view.crisis!.plans[plan]}</span>
          <button type="button" className="link" onClick={() => setPlan(null)}>
            Change
          </button>
        </p>
        <h2>Who’s going? Pick {n}</h2>
        <div className="line-up" style={columns(view.seats.length)}>
          {view.seats.map((id) => {
            const bad = view.history.filter((h) => h.crew.includes(id) && h.wreckers > 0).length;
            return <PickMug key={id} view={view} id={id} on={crew.includes(id)} note={bad > 0 && `on ${bad} disaster${bad > 1 ? 's' : ''}`} pick={() => toggle(id)} />;
          })}
        </div>
      </section>
      <Dock>
        <button className="main" disabled={crew.length !== n} onClick={() => act({ t: 'plan', plan, crew })}>
          {crew.length !== n ? `Pick ${n - crew.length} more` : 'Send them'}
        </button>
      </Dock>
    </>
  );
}

function Deeds({ view, act }: Props) {
  useMood('ink');
  // The same thumb in the same place would give him away, so the two swap about.
  const [flip] = useState(() => Math.random() < 0.5);
  const [wreck, setWreck] = useState<boolean | null>(null);
  const sent = view.crew.includes(view.me);
  const done = !view.waiting.includes(view.me);
  const plan = view.crisis!.plans[view.plan!];
  if (!view.you || done) {
    return (
      <>
        <Cue tag="Shush">{sent && view.you ? 'Look innocent' : 'Watch their faces'}</Cue>
        <h1 className="headline">Off they go</h1>
        <Mugs view={view} ids={view.crew} className="crew" />
        <p className="standfirst">The plan: {plan}.</p>
      </>
    );
  }
  if (!sent) {
    return (
      <>
        <Cue tag="Side bet">A turnip if you’re right</Cue>
        <h1 className="headline">How’s this going to go?</h1>
        <Mugs view={view} ids={view.crew} className="crew" />
        <p>The plan: {plan}.</p>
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
      <Cue tag="Secret">You’ve been sent. Shield your phone</Cue>
      <h1 className="headline">What do you do?</h1>
      <p>The plan: {plan}. They’ll find out how many wrecked it, and never who.</p>
      <div className={`choices${flip ? ' flip' : ''}`}>
        {[false, true].map((w) => (
          <button key={String(w)} className={wreck === w ? 'on' : ''} aria-pressed={wreck === w} onClick={() => setWreck(w)}>
            {w ? 'Wreck it' : 'Do your bit'}
          </button>
        ))}
      </div>
      <Secret label="Whose side am I on?">
        <span>{view.you.goose ? 'You’re a goose. Wrecking it is rather the point, but they do keep count.' : 'You’re an orc. If anyone wrecks it, it’s a disaster.'}</span>
        {view.bribe && <span className="bribe">{view.bribe}</span>}
      </Secret>
      <Dock>
        <button className="main" disabled={wreck === null} onClick={() => act({ t: 'deed', wreck: wreck! })}>
          {wreck === null ? 'Pick one' : 'That’s decided, then'}
        </button>
      </Dock>
    </>
  );
}

/** One card for each of them, turned over in time with the drum, and then what it means. */
function ResultScreen({ view, skew, act }: Props) {
  const r = view.result!;
  const bad = r.wreckers > 0;
  const chair = view.chair === view.me;
  const ms = revealMs(view);
  const told = useReached(view.movedAt + skew + ms.what);
  // A phone that's come back late sees them already turned.
  const [late] = useState(() => Date.now() - view.movedAt - skew);
  const live = late < ms.what;
  useMood(!told ? 'ink' : chair ? 'red' : 'paper');
  useEffect(() => {
    if (told && live) buzz(bad ? [300, 80, 300] : [60, 60, 60]);
  }, [told, live, bad]);
  const backed = (disaster: boolean) => r.bets.filter((b) => b.disaster === disaster).map((b) => mateOf(view, b.who));
  const [right, wrong] = [backed(bad), backed(!bad)];
  return (
    <>
      {told ? <Cue tag={chair ? 'You’re on' : 'Listen'}>{chair ? 'Read this one out' : `${mateOf(view, view.chair)}’s got the news`}</Cue> : <Cue tag="Hold on">Here come their cards, shuffled</Cue>}
      <div className={`verdict${told ? ' told' : ''}${told && bad ? ' shake' : ''}`}>
        {!told && <Mugs view={view} ids={r.crew} className="crew" />}
        <ul className="cards" aria-label={told ? `${r.wreckers} of ${r.crew.length} wrecked it` : 'Being counted'}>
          {/* The good ones first, so nobody relaxes. */}
          {r.crew.map((id, i) => {
            const wrecked = i >= r.crew.length - r.wreckers;
            return (
              <li key={id} className={wrecked ? 'wrecked' : 'bit'} style={{ '--turn': `${ms.card(i) - late}ms` } as CSSProperties}>
                <span className="cover">?</span>
                <span className="mark">
                  {wrecked ? '✗' : '✓'}
                  <small>{wrecked ? 'Wrecked it' : 'Did his bit'}</small>
                </span>
              </li>
            );
          })}
        </ul>
        {told && <h1 className={`stamp${bad ? ' bad' : ''}`}>{bad ? 'Disaster' : 'Sorted'}</h1>}
      </div>
      {told && (
        <>
          {!bad && live && <Scraps />}
          <p className="aloud">{r.text}</p>
          <p>
            <b>
              {bad
                ? r.wreckers === r.crew.length
                  ? r.crew.length === 2 ? 'Both of them wrecked it. Both.' : `All ${r.crew.length} of them wrecked it. All of them.`
                  : `${r.wreckers === 1 ? 'One of them' : `${r.wreckers} of them`} wrecked it.`
                : 'Everybody did his bit. Suspicious.'}
            </b>{' '}
            Sent: {listed(r.crew.map((id) => mateOf(view, id)))}. {right.length > 0 && `${listed(right)} saw it coming, so that’s a turnip${right.length > 1 ? ' each' : ''}. `}
            {wrong.length > 0 && `${listed(wrong)} didn’t.`}
          </p>
          <h2 className="rule">Why everyone was being so weird</h2>
          <ul className="weird">
            {r.whispers.map((w) => (
              <li key={w.who}>
                <b>{mateOf(view, w.who)}</b> <span>{w.told}</span>
              </li>
            ))}
          </ul>
          {chair && (
            <Dock>
              <button className="main" onClick={() => act({ t: 'next' })}>
                {view.round >= view.crises ? 'On to the goose' : 'Pass a law about it'}
              </button>
            </Dock>
          )}
        </>
      )}
    </>
  );
}

// ---- the law

/** You fill in the blanks, one and then the other, and watch it turn into something terrible. */
function Bills({ view, act }: Props) {
  useMood('paper');
  const [trigger, setTrigger] = useState<string | null>(null);
  const [penalty, setPenalty] = useState<string | null>(null);
  const [at, setAt] = useState<'trigger' | 'penalty'>('trigger');
  const done = !view.waiting.includes(view.me);
  if (!view.hand || done) {
    return (
      <>
        <Cue tag="Hang on">They’re still writing</Cue>
        <h1 className="headline">{view.hand ? 'Your bill’s in' : 'They’re writing laws'}</h1>
        <p className="standfirst">The best one becomes the law, for real, until the game ends.</p>
      </>
    );
  }
  const blank = (which: typeof at, chosen: string | null) => (
    <button type="button" className={`blank${at === which ? ' now' : ''}${chosen ? '' : ' empty'}`} onClick={() => setAt(which)}>
      {chosen ?? (which === 'trigger' ? 'does what?' : 'do what?')}
    </button>
  );
  const chosen = at === 'trigger' ? trigger : penalty;
  return (
    <>
      <Cue tag="Everyone">Write a law, for real</Cue>
      <p className="bill">
        Anyone who {blank('trigger', trigger)} must {blank('penalty', penalty)}
      </p>
      <h2>{at === 'trigger' ? 'Anyone who…' : '…must'}</h2>
      <div className="picks" key={at}>
        {(at === 'trigger' ? view.hand.triggers : view.hand.penalties).map((t) => (
          <button key={t} type="button" className={chosen === t ? 'on' : ''} aria-pressed={chosen === t} onClick={() => (at === 'trigger' ? (setTrigger(t), setAt('penalty')) : setPenalty(t))}>
            {t}
          </button>
        ))}
      </div>
      <Dock>
        <button className="main" disabled={!trigger || !penalty} onClick={() => act({ t: 'bill', trigger: trigger!, penalty: penalty! })}>
          Put it to the Cabinet
        </button>
      </Dock>
    </>
  );
}

function Ballot({ view, act }: Props) {
  useMood('paper');
  return (
    <>
      <Cue tag="Everyone">Vote for the one you want</Cue>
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
  const mine = law.by === view.me;
  useMood(mine ? 'red' : 'paper');
  return (
    <>
      <Cue tag={mine ? 'You’re on' : 'Listen'}>{mine ? 'You wrote this. Read it out, slowly' : `${mateOf(view, law.by)} wrote this one`}</Cue>
      <Decree>{law.text}</Decree>
      <p className="standfirst">It starts now, and it’s real. {mine ? 'Enjoy it.' : 'Catch somebody at it? Hit Snitch.'}</p>
      {mine && (
        <Dock>
          <button className="main" onClick={() => act({ t: 'next' })}>
            So it is written
          </button>
        </Dock>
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
          <li key={h.headline} className={h.wreckers > 0 ? 'bad' : ''}>
            <b>{h.headline}</b>
            <Mugs view={view} ids={h.crew} className="tiny" />
            <span>{h.wreckers === 0 ? 'Nobody wrecked it' : h.wreckers === 1 ? 'One of them wrecked it' : `${h.wreckers} of them wrecked it`}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LastRow({ view, skew, act }: Props) {
  useMood('paper');
  return (
    <>
      <Clock view={view} skew={skew} />
      <Cue tag="Argue">Point fingers. Make speeches</Cue>
      <h1 className="headline">Which one of you is a goose?</h1>
      <Evidence view={view} />
      {view.chair === view.me && (
        <Dock>
          <button className="main" onClick={() => act({ t: 'next' })}>
            Enough. Vote now
          </button>
        </Dock>
      )}
    </>
  );
}

function Accuse({ view, act }: Props) {
  useMood('ink');
  const others = view.seats.filter((id) => id !== view.me);
  if (!view.you) return <h1 className="headline">They’re voting</h1>;
  return (
    <>
      <Cue tag="Secret">{view.accused ? 'You can still change your mind' : 'Tap his face'}</Cue>
      <h1 className="headline small">Who goes in the moat?</h1>
      <div className="line-up" style={columns(others.length)}>
        {others.map((id) => (
          <PickMug key={id} view={view} id={id} on={view.accused === id} pick={() => act({ t: 'accuse', who: id })} />
        ))}
      </div>
      <div className="picks">
        <button type="button" className={view.accused === NOBODY ? 'on' : ''} aria-pressed={view.accused === NOBODY} onClick={() => act({ t: 'accuse', who: NOBODY })}>
          Nobody’s a goose. We did this ourselves
        </button>
      </div>
      <Evidence view={view} />
    </>
  );
}

/** Everybody's face goes past while they wait. */
function Roulette({ view }: Pick<Props, 'view'>) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => n + 1), 400);
    return () => clearInterval(t);
  }, []);
  return <Mug view={view} id={view.seats[i % view.seats.length]!} />;
}

/** The moat: who, then a wait, then what he was. */
function Moat({ view, skew, act }: Props) {
  useMood('ink');
  const e = view.ending!;
  // As it was when they voted: the speaker going to sleep mustn't start it again.
  const [ms] = useState(() => moatMs(view));
  const who = useReached(view.movedAt + skew + ms.who);
  const what = useReached(view.movedAt + skew + ms.what);
  const goose = e.thrown !== null && e.geese.includes(e.thrown);
  useEffect(() => {
    if (!what) return;
    buzz(goose ? [100, 60, 100, 60, 400] : 300);
    if (goose && view.speaker === null && view.me === view.host) honk();
  }, [what, goose, view.me, view.host, view.speaker]);
  const p = view.players.find((x) => x.id === e.thrown);
  const verdict = p
    ? goose
      ? { word: 'He floats', text: `${orcName(p.orc)} is a goose.` }
      : { word: 'He sinks', text: `${orcName(p.orc)} is an orc. He was always an orc.${e.geese.length === 0 ? ' There was never a goose.' : ''}` }
    : e.geese.length === 0
      ? { word: 'Silence', text: 'And nobody was a goose. You did this to yourselves.' }
      : { word: 'Honk', text: `${listed(e.geese.map((id) => nameOf(view, id)))} ${e.geese.length > 1 ? 'were geese' : 'was a goose'}. Dry as a bone.` };
  const floating = what && (goose || (!p && e.geese.length > 0));
  return (
    <section className="moat" aria-live="polite">
      <h1 className="headline">{!who ? 'Into the moat goes…' : p ? nameOf(view, p.id) : e.tied ? 'Nobody. You couldn’t agree' : 'Nobody'}</h1>
      <div className={`scene${who ? ' in' : ''}${floating ? ' floats' : what ? ' sinks' : ''}`} aria-hidden="true">
        <div className="water far" />
        {!who ? (
          <div className="body">
            <Roulette view={view} />
          </div>
        ) : (
          (p || floating) && (
            <div className="body" key={floating ? 'goose' : 'orc'}>
              {floating ? <Goose /> : <Mug view={view} id={p!.id} />}
            </div>
          )
        )}
        <div className="water" />
      </div>
      {who && !what && <p className="standfirst">{p ? 'Splash. He says he’s not a goose. They all say that.' : 'The moat’s very still.'}</p>}
      {what && (
        <>
          <p className={`stamp${goose ? '' : ' bad'}`}>{verdict.word}</p>
          <p className="standfirst">{verdict.text}</p>
          <Dock>
            {view.host === view.me ? (
              <button className="main" onClick={() => act({ t: 'next' })}>
                Read the last edition
              </button>
            ) : (
              <p className="quiet">{mateOf(view, view.host)} has the paper.</p>
            )}
          </Dock>
        </>
      )}
    </section>
  );
}

function LastEdition({ view, skew, act }: Props) {
  useMood('paper');
  const e = view.ending!;
  const [fresh] = useState(() => Date.now() - view.movedAt - skew < 3_000);
  const won = {
    fortress: 'The fortress wins',
    geese: e.geese.length > 1 ? 'The geese win' : 'The goose wins',
    nobody: 'Nobody wins',
  }[e.winner];
  const isHost = view.host === view.me;
  const best = Math.max(...e.score.map((s) => s.now));
  return (
    <>
      {fresh && e.winner !== 'nobody' && <Scraps />}
      <article className="last-edition">
        <header className="masthead">
          <h1>The Gutter Herald</h1>
          <p className="strap">
            <span>Last edition</span>
            <span>One turnip</span>
          </p>
        </header>
        <section className="winner">
          <h2>{won}</h2>
          <div className="geese">
            {e.geese.length > 0 ? (
              <>
                <Mugs view={view} ids={e.geese} />
                <Goose />
              </>
            ) : (
              <OrcHead />
            )}
          </div>
          <p>{e.geese.length === 0 ? 'There was never a goose' : `${listed(e.geese.map((id) => mateOf(view, id)))} ${e.geese.length > 1 ? 'were geese' : 'was the goose'}${e.thrown !== null && e.geese.includes(e.thrown) ? ', and you got him' : ' all along'}`}</p>
        </section>
        <Cue tag="Out loud">Read a piece each, from the top</Cue>
        {e.paper.map((piece, i) => (
          <section key={piece.title} className={`piece${i === 0 ? ' first' : ''}${piece.reader === view.me ? ' mine' : ''}`}>
            <h2>{piece.title}</h2>
            <p className="reader">{piece.reader === view.me ? 'You read this one out' : `${mateOf(view, piece.reader)} reads this one`}</p>
            {piece.text.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </section>
        ))}
        <section className="piece">
          <h2>Turnips</h2>
          <ol className="turnips">
            {[...e.score]
              .sort((a, b) => b.now - a.now)
              .map((s) => (
                <li key={s.who} className={s.now === best ? 'best' : ''}>
                  <Mug view={view} id={s.who} />
                  <p>
                    <b>{s.now === best ? 'Turnip king' : orcOf(view, s.who)}</b>
                    <small>{e.geese.includes(s.who) ? 'Was a goose.' : s.aim && `${s.got ? 'Did it' : 'Didn’t manage it'}: ${s.aim}`}</small>
                  </p>
                  <strong>
                    {s.now}
                    {view.game > 1 && <small>{s.total} in all</small>}
                  </strong>
                </li>
              ))}
          </ol>
        </section>
        <section className="piece">
          <h2>How you voted</h2>
          <ul className="weird">
            {e.votes.map((v) => (
              <li key={v.who}>
                <b>{mateOf(view, v.who)}</b> <span>{v.on === NOBODY ? 'said nobody was a goose' : `wanted ${mateOf(view, v.on)} in the moat`}</span>
              </li>
            ))}
          </ul>
        </section>
      </article>
      {isHost && <Length view={view} act={act} />}
      <p className="quiet">Next time: new orcs, new crises, new laws. And maybe not one goose.</p>
      {/* At the end, not at the thumb: they're still reading. */}
      {isHost ? (
        <button className="main" onClick={() => act({ t: 'again' })}>
          Another go
        </button>
      ) : (
        <p className="standfirst">{mateOf(view, view.host)} can start another go.</p>
      )}
      <OtherGame>There’s another game. It’s in the pub.</OtherGame>
    </>
  );
}
