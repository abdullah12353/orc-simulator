import { useEffect, useRef, useState, type FormEvent } from 'react';
import { inPlay, isCode, MAX_NAME, type Action } from '@orc/party';
import { lastName, openRoom, PartySocket, type Line } from './socket.ts';
import { buzz, gong, honk, loadClip, wakeSound } from './sound.ts';
import { useScore } from './useScore.ts';
import { Screen } from './screens.tsx';
import { Bar, Caught, Tally } from './furniture.tsx';
import './party.css';

// Moat Means Moat (#83): `/party` opens or finds a room, `/party/CODE` is a phone in it. No sign-in: the
// room's code is the way in. Everything on screen comes from the room's own state (./socket.ts).

const codeInPath = () => {
  const code = (location.pathname.split('/')[2] ?? '').toUpperCase();
  return isCode(code) ? code : null;
};

export function PartyPage() {
  const [code, setCode] = useState(codeInPath);
  useEffect(() => {
    document.title = 'Moat Means Moat';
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
    history.pushState(null, '', to ? `/party/${to}` : '/party');
    setCode(to);
  };
  return <main className="page front party">{code ? <Room key={code} code={code} leave={() => go(null)} /> : <Door enter={go} />}</main>;
}

/** Open a room, or type somebody else's code. */
function Door({ enter }: { enter: (code: string) => void }) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = async () => {
    setBusy(true);
    try {
      enter(await openRoom());
    } catch {
      setError('Couldn’t open a room. Check your signal and try again.');
      setBusy(false);
    }
  };
  const join = (e: FormEvent) => {
    e.preventDefault();
    if (isCode(typed)) enter(typed);
    else setError('A code’s four letters, and never a vowel.');
  };
  return (
    <>
      <h1 className="nameplate-title">Moat Means Moat</h1>
      <p className="standfirst">
        The fortress has voted to leave the valley. Nobody knows what that means. You’re the Cabinet, you’ve got twenty minutes, and one of you is a goose.
      </p>
      <button className="main" disabled={busy} onClick={() => void open()}>
        {busy ? 'Opening…' : 'Open a room'}
      </button>
      <form className="code-form" onSubmit={join}>
        <label>
          Or join one with its code
          <input
            className="code-input"
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4));
              setError(null);
            }}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
          />
        </label>
        <button disabled={typed.length < 4}>Join</button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="quiet">For 3 to 8 people in the same room, a phone each. Rude words, no sign-in.</p>
    </>
  );
}

function Room({ code, leave }: { code: string; leave: () => void }) {
  const [line, setLine] = useState<Line>({ at: 'connecting' });
  const [refused, setRefused] = useState<string | null>(null);
  const socket = useRef<PartySocket | null>(null);
  useEffect(() => {
    const s = new PartySocket(code, setLine, setRefused);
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
  // A new screen starts at its top.
  const place = view ? `${view.phase}.${view.game}.${view.round}.${view.intro ?? ''}` : '';
  useEffect(() => {
    // In braces: newer browsers answer a promise, which React would take for a clean-up.
    void scrollTo(0, 0);
  }, [place]);

  useScore(view, line.at === 'in' ? line.skew : 0);
  // Any phone can be caught, so they've all got the goose ready.
  const dealt = view !== null && view.phase !== 'lobby';
  useEffect(() => {
    if (dealt) void loadClip('goose');
  }, [dealt]);

  // The row's over: every phone buzzes, and the Chair's says so out loud if there's no speaker to.
  const was = useRef(view?.phase);
  useEffect(() => {
    if (view && was.current !== view.phase) {
      if ((was.current === 'row' && view.phase === 'plan') || (was.current === 'last-row' && view.phase === 'accuse')) {
        if (view.speaker === null && view.chair === view.me) gong();
        buzz(200);
      } else if (view.waiting.includes(view.me)) buzz(60);
    }
    was.current = view?.phase;
  }, [view]);

  if (line.at === 'connecting') return <p className="quiet waiting-room">Finding room {code}…</p>;
  if (line.at === 'no-room' || line.at === 'kicked') {
    return (
      <>
        <h1 className="nameplate-title">Moat Means Moat</h1>
        <p className="standfirst">{line.at === 'kicked' ? 'The host’s taken you off the list. Rude.' : `There’s no room ${code}. It’s been and gone, or it never was.`}</p>
        <button className="main" onClick={leave}>
          Back to the door
        </button>
      </>
    );
  }
  if (line.at === 'stranger') return <WhoAreYou code={code} line={line} join={(name) => socket.current?.join(name)} />;

  const act = (action: Action) => socket.current?.do(action);
  const playing = inPlay(line.view.phase);
  return (
    <>
      {!line.live && (
        <p className="signal" role="status">
          Lost the room. Getting it back…
        </p>
      )}
      {playing && <Tally view={line.view} />}
      <Screen view={line.view} skew={line.skew} act={act} />
      {playing && line.view.you && <Bar view={line.view} act={act} />}
      <Caught view={line.view} onMe={() => {
          if (!line.view.players.some((p) => p.id === line.view.me && p.quiet)) honk();
          buzz([200, 80, 300]);
        }} />
      <div className="refused" role="alert">
        {refused && <p>{refused}</p>}
      </div>
    </>
  );
}

function WhoAreYou({ code, line, join }: { code: string; line: Extract<Line, { at: 'stranger' }>; join: (name: string) => void }) {
  const [name, setName] = useState(lastName);
  return (
    <>
      <h1 className="nameplate-title">Moat Means Moat</h1>
      <p className="standfirst">
        Room {code}.{' '}
        {line.names.length > 0 ? `${line.names.join(', ')} ${line.names.length > 1 ? 'are' : 'is'} already in there.` : 'You’re the first one here.'}
        {line.playing && ' They’ve started, so you’ll watch this one and play the next.'}
      </p>
      <form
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
          Join the Cabinet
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
