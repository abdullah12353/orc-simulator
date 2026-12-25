import { useEffect, useState, type CSSProperties } from 'react';
import { BACK_MS, callsFor, MAX_PLAYERS, MAX_STRIKES, MIN_PLAYERS, RING_OUT_MS, times, words, type Action, type PlayerId, type Regular, type View } from '@orc/barry';
import { OtherGame } from '../games/OtherGame.tsx';
import { Secret } from '../party/furniture.tsx';
import { Cue, Dock, listed, QrCode, Scraps, useMood, useReached } from '../party/pieces.tsx';
import { buzz, playClip } from '../party/sound.ts';
import { Tutorial, type Film } from '../party/Tutorial.tsx';
import { PARTS } from './film-parts.ts';
import { Count, type Card, Frame, FromTheBar, Fuse, Mat, mateOf, Mug, Mugs, Nearer, Notebook, OnThePhone, orcOf, Plaque, Rules, saysItself, Shout, Strip, TapHim, useCount, usePassed } from './pieces.tsx';
import { smallEnough } from './picture.ts';
import { AT, fileOf, RING_MS } from './score.ts';

// One screen for each part of Where's Barry? (#89). It's game one's rule: red means you're on, out loud. Black means
// keep it to yourself. Paper means look up, or join in. Susan's only ever her notebook, and everybody can read it.

export type Act = (action: Action) => void;
interface Props {
  view: View;
  /** Add it to one of the room's times to get this phone's. */
  skew: number;
  act: Act;
  /** What's hanging behind the bar. */
  picture: string | null;
  hang: (picture: string | null) => void;
}

const small = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
const grassy = (view: View): boolean => view.twist?.title === words.TWISTS.grass.title && view.seats.includes(view.me);

export function Screen(props: Props) {
  const { view } = props;
  if (view.phase === 'lobby') return <Lobby {...props} />;
  if (view.phase === 'paper') return <Paper key={view.game} {...props} />;
  const place = `${view.game}.${view.at}`;
  // It keeps out of the way when he's got a phone to answer, and once there's nothing left to say about where she is.
  const busy = view.caller === view.me && (view.phase === 'ring' || view.beat?.t === 'where');
  return (
    <>
      {view.call > 0 && view.phase !== 'end' && view.phase !== 'door' && !busy && <Progress key={`strip${place}`} {...props} />}
      {!view.seats.includes(view.me) && (
        <>
          <p className="notice">You’re watching this one. You’re in from the next game.</p>
          <HowToPlay {...props} />
        </>
      )}
      <Phase key={place} {...props} />
      <Foot key={`foot${place}`} {...props} />
    </>
  );
}

function Phase(props: Props) {
  switch (props.view.phase) {
    case 'brief':
      return <Brief {...props} />;
    case 'ring':
      return <Ring {...props} />;
    case 'call':
      return <Call {...props} />;
    case 'vote':
      return <Vote {...props} />;
    case 'verdict':
      return <TheVerdict {...props} />;
    case 'last':
      return <LastOrders {...props} />;
    case 'door':
      return <TheDoor {...props} />;
    case 'lineup':
      return <LineUp {...props} />;
    case 'pick':
      return <Pick {...props} />;
    case 'end':
      return <End {...props} />;
    default:
      return null;
  }
}

/** How many mistakes there are left in it, at closing time. */
const mistakes = (view: View): string => ['She’s here', 'One mistake and she’s here', 'Two mistakes and she’s here'][view.steps.length - view.closer] ?? '';

/** Which call it is, and how close she's got. It keeps a straight face until she's said. */
function Progress({ view, skew }: Props) {
  const told = useReached(view.phase === 'verdict' ? view.movedAt + skew + AT.verdict.place : 0);
  const closing = view.phase === 'last';
  return (
    <header className="progress" data-in={view.phase}>
      <p>
        <b>{closing ? 'Closing time' : view.phase === 'lineup' || view.phase === 'pick' ? 'She’s here' : `Call ${view.call} of ${view.calls}`}</b>
        {/* She's about to ask them where he was, so it isn't up there then. */}
        {closing ? <span>{mistakes(view)}</span> : view.cover && <span>Barry’s {small(view.cover.at)}</span>}
      </p>
      <Strip view={view} closer={told || view.verdict?.bought ? view.closer : view.closer - 1} />
    </header>
  );
}

/** How long a screen's left alone before the small print turns up under it. */
const SMALL_PRINT_MS = 6_000;

/** When everybody's looking up, or making a racket, there's nothing under it. */
const NO_SMALL_PRINT: readonly (string | undefined)[] = ['noise', 'barry', 'all', 'hush', 'gaffe', 'photo', 'roar'];

/** Who everybody's waiting for, the host's way past somebody who's gone to the toilet, and the noises. */
function Foot({ view, skew, act }: Props) {
  const [sure, setSure] = useState(false);
  const late = useReached(view.movedAt + skew + SMALL_PRINT_MS);
  const voting = view.phase === 'vote' || view.phase === 'pick';
  // The room doesn't wait for a phone that's off, so it doesn't say so.
  const others = view.waiting.filter((id) => id !== view.me && !view.players.some((p) => p.id === id && p.away));
  // Everywhere else, the clock does it for him.
  const stuck = view.host === view.me && (view.phase === 'brief' || view.phase === 'ring');
  if (view.phase === 'door' || view.phase === 'end' || NO_SMALL_PRINT.includes(view.beat?.t)) return null;
  return (
    <footer className="waiting">
      {voting && !view.waiting.includes(view.me) && others.length > 0 && <p>Waiting for {listed(others.map((id) => mateOf(view, id)))}.</p>}
      {stuck && late && (
        <button className="link" onClick={() => (sure ? (setSure(false), act({ t: 'force', at: view.at })) : setSure(true))}>
          {sure ? 'Sure? Tap again to move everybody on' : 'Move everybody on'}
        </button>
      )}
      {late && grassy(view) && view.phase !== 'brief' && (
        <details className="how">
          <summary>Are you the grass?</summary>
          <IsItYou view={view} />
        </details>
      )}
      {late && (
        <details className="how">
          <summary>The noises</summary>
          <Noises view={view} act={act} />
        </details>
      )}
    </footer>
  );
}

