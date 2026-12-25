import { useEffect, useRef, useState, type FormEvent } from 'react';
import { isCode, MAX_NAME } from '@orc/party';
import type { Action } from '@orc/barry';
import { OtherGame } from '../games/OtherGame.tsx';
import { listed } from '../party/pieces.tsx';
import { buzz, wakeSound } from '../party/sound.ts';
import { BarrySocket, lastName, openRoom, type Line } from './socket.ts';
import { Curtain, Frame, mateOf } from './pieces.tsx';
import { cardFor, Screen, Sign } from './screens.tsx';
import { useScore } from './useScore.ts';
import '../party/party.css';
import './barry.css';

// Where's Barry? (#89): `/barry` opens or finds a pub, `/barry/CODE` is a phone in it. It works the way Moat Means
// Moat does (../party/PartyPage.tsx): no sign-in, and everything on screen comes from the room's own state.

const codeInPath = () => {
  const code = (location.pathname.split('/')[2] ?? '').toUpperCase();
  return isCode(code) ? code : null;
};

export function BarryPage() {
  const [code, setCode] = useState(codeInPath);
  useEffect(() => {
    document.title = 'Where’s Barry?';
    const back = () => setCode(codeInPath());
    addEventListener('popstate', back);
    addEventListener('pointerdown', wakeSound);
    addEventListener('click', wakeSound);
    return () => {
      removeEventListener('popstate', back);
      removeEventListener('pointerdown', wakeSound);
      removeEventListener('click', wakeSound);
    };
  }, []);
  const go = (to: string | null) => {
    history.pushState(null, '', to ? `/barry/${to}` : '/barry');
    setCode(to);
  };
  return <main className="page front party barry">{code ? <Room key={code} code={code} leave={() => go(null)} /> : <Door enter={go} />}</main>;
}

/** Open a pub, or type somebody else's code. */
function Door({ enter }: { enter: (code: string) => void }) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = async () => {
    setBusy(true);
    try {
      enter(await openRoom());
    } catch {
      setError('Couldn’t open the pub. Check your signal and try again.');
      setBusy(false);
    }
  };
  const join = (e: FormEvent) => {
    e.preventDefault();
    if (isCode(typed)) enter(typed);
    else setError(WRONG);
  };
  return (
    <>
      <h1 className="nameplate-title">Where’s Barry?</h1>
      <Sign />
      <h2 className="headline">He said he’d be home for his tea</h2>
      <p className="standfirst">That was years ago. You’re orcs, he’s your best mate, and his wife’s ringing round the pub. Lie to her.</p>
      <button className="main" disabled={busy} onClick={() => void open()}>
        {busy ? 'Unlocking…' : 'Open the pub'}
      </button>
      <form className="code-form" onSubmit={join}>
        <label>
          Got a code? Type it in
          <input
            className="code-input"
            value={typed}
            onChange={(e) => {
              const code = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
              setTyped(code);
              setError(code.length === 4 && !isCode(code) ? WRONG : null);
              if (isCode(code)) enter(code);
            }}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
          />
        </label>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <Frame picture={null} caption="He voted Leave. He’s never left." />
      <p className="quiet">3 to 8 of you in one room, a phone each, 10 minutes. Rude words, no sign-in.</p>
      <OtherGame>There’s another game. It’s got a goose in it.</OtherGame>
    </>
  );
}
const WRONG = 'A code’s four letters, and never a vowel.';

