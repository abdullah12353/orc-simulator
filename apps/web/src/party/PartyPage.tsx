import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { banks, isCode, MAX_NAME, type Action } from '@orc/party';
import { OtherGame } from '../games/OtherGame.tsx';
import { lastName, openRoom, PartySocket, type Line } from './socket.ts';
import { loadClip, wakeSound } from './sound.ts';
import { fetchPictures } from './pictures.ts';
import { HowTo, Screen } from './screens.tsx';
import { Face } from './pieces.tsx';
import './party.css';

// Moat Means Moat (#83): `/party` opens or finds a room, `/party/CODE` is a phone in it. No sign-in: the
// room's code is the way in. Everything on screen comes from the room's own state (./socket.ts).

const codeInPath = () => {
  const code = (location.pathname.split('/')[2] ?? '').toUpperCase();
  return isCode(code) ? code : null;
};

export function PartyPage() {
  const [code, setCode] = useState(codeInPath);
  useEffect(fetchPictures, []);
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
    else setError(WRONG);
  };
  return (
    <>
      <h1 className="nameplate-title">Moat Means Moat</h1>
      <LineUp />
      <HowTo />
      <p className="standfirst">You’re orcs, and you’re the government. There’s a crisis and two terrible plans. Tap the one the others’ll tap.</p>
      <button className="main" disabled={busy} onClick={() => void open()}>
        {busy ? 'Opening…' : 'Start a game'}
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
      <p className="quiet">3 to 8 of you, a phone each, about five minutes. No sign-in.</p>
      <OtherGame>There’s another game. It’s in the pub.</OtherGame>
    </>
  );
}
const WRONG = 'A code’s four letters, and never a vowel.';

const LineUp = () => (
  <div className="lineup" aria-hidden="true">
    {banks.FIRST_CAST.map((orc, i) => (
      <span key={orc} style={{ '--i': i } as CSSProperties}>
        <Face orc={orc} />
      </span>
    ))}
  </div>
);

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
  const place = view ? `${view.phase}.${view.at}` : '';
  useEffect(() => {
    // In braces: newer browsers answer a promise, which React would take for a clean-up.
    void scrollTo(0, 0);
  }, [place]);
  // Fetched before anybody's in it. A splash can't be late.
  const cast = view?.players.map((p) => p.orc).join();
  useEffect(() => {
    if (!place || !cast) return;
    for (const clip of ['splash', 'say-moat', 'say-moat-2', ...cast.split(',').map((orc) => `${orc}-name`)]) void loadClip(clip);
  }, [place, cast]);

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

  return (
    <>
      {!line.live && (
        <p className="signal" role="status">
          Lost the room. Getting it back…
        </p>
      )}
      <Screen view={line.view} skew={line.skew} act={(action: Action) => socket.current?.do(action)} />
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
        {line.names.length > 0 ? `${line.names.join(', ')} ${line.names.length > 1 ? 'are' : 'is'} already in.` : `Room ${code}’s yours. You’re the first one in.`}
        {line.playing && ' They’ve started, so you’re in from the next one.'}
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
