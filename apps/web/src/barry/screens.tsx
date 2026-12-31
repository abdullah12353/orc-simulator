import { useEffect, useState } from 'react';
import { CALLS, END_MS, MAX_PLAYERS, MIN_PLAYERS, words, type Action, type PlayerId, type View } from '@orc/barry';
import { orcName } from '@orc/party';
import { Dock, listed, Mug, Scraps, useMood } from '../party/pieces.tsx';
import { buzz, playClip } from '../party/sound.ts';
import { Again, Clock, isAloud, Lobby, nameOf, Next, orcOf, times, useClips, usePassed } from '../party/table.tsx';
import { Frame, HowClose, Notebook, Shout, TapHim } from './pieces.tsx';
import { smallEnough } from './picture.ts';

// Where's Barry? (#89, #104). A phone rings, somebody lies, everybody says if they'd have believed it.

interface Props {
  view: View;
  /** What to add to one of the room's times to get this phone's. */
  skew: number;
  act: (action: Action) => void;
  picture: string | null;
  hang: (picture: string | null) => void;
}
const pub = (clip: string) => `../barry/${clip}`;

export function Screen(props: Props) {
  const { view } = props;
  switch (view.phase) {
    case 'lobby':
      return <Before {...props} />;
    case 'ring':
      return <Ring key={view.at} {...props} />;
    case 'lie':
      return <Lie key={view.at} {...props} />;
    case 'vote':
      return <Vote key={view.at} {...props} />;
    case 'verdict':
      return <TheVerdict key={view.at} {...props} />;
    case 'end':
      return <End key={view.at} {...props} />;
  }
}

export const Sign = () => (
  <div className="pub-sign">
    <p>
      The Leavers Arms<small>Nobody ever leaves</small>
    </p>
  </div>
);
export const HowTo = () => (
  <div className="one-thing">
    <strong>Lie to Susan before the beep</strong>
    <span>Three bad ones and she walks in</span>
  </div>
);