// ---- before the game

export const Sign = () => (
  <div className="pub-sign">
    <p>
      The Leavers Arms<small>Nobody ever leaves</small>
    </p>
  </div>
);

/** A day in the life of him, which happens to be how you play (#92). It's made in /video. His photo's in it and this
 *  repo's public, so it isn't in here: `npm run provision` and `npm run barry` put it in, the same as the drawing. */
const HIS_DAY: Film | null = import.meta.env.VITE_BARRY_FILM ? { at: import.meta.env.VITE_BARRY_FILM as string, parts: PARTS } : null;

/** Only for somebody who hasn't got a phone to answer: it'd be playing over the top of it. */
const HowToPlay = ({ view, act }: Pick<Props, 'view' | 'act'>) =>
  HIS_DAY && <Tutorial film={HIS_DAY} view={view} act={act} className="watch" label="Never played? Watch this (1 minute)" />;

function Lobby({ view, act, picture, hang }: Props) {
  useMood('paper');
  const link = `${location.origin}/barry/${view.code}`;
  const [copied, setCopied] = useState(false);
  const [out, setOut] = useState<PlayerId | null>(null);
  const isHost = view.host === view.me;
  const missing = MIN_PLAYERS - view.players.filter((p) => !p.away).length;
  const share = async () => {
    try {
      if ('share' in navigator) return await navigator.share({ title: 'Where’s Barry?', text: 'Get down the Leavers Arms. Bring a story.', url: link });
      await (navigator as Navigator).clipboard.writeText(link);
      setCopied(true);
    } catch {
      // he changed his mind
    }
  };
  return (
    <>
      <Sign />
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
        No camera? Go to <b>{location.host}/barry</b>
      </p>
      <TapHim
        picture={picture}
        caption={
          <>
            <b>Barry, 63</b> Been out for {view.years} years. {view.year}
          </>
        }
      />
      <p className="tap-hint">Tap him to check your phone’s loud enough. Susan could ring any of you.</p>
      {isHost && <HangIt picture={picture} hang={hang} />}
      <h2 className="rule">
        In the pub <span>{view.players.length} of {MAX_PLAYERS}</span>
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
      <HowToPlay view={view} act={act} />
      {isHost && <Length view={view} act={act} />}
      <OnTheWall wall={view.memory?.wall ?? []} />
      <Noises view={view} act={act} />
      <details className="how">
        <summary>{HIS_DAY ? 'Rather read how it works?' : 'How does it work?'}</summary>
        <ol>
          <li>One phone rings. It’s Susan, and she wants to know where Barry is. If it’s your phone, pick it up and lie.</li>
          <li>Whatever anybody tells her is true for the rest of the night. She’ll ask the next one about it.</li>
          <li>Barry gives you some advice before you pick up. It’s terrible, and you’ve got to follow it. If you don’t, two of them can catch you.</li>
          <li>Then everybody who wasn’t on the phone says if she’d buy it. If she wouldn’t, she’s a step closer.</li>
          <li>At closing time she wants the whole story again. Get it wrong and she’s closer still. If she gets here, she’s taking somebody home.</li>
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

/** Everybody who's made a name for himself in here, once anybody has. */
function OnTheWall({ wall }: { wall: readonly Regular[] }) {
  if (wall.length === 0) return null;
  return (
    <section className="on-the-wall">
      <h2 className="rule">On the wall</h2>
      <ul>
        {wall.slice(0, 8).map((r) => (
          <li key={r.name}>
            <b>{r.name}</b>
            {r.home > 0 && <span>Gone home with Susan {times(r.home)}</span>}
            {r.bags > 0 && <span>Won the bag {times(r.bags)}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The host's picture of him, off his own phone. */
function HangIt({ picture, hang }: Pick<Props, 'picture' | 'hang'>) {
  const [no, setNo] = useState(false);
  return (
    <div className="hang-it">
      <label className="button">
        {picture ? 'Hang up a different picture' : 'Got a picture of him? Hang it up'}
        <input
          type="file"
          accept="image/*"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            const url = await smallEnough(file);
            setNo(!url);
            if (url) hang(url);
          }}
        />
      </label>
      {picture && (
        <button type="button" className="link" onClick={() => hang(null)}>
          Take it down
        </button>
      )}
      <p className="quiet">{no ? 'That won’t go on the wall. Try another one.' : 'It only goes to the phones in this pub. Yours remembers it for next time.'}</p>
    </div>
  );
}

function Length({ view, act }: Pick<Props, 'view' | 'act'>) {
  const here = Math.max(MIN_PLAYERS, view.players.filter((p) => !p.away).length);
  return (
    <fieldset className="length">
      <legend>How long have you got?</legend>
      {[false, true].map((long) => (
        <label key={String(long)} className={view.long === long ? 'on' : ''}>
          <input type="radio" name="long" checked={view.long === long} onChange={() => act({ t: 'long', on: long })} />
          {long ? 'A proper session' : 'A quick one'}
          <small>
            {long ? 15 : 10} minutes, {callsFor(here, long)} calls
          </small>
        </label>
      ))}
    </fieldset>
  );
}

function Noises({ view, act }: Pick<Props, 'view' | 'act'>) {
  const mine = view.speaker === view.me;
  return (
    <section className="noises">
      <h2>The noises</h2>
      <p>
        {mine
          ? 'Barry, the car and the crowd come out of this phone. Turn it right up and put it in the middle, or connect it to a speaker.'
          : view.speaker === null
            ? 'They’re off, so nobody’s phone will ring out loud. Keep an eye on yours.'
            : `${mateOf(view, view.speaker)}’s phone does Barry. Yours has got to ring, though, so turn it up.`}
      </p>
      <button type="button" onClick={() => act({ t: 'speaker', on: !mine })}>
        {mine ? 'Turn all the noises off' : view.speaker ? 'Do Barry on my phone' : 'Turn them on'}
      </button>
    </section>
  );
}

/** Somebody tells the pub what's going on tonight. */
function Brief({ view, act, picture }: Props) {
  const mine = view.reader === view.me;
  useMood(mine ? 'red' : 'paper');
  const lines = view.brief ?? [`Barry’s been out for ${view.years} years. ${view.year}`];
  const caption = (
    <>
      <b>Barry, 63</b> Been out for {view.years} years
    </>
  );
  return (
    <>
      <Cue tag={mine ? 'You’re on' : 'Listen'}>{mine ? 'Read it all out, nice and loud' : `${mateOf(view, view.reader)}’s telling you what’s going on`}</Cue>
      {mine ? (
        <div className="aloud brief">
          {lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
      ) : (
        <Frame picture={picture} caption={caption} className={grassy(view) ? 'little' : ''} />
      )}
      {view.twist && (
        <section className="tonight">
          <small>Tonight</small>
          <h1 className="headline small">{view.twist.title}</h1>
          {mine && <p className="aloud">{view.twist.text}</p>}
        </section>
      )}
      {grassy(view) && <IsItYou view={view} />}
      {mine && (
        <Dock>
          <button className="main" onClick={() => act({ t: 'next', at: view.at })}>
            Let her ring
          </button>
        </Dock>
      )}
    </>
  );
}

/** Somebody's told Susan he'll be home tonight, and only he knows it's him. */
function IsItYou({ view }: Pick<Props, 'view'>) {
  // It's bigger once it's open, and the bottom of it might be under a button.
  const show = (box: HTMLElement) => requestAnimationFrame(() => box.scrollIntoView({ block: 'nearest' }));
  return (
    <div className="is-it-you" onClick={(e) => show(e.currentTarget)}>
      <Secret label="Is it you?">
        {view.grass ? (
          <>
            <strong className="big">You’re the grass.</strong>
            <span>You’ve told Susan he’ll be home tonight. Get her through that door and it’s five pork scratchings.</span>
            <span>Get a few things wrong. Doubt a good lie. Don’t enjoy it so much that they can tell.</span>
          </>
        ) : (
          <>
            <strong className="big">It isn’t you.</strong>
            <span>But somebody round this table’s on Susan’s side. Have a look at their faces.</span>
          </>
        )}
      </Secret>
    </div>
  );
}

// ---- a call

function Ring({ view, skew, act, picture }: Props) {
  const mine = view.caller === view.me;
  const rungOut = useReached(view.movedAt + skew + RING_OUT_MS);
  useMood(mine ? 'red' : 'ink');
  useEffect(() => {
    if (!mine) return;
    const shake = () => buzz([400, 200, 400]);
    shake();
    const t = setInterval(shake, RING_MS);
    return () => {
      clearInterval(t);
      buzz(0);
    };
  }, [mine]);
  if (mine) {
    return (
      <>
        <Cue tag="It’s for you">{view.tip ? 'Do what Barry says, the whole call' : 'Pick it up and lie'}</Cue>
        <div className="ringing">
          <strong>Susan</strong>
          <span>is ringing you</span>
        </div>
        {view.tip ? <Mat says={view.tip.says} rule={view.tip.rule} /> : <p className="aloud">You’re first, so you say where he is. Barry’s got no advice. He’s behind the curtain.</p>}
        <Dock>
          <button className="main" onClick={() => act({ t: 'answer', at: view.at })}>
            Pick it up
          </button>
        </Dock>
      </>
    );
  }
  return (
    <>
      <Cue tag="Ssh">That’s her. Whose phone is it?</Cue>
      <h1 className="headline">Not a word about Barry</h1>
      {view.barry && <FromTheBar picture={picture}>{view.barry.line}</FromTheBar>}
      {rungOut && view.seats.includes(view.me) && (
        <Dock>
          <button onClick={() => act({ t: 'pass', at: view.at })}>He’s not picking up. Try somebody else</button>
        </Dock>
      )}
    </>
  );
}

function Call(props: Props) {
  switch (props.view.beat?.t) {
    case 'where':
      return <Where {...props} />;
    case 'there':
      return <There {...props} />;
    case 'ask':
    case 'check':
      return <Asked {...props} />;
    case 'noise':
      return <Racket {...props} />;
    case 'barry':
      return <BarrysOutburst {...props} />;
    case 'all':
      return <AllAtOnce {...props} />;
    case 'hand':
      return <PutHimOn {...props} />;
    case 'hush':
    case 'gaffe':
      return <NotASound {...props} />;
    case 'photo':
      return <Photo {...props} />;
    case 'roar':
      return <Baaaarry {...props} />;
    default:
      return null;
  }
}

/** The beat it's on, once it's known which sort it is. */
type BeatOf<T extends NonNullable<View['beat']>['t']> = Extract<NonNullable<View['beat']>, { t: T }>;

function Where({ view, skew, act }: Props) {
  const { covers } = view.beat as BeatOf<'where'>;
  useMood(covers ? 'red' : 'ink');
  return (
    <>
      <Cue tag={covers ? 'You’re on' : 'Ssh'}>{covers ? 'Pick one. You’re all stuck with it tonight' : `${mateOf(view, view.caller)}’s thinking of something`}</Cue>
      <Notebook>{view.hello}</Notebook>
      <Fuse view={view} skew={skew} />
      {covers ? (
        <div className="picks">
          {covers.map((c) => (
            <button key={c.id} type="button" onClick={() => act({ t: 'where', cover: c.id })}>
              <b>{c.at}</b>
              <small>{c.orcs}</small>
            </button>
          ))}
        </div>
      ) : (
        <p className="standfirst">He’s got to say where Barry is. Whatever he says, you’re all stuck with it.</p>
      )}
    </>
  );
}

function There({ view, act }: Props) {
  const mine = view.talker === view.me;
  useMood(mine ? 'red' : 'paper');
  return (
    <>
      <Cue tag={mine ? 'You’re on' : 'Listen'}>{mine ? 'Tell her, like it’s normal' : 'That’s the story. You’re all stuck with it'}</Cue>
      <div className="poster">
        <small>Barry’s</small>
        <strong>{small(view.cover!.at)}</strong>
      </div>
      <p className="aloud">{view.cover!.orcs}</p>
      {mine && (
        <Dock>
          <button className="main" onClick={() => act({ t: 'next', at: view.at })}>
            Said it
          </button>
        </Dock>
      )}
    </>
  );
}

/** She's asked something. One of them's got to answer, and the rest are listening for a mistake. */
function Asked(props: Props) {
  const { view, skew, act, picture } = props;
  const b = view.beat as BeatOf<'ask' | 'check'>;
  const mine = view.talker === view.me;
  const from = view.movedAt + skew;
  const stuck = useReached(from + (view.deadline! - view.movedAt) * 0.35);
  useMood(mine ? 'red' : 'paper');
  const doubted = view.claim && !view.claim.backed && view.claim.time >= view.movedAt;
  const again =
    b.t === 'ask'
      ? b.old && (mine ? 'That was another night. You remember, don’t you?' : 'That was another night. Is that what he told her?')
      : b.by === view.me
        ? 'You told her that. See if he gets it right.'
        : b.by !== view.talker && (mine ? `${mateOf(view, b.by)} told her that one. You were listening, weren’t you?` : `${mateOf(view, b.by)} told her that one. Is that what he said?`);
  if (mine) {
    return (
      <>
        <Cue tag={view.as === 'Barry' ? 'You’re Barry' : 'You’re on'}>{view.as && view.as !== 'Barry' ? `You’re ${view.as}. Read it out, then answer her` : 'Read it out, then answer her'}</Cue>
        <Notebook hello={view.hello}>{b.line}</Notebook>
        <Fuse view={view} skew={skew} />
        {again && <p className="told-her">{again}</p>}
        <Rules view={view} whose="Barry says" />
        {doubted ? (
          <p className="told-her">{mateOf(view, view.claim!.by)} reckons he’s caught you.</p>
        ) : (
          stuck &&
          b.mouth && (
            <p className="mouthing">
              Stuck? Barry’s mouthing something at you. It’s either “{b.mouth[0]}” or “{b.mouth[1]}”.
            </p>
          )
        )}
        <Dock>
          <button className="main" onClick={() => act({ t: 'next', at: view.at })}>
            Said it
          </button>
        </Dock>
      </>
    );
  }
  return (
    <>
      <Cue tag="Look up">
        {mateOf(view, view.talker)}’s {view.as ? `being ${view.as}` : 'on to Susan'}
      </Cue>
      <div className="scene-of-it">
        <OnThePhone view={view} id={view.talker!} as={view.as} picture={picture} />
        <Notebook hello={view.hello} className="small">
          {b.line}
        </Notebook>
      </div>
      {again && <p className="told-her">{again}</p>}
      <Rules view={view} whose={`${mateOf(view, view.talker)}’s orders`} />
      {view.game === 1 && view.call === 2 && view.tip && !view.as && <p className="quiet">If he forgets, or he changes the story, catch him.</p>}
      <Listening {...props} />
    </>
  );
}

/** What the rest of the pub can do about it: catch him out, or get him out of it. */
function Listening({ view, skew, act }: Props) {
  const c = view.claim;
  // Each new claim's worth a few seconds of anybody's time.
  const lapsed = useReachedOf(c ? c.time + skew + BACK_MS : 0);
  if (!view.seats.includes(view.me)) return null;
  const closing = view.phase === 'last';
  const open = c !== null && !c.backed && !lapsed && c.on === view.talker;
  const done = closing ? view.turn!.slipped !== null : view.strikes >= MAX_STRIKES;
  // He was on the phone himself, so he's in no position. And on her first call there's nothing to catch anybody at.
  const couldnt = !closing && (view.caller === view.me || (!view.tip && !view.twist?.house));
  if (couldnt && !view.canRoar) return null;
  return (
    <Dock>
      {open && c.by !== view.me && !couldnt && <p className="backing">{mateOf(view, c.by)} says {closing ? 'that’s wrong. Is it?' : 'he’s caught him. Has he?'}</p>}
      <div className={view.canRoar && !couldnt ? 'two' : ''}>
        {!couldnt &&
          (open && c.by === view.me ? (
            <button disabled>Somebody back you up?</button>
          ) : (
            <button className={open ? 'main' : 'catch'} disabled={done} onClick={() => act({ t: 'catch' })}>
              {done ? 'He’s been caught' : open ? (closing ? 'It is. Caught!' : 'He has. Caught!') : closing ? 'That’s wrong!' : 'Caught him!'}
              {!done && !open && <small>It takes two of you</small>}
            </button>
          ))}
        {view.canRoar && (
          <button className="roar" onClick={() => act({ t: 'roar', at: view.at })}>
            Baaaarry!
            <small>Saves him. One each</small>
          </button>
        )}
      </div>
    </Dock>
  );
}
/** `useReached`, for a time that keeps changing. */
function useReachedOf(at: number): boolean {
  const [, look] = useState(0);
  useEffect(() => {
    if (at <= Date.now()) return;
    const t = setTimeout(() => look((n) => n + 1), at - Date.now() + 5);
    return () => clearTimeout(t);
  }, [at]);
  return Date.now() >= at;
}

/** Everybody else does the background, and one of them's got the wrong noise. */
function Racket({ view, skew }: Props) {
  const b = view.beat as BeatOf<'noise'>;
  const go = view.movedAt + skew + AT.noise;
  const n = useCount(go);
  const off = n === 0;
  useMood(!b.card ? 'paper' : off ? 'red' : 'ink');
  useEffect(() => {
    if (off && b.card) buzz(150);
  }, [off, b.card]);
  if (!b.card) {
    return (
      <>
        <Cue tag={view.caller === view.me ? 'Hold it up' : 'Listen'}>{view.caller === view.me ? 'Hold your phone out so she can hear' : 'One of them’s got the wrong noise'}</Cue>
        <Notebook hello={view.hello}>{b.line}</Notebook>
        <p className="aloud">{off ? `That’s what it sounds like ${small(view.cover!.at)}. Apparently.` : 'They’re about to do the noises. Don’t help.'}</p>
      </>
    );
  }
  return (
    <>
      <Cue tag={off ? 'Everybody' : 'Secret'}>{off ? 'Do it. Louder. Don’t stop' : 'You’re the background. Don’t show anybody'}</Cue>
      {!off && (
        <Notebook hello={view.hello} className="small">
          {b.line}
        </Notebook>
      )}
      <p className={`noise-card${off ? ' go' : ''}`}>{b.card}</p>
      {!off && <Count n={n} />}
    </>
  );
}

function BarrysOutburst({ view, picture }: Props) {
  const b = view.beat as BeatOf<'barry'>;
  const own = saysItself(view, b.clip);
  const mine = !own && b.by === view.me;
  useMood(mine ? 'red' : 'ink');
  if (mine) {
    return (
      <>
        <Cue tag="You’re Barry">Shout it, right across the pub</Cue>
        <Shout>{b.line}</Shout>
      </>
    );
  }
  return (
    <>
      <Cue tag="Oh no">{own ? 'Barry’s had a thought' : `Barry’s had a thought. ${mateOf(view, b.by)} is being him`}</Cue>
      {view.hello && <Notebook className="small">{view.hello}</Notebook>}
      {own ? <FromTheBar picture={picture}>{b.line}</FromTheBar> : <Frame picture={picture} />}
    </>
  );
}

function AllAtOnce({ view, skew }: Props) {
  const b = view.beat as BeatOf<'all'>;
  const n = useCount(view.movedAt + skew + AT.all);
  const off = n === 0;
  useMood(off ? 'red' : 'paper');
  return (
    <>
      <Cue tag="Everybody">{off ? 'Now. All of you' : 'She’s asked the whole pub. Think of an answer'}</Cue>
      <Notebook hello={view.hello}>{b.line}</Notebook>
      {off ? <Shout className="huge">Tell her!</Shout> : <Count n={n} />}
    </>
  );
}

function PutHimOn({ view, act, picture }: Props) {
  const b = view.beat as BeatOf<'hand'>;
  const mine = b.to === view.me;
  const barry = b.as === 'Barry';
  useMood(mine ? 'red' : 'paper');
  return (
    <>
      <Cue tag={mine ? 'It’s you' : 'Look up'}>{mine ? 'She’s about to ask you something' : `${mateOf(view, b.to)}’s got to be ${b.as}`}</Cue>
      <Notebook hello={view.hello} className="small">
        {b.line}
      </Notebook>
      <div className="poster">
        <small>{mine ? 'You’re' : `${mateOf(view, b.to)}’s`}</small>
        <strong>{b.as}</strong>
      </div>
      {mine && <p className="aloud">{barry ? 'Do the voice. Take the phone off him and say hello to your wife.' : 'Do the voice. You’ve never been one before, and it’s going to show.'}</p>}
      {view.caller === view.me && <p className="aloud">Hand it over. You’re off the hook.</p>}
      {barry && <Frame picture={picture} className="little" />}
      {mine && (
        <Dock>
          <button className="main" onClick={() => act({ t: 'next', at: view.at })}>
            I’ve got the phone
          </button>
        </Dock>
      )}
    </>
  );
}

/** Nobody make a sound. Then somebody's phone does. */
function NotASound({ view }: Props) {
  const b = view.beat as BeatOf<'hush' | 'gaffe'>;
  const mine = b.t === 'gaffe' && b.by === view.me;
  useMood(mine ? 'red' : 'ink');
  useEffect(() => {
    if (mine) buzz(400);
  }, [mine]);
  if (b.t === 'gaffe') {
    return (
      <>
        <Cue tag={mine ? 'That was you' : 'Who was that?'}>{mine ? 'Look at somebody else, quick' : `That was ${mateOf(view, b.by)}’s phone`}</Cue>
        <Shout className="huge shake alone">{b.spelt}</Shout>
      </>
    );
  }
  return (
    <>
      <Cue tag="Ssh">Nobody make a sound</Cue>
      <Notebook hello={view.hello} className="small">
        {b.line}
      </Notebook>
      <h1 className="headline silence">Not a sound.</h1>
      <p className="aloud">Don’t laugh. Don’t look at anybody.</p>
    </>
  );
}

function Photo({ view, skew }: Props) {
  const b = view.beat as BeatOf<'photo'>;
  const go = view.movedAt + skew + AT.photo;
  const n = useCount(go);
  const taken = n === 0;
  useMood(taken ? 'ink' : 'red');
  useEffect(() => {
    if (taken) buzz(80);
  }, [taken]);
  return (
    <>
      <Cue tag="Everybody">{taken ? 'Nobody move' : 'Get in the photo. All of you'}</Cue>
      {taken ? (
        <>
          <Shout className="huge">Hold it…</Shout>
          <p className="aloud">She’s having a good look.</p>
          <span className="flash" aria-hidden="true" />
        </>
      ) : (
        <>
          <Notebook hello={view.hello} className="small">
            {b.line}
          </Notebook>
          <p className="aloud">You’re {small(view.cover!.at)}. Look like it, and freeze when it flashes.</p>
          <Count n={n} />
        </>
      )}
    </>
  );
}

function Baaaarry({ view }: Props) {
  const b = view.beat as BeatOf<'roar'>;
  useMood('red');
  return (
    <>
      <Cue tag="Everybody">Shout it. All of you</Cue>
      <Shout className="huge shake alone">Baaaarry!</Shout>
      <p className="aloud">{b.by === view.me ? 'You’ve got him out of that one.' : `${mateOf(view, b.by)}’s got him out of that one.`} She’s forgotten what she asked.</p>
    </>
  );
}

// ---- what she makes of it

function Vote({ view, skew, act }: Props) {
  useMood(view.voter ? 'paper' : 'ink');
  const strikes = view.strikes > 0 && `Caught ${times(view.strikes)}, so that’s ${view.strikes} against already.`;
  if (!view.voter) {
    return (
      <>
        <Cue tag="Ssh">{view.seats.includes(view.me) ? 'You were on the phone. Look innocent' : 'They’re deciding'}</Cue>
        <h1 className="headline">Would she buy that?</h1>
        <Fuse view={view} skew={skew} />
        {strikes && <p className="aloud">{strikes}</p>}
        <Mugs view={view} ids={view.seats.filter((id) => !view.waiting.includes(id) && id !== view.caller && id !== view.me)} className="tiny" />
      </>
    );
  }
  return (
    <>
      <Cue tag="Everybody">{mateOf(view, view.caller)}’s hung up. What do you reckon?</Cue>
      <h1 className="headline">Would she buy that?</h1>
      <Fuse view={view} skew={skew} />
      {strikes && <p>{strikes}</p>}
      <div className="choices">
        {[true, false].map((buy) => (
          <button key={String(buy)} className={view.vote === buy ? 'on' : ''} aria-pressed={view.vote === buy} onClick={() => act({ t: 'vote', buy })}>
            {buy ? 'She’d buy it' : 'No chance'}
          </button>
        ))}
      </div>
      <p className="quiet">Go with the room and you win a pork scratching.</p>
    </>
  );
}

function TheVerdict({ view, skew, act, picture }: Props) {
  const v = view.verdict!;
  const from = view.movedAt + skew;
  // When she's bought it there's no wait to find out where she's got to.
  const passed = usePassed([AT.verdict.stamp, ...(v.bought ? [AT.verdict.cheered] : [AT.verdict.place, AT.verdict.barry])].map((ms) => from + ms));
  const [told, moved, spoken] = [passed >= 1, !v.bought && passed >= 2, passed >= (v.bought ? 2 : 3)];
  const mine = view.caller === view.me;
  // Somebody who's been looking at another page comes back to it already over.
  const [live] = useState(() => Date.now() < from + AT.verdict.place);
  useMood(told ? 'paper' : 'ink');
  useEffect(() => {
    if (told && live) buzz(v.bought ? [60, 60, 60] : [300, 80, 300]);
  }, [told, live, v.bought]);
  return (
    <>
      <Cue tag={told ? 'Listen' : 'Ssh'}>{told ? (v.bought ? `Well done, ${mateOf(view, view.caller)}` : 'She’s not having it') : 'She’s having a think'}</Cue>
      {told && <Notebook className={v.bought ? 'small' : ''}>{v.line}</Notebook>}
      {!told && <Shout className="alone">Hmm.</Shout>}
      {told && (
        <div className={`verdict told${v.bought ? '' : ' shake'}`}>
          <h1 className={`stamp${v.bought ? '' : ' bad'}`}>{v.bought ? 'Bought it' : 'Busted'}</h1>
        </div>
      )}
      {told && v.bought && live && <Scraps />}
      {moved && v.place && <Nearer view={view}>{v.place}</Nearer>}
      {spoken && view.barry && <FromTheBar picture={picture}>{view.barry.line}</FromTheBar>}
      {spoken && (
        <div className="sides">
          <section>
            <h2>She’d buy it</h2>
            {v.yes.length > 0 ? <Mugs view={view} ids={v.yes} className="tiny" /> : <p>Nobody</p>}
          </section>
          <section>
            <h2>No chance</h2>
            {v.no.length > 0 ? <Mugs view={view} ids={v.no} className="tiny" /> : <p>{v.strikes > 0 ? '' : 'Nobody'}</p>}
            {v.strikes > 0 && <p>and he got caught {times(v.strikes)}</p>}
          </section>
        </div>
      )}
      {mine && told && (
        <Dock>
          <button
            className="main"
            onClick={() => {
              void playClip(fileOf('hangup'));
              act({ t: 'next', at: view.at });
            }}
          >
            Hang up
          </button>
        </Dock>
      )}
    </>
  );
}

// ---- closing time

function LastOrders(props: Props) {
  const { view, skew, act } = props;
  const t = view.turn!;
  const mine = t.who === view.me;
  useMood(mine && !t.said ? 'red' : 'paper');
  useEffect(() => {
    if (t.slipped) buzz([300, 80, 300]);
  }, [t.slipped]);
  const hint = t.by === view.me ? 'You told her that. Did he get it right?' : `${mateOf(view, t.by)} told her that one.`;
  return (
    <>
      <Cue tag={t.slipped ? 'Busted' : mine && !t.said ? 'You’re on' : 'Listen'}>
        {t.slipped ? 'That’s not what she’s got written down' : t.said ? 'She’s checking her notes' : mine ? 'Tell her again, the same as last time' : `${mateOf(view, t.who)}’s got this one. Get it right, or she’s closer`}
      </Cue>
      <p className="so-far">
        {t.no} of {t.of}: <b>{t.label}</b>
      </p>
      <Notebook hello={t.slipped ? null : view.hello}>{t.slipped ?? t.line}</Notebook>
      {t.slipped ? (
        <h1 className="stamp bad">Wrong</h1>
      ) : (
        <>
          <Fuse view={view} skew={skew} />
          <p className="told-her">{mine ? `${mateOf(view, t.by)} told her that one. What did he say?` : hint}</p>
        </>
      )}
      {mine && !t.said && (
        <Dock>
          <button className="main" onClick={() => act({ t: 'next', at: view.at })}>
            Said it
          </button>
        </Dock>
      )}
      {!mine && !t.slipped && <Listening {...props} />}
    </>
  );
}

// ---- she's here

function TheDoor({ view, skew, picture }: Props) {
  const D = AT.door;
  const from = view.movedAt + skew;
  const at = usePassed([D.brake, D.barry, D.car, D.feet, D.opens, D.asks, D.stand, D.shout].map((ms) => from + ms));
  const n = useCount(from + D.shout);
  useMood(at >= 8 ? 'red' : 'ink');
  useEffect(() => {
    if (at === 1) buzz([30, 40, 30, 40, 30, 40, 30, 40, 200]);
    if (at === 8) buzz([100, 60, 300]);
  }, [at]);
  if (at >= 8) {
    return (
      <>
        <Cue tag="Everybody">Louder. She can’t tell</Cue>
        <Shout className="huge shake">I’m Barry!</Shout>
        <Frame picture={picture} className="little" />
      </>
    );
  }
  if (at >= 5) {
    return (
      <>
        <Cue tag={at === 7 ? 'Everybody' : 'Ssh'}>{at === 7 ? 'Get up. All of you' : 'Look at the door'}</Cue>
        <div className="open-door" aria-hidden="true">
          <i>{n !== null && <b key={n}>{n}</b>}</i>
        </div>
        {at === 6 && <Notebook>{words.AT_THE_DOOR}</Notebook>}
        {at === 7 && <p className="aloud all-rise">Stand up. On nought, you’re all going to shout “I’m Barry!”</p>}
      </>
    );
  }
  const noise = ['', 'Crrrrrk', '', 'Clunk', 'Crunch. Crunch. Crunch.'][at];
  const said = ['Was that a car?', 'Shush. Listen.', '', 'That’s a car door.', 'She’s walking over. Barry’s hiding in the coats.'][at];
  return (
    <>
      <Cue tag="Ssh">Everybody shut up a minute</Cue>
      <div className="in-the-dark">
        {at === 2 ? <FromTheBar picture={picture}>{words.HANDBRAKE.line}</FromTheBar> : noise && <Shout className="huge">{noise}</Shout>}
        {said && <p className="aloud">{said}</p>}
      </div>
    </>
  );
}

function LineUp({ view, skew, act, picture }: Props) {
  const t = view.turn!;
  const mine = t.who === view.me;
  useMood(mine ? 'red' : 'paper');
  return (
    <>
      <Cue tag={mine ? 'You’re Barry' : 'Look up'}>{mine ? 'She’s looking right at you. Convince her' : `${mateOf(view, t.who)}’s Barry. Watch him sweat`}</Cue>
      <Notebook>{t.line}</Notebook>
      <Fuse view={view} skew={skew} />
      {mine ? <Frame picture={picture} className="little" /> : <OnThePhone view={view} id={t.who} as="Barry" picture={picture} />}
      <p className="so-far">
        Barry number <b>{t.no}</b> of {t.of}
      </p>
      {mine && (
        <Dock>
          <button className="main" onClick={() => act({ t: 'next', at: view.at })}>
            That’s me, love
          </button>
        </Dock>
      )}
    </>
  );
}

function Pick({ view, skew, act, picture }: Props) {
  useMood('ink');
  const others = view.seats.filter((id) => id !== view.me);
  return (
    <>
      <Cue tag="Secret">She’s taking the best one home. Tap him</Cue>
      <h1 className="headline small">Who’s the most Barry?</h1>
      <Fuse view={view} skew={skew} />
      {view.seats.includes(view.me) && (
        <div className={`line-up${others.length === 4 ? ' square' : ''}`} style={{ '--across': others.length > 6 ? 4 : others.length === 3 || others.length > 4 ? 3 : 2 } as CSSProperties}>
          {others.map((id) => (
            <button key={id} type="button" className={`pick-mug${view.pick === id ? ' on' : ''}`} aria-pressed={view.pick === id} onClick={() => act({ t: 'pick', who: id })}>
              <Mug view={view} id={id} barry={{ picture }} />
              <small>{orcOf(view, id)}, if you ask his mum</small>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

// ---- the end

function End({ view, skew, act, picture }: Props) {
  const e = view.ending!;
  const from = view.movedAt + skew;
  // The last three are only for a night with a grass in it.
  const { what, line, point, roll, grass } = AT.end;
  const passed = usePassed((e.grass ? [what, line, point, roll, grass] : [what, line]).map((ms) => from + ms));
  const [told, spoken, pointing, rolling, outed] = [passed >= 1, passed >= 2, passed === 3, passed === 4, passed === 5];
  const mine = e.taken === view.me;
  const again = e.times > 1;
  const [live] = useState(() => Date.now() < from + AT.end.line);
  useMood(!told || rolling ? 'ink' : (outed ? e.grass === view.me : pointing || e.stayed || mine) ? 'red' : 'paper');
  useEffect(() => {
    if (told && live) buzz(e.stayed ? [60, 60, 60, 60, 300] : mine ? [300, 80, 300, 80, 300] : 120);
  }, [told, live, e.stayed, mine]);
  useEffect(() => {
    if (outed && live) buzz(e.grass === view.me ? [300, 80, 300] : 120);
  }, [outed, live, e.grass, view.me]);
  if (!told) {
    return (
      <>
        <Cue tag="Ssh">{e.stayed ? 'She’s thinking about it' : 'She’s made her mind up'}</Cue>
        <Shout className="huge alone">{e.stayed ? 'Well…' : 'You.'}</Shout>
      </>
    );
  }
  if (pointing) {
    return (
      <>
        <Cue tag="Everybody">Somebody in here’s been talking to Susan</Cue>
        <Shout className="huge">Point at the grass!</Shout>
        <p className="aloud">Whoever you think it is. Now, all of you, and don’t put your hand down.</p>
      </>
    );
  }
  if (rolling) {
    return (
      <>
        <Cue tag="Ssh">Keep pointing</Cue>
        <Shout className="alone">And the grass was…</Shout>
      </>
    );
  }
  const paper = (
    <Dock>
      {e.grass && !outed ? (
        <p className="standfirst">Don’t go anywhere. There’s one more thing.</p>
      ) : view.host === view.me ? (
        <button className="main" onClick={() => act({ t: 'next', at: view.at })}>
          Get the paper
        </button>
      ) : (
        <p className="standfirst">{mateOf(view, view.host)}’s gone for the paper.</p>
      )}
    </Dock>
  );
  if (outed) {
    return (
      <>
        <Outed view={view} live={live} />
        {paper}
      </>
    );
  }
  return (
    <>
      <Cue tag="Everybody">{e.stayed ? '“One more year! One more year!”' : mine ? 'Wipe your feet' : `Wave to ${mateOf(view, e.taken)}`}</Cue>
      <Shout as="h1" className={live ? 'lands' : ''}>
        {e.stayed ? 'He’s staying' : `${mine ? 'You’re going home' : `She’s got ${mateOf(view, e.taken)}`}${again ? ' again' : ''}`}
      </Shout>
      {e.stayed ? (
        <>
          <Frame picture={picture} />
          <Plaque years={view.years} flips={live} />
          <p className="aloud">{e.year}</p>
        </>
      ) : (
        <>
          <div className="taken">
            <Mug view={view} id={e.taken!} />
          </div>
          <p className="aloud">
            {mine
              ? again
                ? 'Your cardigan’s where you left it. It’s shepherd’s pie. You’re Barry again.'
                : 'She’s got you a cardigan. It’s shepherd’s pie. You’re called Barry now.'
              : `${again ? 'He knew the way. He got in the front.' : 'He’s got a cardigan on already.'} The real Barry was a coat the whole time.`}
          </p>
          {spoken && view.barry && <FromTheBar picture={picture}>{view.barry.line}</FromTheBar>}
        </>
      )}
      {paper}
    </>
  );
}

/** It was him all along. */
function Outed({ view, live }: { view: View; live: boolean }) {
  const e = view.ending!;
  const mine = e.grass === view.me;
  const sold = e.taken === view.me ? 'you' : mateOf(view, e.taken);
  const what = e.stayed
    ? mine
      ? 'That’s fair. You promised Susan he’d be home, and she’d like her money back.'
      : 'He promised Susan he’d be home tonight, and she’d like her money back.'
    : e.taken === e.grass
      ? `${mine ? 'You got her here, and she took you home.' : 'He got her here, and she took him home.'} Nobody’s ever deserved a cardigan more.`
      : mine
        ? `You sold ${sold} for five pork scratchings. You’d have done it for three.`
        : `He sold ${sold} for five pork scratchings. He’d have done it for three.`;
  return (
    <>
      <Cue tag={mine ? 'Busted' : 'Everybody'}>{mine ? 'You can stop pointing now' : 'Say sorry to whoever you’re pointing at'}</Cue>
      <Shout as="h1" className={live ? 'lands' : ''}>
        {mine ? 'It was you' : `It was ${mateOf(view, e.grass)}`}
      </Shout>
      <div className="the-grass">
        <Mug view={view} id={e.grass!} />
      </div>
      <p className="aloud">{what}</p>
    </>
  );
}

function Paper({ view, skew, act, picture }: Props) {
  useMood('paper');
  const e = view.ending!;
  const [fresh] = useState(() => Date.now() - view.movedAt - skew < 3_000);
  const best = Math.max(...e.score.map((s) => s.now));
  const isHost = view.host === view.me;
  const picked = (id: PlayerId) => e.picks.filter((p) => p.on === id).length;
  return (
    <>
      {fresh && e.stayed && <Scraps />}
      <article className="last-edition">
        <header className="masthead">
          <h1>The Gutter Herald</h1>
          <p className="strap">
            <span>The morning after</span>
            <span>One scratching</span>
          </p>
        </header>
        <Cue tag="Out loud">Read a piece each, from the top</Cue>
        {e.paper.map((piece, i) => (
          <section key={piece.title} className={`piece${i === 0 ? ' first' : ''}${piece.reader === view.me ? ' mine' : ''}`}>
            <h2>{piece.title}</h2>
            <p className="reader">{piece.reader === view.me ? 'You read this one out' : `${mateOf(view, piece.reader)} reads this one`}</p>
            {i === 0 && (
              <Frame picture={picture} caption={e.stayed ? `Barry, 63, last night. Or any night` : `Not pictured: ${mateOf(view, e.taken)}`} />
            )}
            {piece.text.map((t) => (
              <p key={t}>{t}</p>
            ))}
          </section>
        ))}
        <section className="piece">
          <h2>Pork scratchings</h2>
          <ol className="turnips">
            {e.score.map((s) => (
              <li key={s.who} className={s.now === best ? 'best' : ''}>
                <Mug view={view} id={s.who} />
                <p>
                  <b>{s.now === best ? (e.score.filter((x) => x.now === best).length > 1 ? 'Shares the bag' : 'Wins the bag') : orcOf(view, s.who)}</b>
                  <small>{[s.who === e.grass && 'Was the grass.', s.who === e.taken && 'Went home with Susan.', picked(s.who) > 0 && `${picked(s.who)} ${picked(s.who) === 1 ? 'vote' : 'votes'} for most Barry.`].filter(Boolean).join(' ')}</small>
                </p>
                <strong>
                  {s.now}
                  {view.game > 1 && <small>{s.total} in all</small>}
                </strong>
              </li>
            ))}
          </ol>
        </section>
      </article>
      {isHost && <Length view={view} act={act} />}
      <p className="quiet">Next time he’s somewhere else, she’s got new questions, and something’s different about the pub.</p>
      {isHost ? (
        <button className="main" onClick={() => act({ t: 'again' })}>
          Same again?
        </button>
      ) : (
        <p className="standfirst">{mateOf(view, view.host)} can start another one.</p>
      )}
      <OtherGame>There’s another game. It’s got a goose in it.</OtherGame>
      <details className="how">
        <summary>The noises</summary>
        <Noises view={view} act={act} />
      </details>
    </>
  );
}

/** The title card on the way into each part that needs one. */
export const cardFor = (view: View): Card | null => {
  switch (view.phase) {
    case 'brief':
      return { title: 'Lock the door', under: 'Phones up loud. Susan could ring any of you.', mood: 'ink' };
    case 'last':
      return view.turn!.no === 1 ? { title: 'Last orders', under: `She wants the whole story again, a bit each. ${mistakes(view)}.`, mood: 'ink' } : null;
    case 'lineup':
      return view.turn!.no === 1 ? { title: 'Everybody’s Barry', under: 'She’s got a question for each of you.', mood: 'red' } : null;
    default:
      return null;
  }
};
