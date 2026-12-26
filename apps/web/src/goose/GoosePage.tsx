import { useEffect, useRef, useState, type FormEvent } from 'react';
import { isCode, MAX_NAME } from '@orc/party';
import type { Action } from '@orc/goose';
import { OtherGame } from '../games/OtherGame.tsx';
import { Goose, listed } from '../party/pieces.tsx';
import { wakeSound } from '../party/sound.ts';
import { Beats } from './beats.tsx';
import { Screen } from './screens.tsx';
import { GooseSocket, lastName, openRoom, type Line } from './socket.ts';
import '../party/party.css';
import './goose.css';

// Who's Got the Goose? (#95): `/goose` opens or finds a room, `/goose/CODE` is a phone in it. It works the way the other
// two do (../party/PartyPage.tsx): no sign-in, and everything on screen comes from the room's own state.

const codeInPath = () => {
  const code = (location.pathname.split('/')[2] ?? '').toUpperCase();
  return isCode(code) ? code : null;
};
const TITLE = 'Who’s Got the Goose?';

export function GoosePage() {
  const [code, setCode] = useState(codeInPath);
  useEffect(() => {
    document.title = TITLE;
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
    history.pushState(null, '', to ? `/goose/${to}` : '/goose');
    setCode(to);
  };
  return <main className="page front party goose">{code ? <Room key={code} code={code} leave={() => go(null)} /> : <Door enter={go} />}</main>;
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
  return (
    <>
      <h1 className="nameplate-title">{TITLE}</h1>
      <div className="big-goose">
        <Goose />
      </div>
      <h2 className="headline">One of you’s sat on it</h2>
      <p className="standfirst">It keeps changing hands. Listen for the honk, work out who’s got it, and if it’s you, keep a straight face.</p>
      <button className="main" disabled={busy} onClick={() => void open()}>
        {busy ? 'Opening…' : 'Open a room'}
      </button>
      <form
        className="code-form"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (isCode(typed)) enter(typed);
          else setError(WRONG);
        }}
      >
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
      <p className="quiet">4 to 8 of you in one room, a phone each, about 15 minutes. No acting, no getting up, no sign-in.</p>
      <OtherGame>There are other games. They’re louder.</OtherGame>
    </>
  );
}
const WRONG = 'A code’s four letters, and never a vowel.';

function Room({ code, leave }: { code: string; leave: () => void }) {
  const [line, setLine] = useState<Line>({ at: 'connecting' });
  const [refused, setRefused] = useState<string | null>(null);
  const socket = useRef<GooseSocket | null>(null);
  useEffect(() => {
    const s = new GooseSocket(code, setLine, setRefused);
    socket.current = s;
    return () => s.stop();
  }, [code]);
  useEffect(() => {
    if (!refused) return;
    const t = setTimeout(() => setRefused(null), 4_000);
    return () => clearTimeout(t);
  }, [refused]);
  useAwake(line.at === 'in');

  // Every screen starts at its top.
  const place = line.at === 'in' ? `${line.view.phase}.${line.view.at}` : '';
  useEffect(() => {
    // In braces: newer browsers answer a promise, which React would take for a clean-up.
    void scrollTo(0, 0);
  }, [place]);

  if (line.at === 'connecting') return <p className="quiet waiting-room">Finding the goose…</p>;
  if (line.at === 'no-room' || line.at === 'kicked') {
    return (
      <>
        <h1 className="nameplate-title">{TITLE}</h1>
        <p className="standfirst">{line.at === 'kicked' ? 'The host’s taken you off the list. Rude.' : `There’s no room called ${code}. It’s been and gone, or it never was.`}</p>
        <button className="main" onClick={leave}>
          Back to the start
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
          Lost the room. Getting it back…
        </p>
      )}
      <Screen view={line.view} act={act} />
      <Beats view={line.view} />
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
      <h1 className="nameplate-title">{TITLE}</h1>
      <p className="standfirst">
        {line.names.length > 0 ? `${listed(line.names)} ${line.names.length > 1 ? 'are' : 'is'} already in.` : `The room’s open. It’s ${code}, and you’re the first one in.`}
        {line.playing && ' They’ve started, so you’re in from the next round.'}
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