function Before({ view, act, picture, hang }: Props) {
  return (
    <Lobby
      view={view}
      act={act}
      path="barry"
      title={<Sign />}
      invite={{ title: 'Where’s Barry?', text: 'Get down the Leavers Arms. Bring a story.' }}
      how={<HowTo />}
      least={MIN_PLAYERS}
      most={MAX_PLAYERS}
      apart="You lie out loud in this one, so you’ve got to hear each other. Ring somebody first."
    >
      <TapHim picture={picture} caption="Tap him to check your phone’s loud enough." />
      {view.host === view.me && <HangIt picture={picture} hang={hang} />}
    </Lobby>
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

const Top = ({ view, skew, beeps = false }: Pick<Props, 'view' | 'skew'> & { beeps?: boolean }) => (
  <header className="which-one">
    <b>
      Call {view.call} of {view.calls}
    </b>
    <Clock view={view} skew={skew} beeps={beeps} />
  </header>
);

/** How long between one ring and the next. */
const RINGS_MS = 2_300;
function Ring({ view, skew, act }: Props) {
  const mine = view.caller === view.me;
  useMood(mine ? 'red' : 'paper');
  // It's his own phone that rings, even if they're all in one room. That's how he knows it's him.
  useEffect(() => {
    if (!mine) return;
    const ring = () => {
      void playClip(pub('ring'));
      buzz([400, 200, 400]);
    };
    ring();
    const t = setInterval(ring, RINGS_MS);
    return () => clearInterval(t);
  }, [mine]);
  useClips(view.movedAt + skew, isAloud(view) && view.ring ? [{ clip: pub(view.ring.clip), after: 1_500 }] : []);
  return (
    <>
      <Top view={view} skew={skew} />
      <Shout as="h1">{mine ? 'It’s Susan!' : `${nameOf(view, view.caller)}’s phone’s ringing`}</Shout>
      <div className="ringing">
        <Mug view={view} id={view.caller!} />
      </div>
      {view.ring && <FromBarry line={view.ring.line} />}
      <HowClose strikes={view.strikes} />
      {mine && (
        <Dock>
          <button
            className="main pick-up"
            onClick={() => {
              void playClip(pub('pickup'));
              act({ t: 'answer', at: view.at });
            }}
          >
            Pick it up
          </button>
        </Dock>
      )}
    </>
  );
}

const FromBarry = ({ line, loud = false }: { line: string; loud?: boolean }) => (
  <p className={`from-barry${loud ? ' loud' : ''}`} role="status">
    <b>Barry</b> {line}
  </p>
);

function Lie({ view, skew, act }: Props) {
  const mine = view.caller === view.me;
  useMood(mine ? 'red' : 'paper');
  const { shout, movedAt } = view;
  useClips(movedAt + skew, isAloud(view) && shout ? [{ clip: pub(shout.clip), after: shout.after }] : []);
  const shouted = usePassed(shout ? [movedAt + skew + shout.after] : []) > 0;
  const started = usePassed([movedAt + skew + 1_600]) > 0;
  const him = nameOf(view, view.caller);
  return (
    <>
      <Top view={view} skew={skew} beeps={mine || isAloud(view)} />
      <Notebook>{view.ask}</Notebook>
      <Shout>{mine ? 'Lie to her. Out loud.' : `${him}’s got to lie`}</Shout>
      {!mine && <p className="standfirst">Listen to {him}. Then you say if she’d have it.</p>}
      {shouted && <FromBarry line={shout!.line} loud />}
      {mine && (
        <Dock>
          <button className="main" disabled={!started} onClick={() => act({ t: 'said', at: view.at })}>
            That’s my story
          </button>
        </Dock>
      )}
    </>
  );
}

function Vote({ view, skew, act }: Props) {
  const mine = view.caller === view.me;
  useMood(mine ? 'ink' : 'paper');
  useClips(view.movedAt + skew, isAloud(view) ? [{ clip: pub('buzzer'), after: 0, loud: 0.8 }] : []);
  const him = nameOf(view, view.caller);
  const slow = view.players.filter((p) => !p.away && p.id !== view.caller && !view.voted.includes(p.id)).map((p) => p.name);
  return (
    <>
      <Top view={view} skew={skew} />
      <Shout as="h1">{mine ? 'They’re making their minds up' : `Would you believe ${him}?`}</Shout>
      <Notebook className="small">{view.ask}</Notebook>
      {!mine && (
        <div className="plans two" role="group" aria-label={`Would you believe ${him}?`}>
          {[true, false].map((believed) => (
            <button
              key={String(believed)}
              type="button"
              className={`plan${view.vote === believed ? ' on' : ''}`}
              aria-pressed={view.vote === believed}
              onClick={() => {
                buzz(25);
                act({ t: 'vote', at: view.at, believed });
              }}
            >
              {believed ? 'Believe it' : 'Rubbish'}
            </button>
          ))}
        </div>
      )}
      <p className="quiet">{slow.length === 0 ? 'That’s everybody.' : `Waiting for ${slow.length > 2 ? `${slow.length} of them` : listed(slow.map((n) => (n === nameOf(view, view.me) ? 'you' : n)))}.`}</p>
    </>
  );
}

/** What it sounds like when she's a step nearer. */
const NEARER = ['zip', 'car', 'knock'];
const THINKS_MS = 1_300;
function TheVerdict({ view, skew, act }: Props) {
  const { bought, believed, rubbish, susan, barry } = view.verdict!;
  const mine = view.caller === view.me;
  const from = view.movedAt + skew;
  const known = usePassed([from + THINKS_MS]) > 0;
  useMood(known && !bought ? 'red' : 'paper');
  useClips(from, isAloud(view) ? [...(bought ? [] : [{ clip: pub(NEARER[view.strikes - 1]!), after: THINKS_MS }]), { clip: pub(barry.clip), after: THINKS_MS + (bought ? 300 : 1_900) }] : []);
  useEffect(() => {
    if (known && !bought) buzz(mine ? [200, 80, 300] : 60);
  }, [known, bought, mine]);
  const him = mine ? 'you' : nameOf(view, view.caller);
  if (!known) return <Shout as="h1">And Susan says…</Shout>;
  const who = (ids: readonly PlayerId[]) => listed(ids.map((id) => (id === view.me ? 'you' : nameOf(view, id))));
  const over = view.strikes === words.STEPS.length;
  return (
    <>
      {bought && mine && <Scraps />}
      <Shout as="h1">{bought ? `She believes ${him}!` : 'She’s not having it'}</Shout>
      <Notebook className="small">{susan}</Notebook>
      <HowClose strikes={view.strikes} />
      <FromBarry line={barry.line} />
      <p className="who-said">
        {believed.length > 0 && (
          <>
            <b>Believed it:</b> {who(believed)}.{' '}
          </>
        )}
        {rubbish.length > 0 && (
          <>
            <b>Rubbish:</b> {who(rubbish)}.
          </>
        )}
        {believed.length + rubbish.length === 0 && 'Nobody said a word, so she let it go.'}
      </p>
      <Next view={view} act={act} ready={view.ready}>
        {over ? 'Open the door' : view.call === CALLS ? 'Is that everybody?' : 'Who’s she ringing next?'}
      </Next>
    </>
  );
}

function End({ view, skew, act, picture }: Props) {
  const { taken, last } = view;
  useMood(taken ? 'red' : 'paper');
  const mine = taken === view.me;
  useClips(
    view.movedAt + skew,
    isAloud(view)
      ? taken
        ? [
            { clip: pub('creak'), after: 100 },
            { clip: pub('car-door'), after: 2_400 },
            { clip: pub('drive-off'), after: 3_600 },
          ]
        : [{ clip: pub(last!.clip), after: 300 }]
      : [],
  );
  const table = [...view.players].sort((a, b) => b.lies - a.lies);
  const best = table[0]!.lies;
  const liars = table.filter((p) => p.lies === best && best > 0).map((p) => (p.id === view.me ? 'You' : p.name));
  return (
    <>
      {!taken && <Scraps />}
      <Shout as="h1">{taken ? 'Susan’s here' : 'One more year!'}</Shout>
      {taken ? (
        <div className="ringing still">
          <Mug view={view} id={taken} />
        </div>
      ) : (
        <Frame picture={picture} />
      )}
      <p className="standfirst">
        {taken
          ? `She can’t find Barry, so she’s taking ${mine ? 'you' : `${nameOf(view, taken)}, playing ${orcName(orcOf(view, taken))},`} home instead. ${mine ? 'You’re' : 'He’s'} having ${mine ? 'your' : 'his'} tea at the table and ${mine ? 'you’re' : 'he’s'} doing the gutters.`
          : 'She’s hung up and gone to bed. Barry can stay in the pub. He was always going to.'}
      </p>
      {liars.length > 0 && (
        <p className="who-said">
          <b>{liars.length > 1 ? 'Best liars' : 'Best liar'}:</b> {listed(liars)}, with {best === 1 ? 'one she believed' : `${best} she believed`}.
        </p>
      )}
      <ul className="lads" aria-label="Lies she believed">
        {table.map((p) => (
          <li key={p.id}>
            <Mug view={view} id={p.id} />
            <small>
              {p.lies} {p.lies === 1 ? 'lie' : 'lies'}
              {p.taken > 0 && `, taken home ${times(p.taken)}`}
            </small>
          </li>
        ))}
      </ul>
      <Again view={view} skew={skew} after={END_MS} act={act} />
    </>
  );
}