function Room({ code, leave }: { code: string; leave: () => void }) {
  const [line, setLine] = useState<Line>({ at: 'connecting' });
  const [refused, setRefused] = useState<string | null>(null);
  const [picture, setPicture] = useState<string | null>(null);
  const socket = useRef<BarrySocket | null>(null);
  useEffect(() => {
    const s = new BarrySocket(code, setLine, setRefused, setPicture);
    socket.current = s;
    return () => s.stop();
  }, [code]);
  useEffect(() => {
    if (!refused) return;
    const t = setTimeout(() => setRefused(null), 4_000);
    return () => clearTimeout(t);
  }, [refused]);
  useAwake(line.at === 'in');

  const view = line.at === 'in' ? line.view : null;
  const skew = line.at === 'in' ? line.skew : 0;
  // Every screen starts at its top.
  const place = view ? `${view.phase}.${view.game}.${view.at}` : '';
  useEffect(() => {
    // In braces: newer browsers answer a promise, which React would take for a clean-up.
    void scrollTo(0, 0);
  }, [place]);
  useScore(view, skew);

  if (line.at === 'connecting') return <p className="quiet waiting-room">Finding the pub…</p>;
  if (line.at === 'no-room' || line.at === 'kicked') {
    return (
      <>
        <h1 className="nameplate-title">Where’s Barry?</h1>
        <p className="standfirst">{line.at === 'kicked' ? 'The host’s barred you. Rude.' : `There’s no pub called ${code}. It’s shut, or it never was.`}</p>
        <button className="main" onClick={leave}>
          Back outside
        </button>
      </>
    );
  }
  if (line.at === 'stranger') return <WhoAreYou code={code} line={line} join={(name) => socket.current?.join(name)} />;

  const act = (action: Action) => socket.current?.do(action);
  return (
    <>
      {!line.live && (
        <p className="signal" role="status">
          Lost the pub. Getting it back…
        </p>
      )}
      <Screen view={line.view} skew={skew} act={act} picture={picture} hang={(p) => socket.current?.hang(p)} />
      <Curtain place={place} card={cardFor(line.view)} />
      <Caught line={line} />
      <div className="refused" role="alert">
        {refused && <p>{refused}</p>}
      </div>
    </>
  );
}

/** Two of them said so: every phone says it, over the top of whatever's there. */
function Caught({ line }: { line: Extract<Line, { at: 'in' }> }) {
  const { claim, me } = line.view;
  const [now, setNow] = useState<typeof claim>(null);
  const time = claim?.backed ? claim.time : 0;
  const seen = useRef(time);
  useEffect(() => {
    if (time <= seen.current) return;
    seen.current = time;
    setNow(claim);
    if (claim!.on === me) buzz([200, 80, 300]);
    const t = setTimeout(() => setNow(null), 2_600);
    return () => clearTimeout(t);
    // Only a new catch counts, not every new view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [time]);
  if (!now) return null;
  return (
    <div className={`caught${now.on === me ? ' mine' : ''}`} role="alert" onClick={() => setNow(null)}>
      <strong>{now.on === me ? 'Caught!' : `${mateOf(line.view, now.on)}’s been caught`}</strong>
      <small>{now.by === me ? 'You did that. You grass.' : `Grassed up by ${mateOf(line.view, now.by)}.`}</small>
    </div>
  );
}

function WhoAreYou({ code, line, join }: { code: string; line: Extract<Line, { at: 'stranger' }>; join: (name: string) => void }) {
  const [name, setName] = useState(lastName);
  return (
    <>
      <h1 className="nameplate-title">Where’s Barry?</h1>
      <p className="standfirst">
        {line.names.length > 0 ? `${listed(line.names)} ${line.names.length > 1 ? 'are' : 'is'} already in.` : `The pub’s open. It’s ${code}, and you’re the first one in.`}
        {line.playing && ' They’ve started, so you’ll watch this one and play the next.'}
      </p>
      <form
        className="who"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) join(name.trim());
        }}
      >
        <label>
          What do they call you?
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_NAME} autoComplete="nickname" enterKeyHint="go" autoFocus />
        </label>
        {line.error && (
          <p className="error" role="alert">
            {line.error}
          </p>
        )}
        <button className="main" disabled={!name.trim()}>
          I’m in
        </button>
      </form>
    </>
  );
}

/** Keeps the screen on while there's a game, where the phone allows it. */
function useAwake(on: boolean): void {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let stopped = false;
    const take = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (stopped) void lock.release();
      } catch {
        // low battery, or not allowed
      }
    };
    void take();
    // The phone lets go of it whenever the page is hidden.
    document.addEventListener('visibilitychange', take);
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', take);
      void lock?.release();
    };
  }, [on]);
}
