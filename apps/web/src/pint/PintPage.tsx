import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { banks, isCode, MAX_NAME } from '@orc/party';
import { OtherGame } from '../games/OtherGame.tsx';
import { Face, listed } from '../party/pieces.tsx';
import { fetchPictures } from '../party/pictures.ts';
import { mixWithCalls, wakeSound } from '../party/sound.ts';
import { Barry, Boris, Goose, Milkshake, Nigel, Rishi } from './art.tsx';
import { aliasOf } from './happenings.tsx';
import { Heckles } from './Heckle.tsx';
import { fetchNoises } from './noises.ts';
import { RoomContext, type Heard, type Room } from './room.ts';
import { Screen, Title } from './screens.tsx';
import { lastName, openRoom, PintSocket, type Line } from './socket.ts';
import '../party/party.css';
import './pint.css';

// A Pint Too Farage: `/pint` opens or finds a room, `/pint/CODE` is a phone in it. It works the way the others do
// (../party/PartyPage.tsx): no sign-in, and everything on screen comes from the room's own state.

const codeInPath = () => {
  const code = (location.pathname.split('/')[2] ?? '').toUpperCase();
  return isCode(code) ? code : null;
};

export function PintPage() {
  const [code, setCode] = useState(codeInPath);
  useLayoutEffect(() => {
    // Its own colours (./pint.css), on the page itself.
    document.documentElement.dataset.game = 'pint';
    const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const was = bar?.content;
    if (bar) bar.content = '#4a1420';
    return () => {
      delete document.documentElement.dataset.game;
      if (bar && was) bar.content = was;
    };
  }, []);
  useEffect(fetchPictures, []);
  useEffect(() => {
    document.title = 'A Pint Too Farage';
    const back = () => setCode(codeInPath());
    const wake = () => {
      wakeSound();
      fetchNoises();
    };
    addEventListener('popstate', back);
    addEventListener('pointerdown', wake);
    addEventListener('click', wake);
    return () => {
      removeEventListener('popstate', back);
      removeEventListener('pointerdown', wake);
      removeEventListener('click', wake);
    };
  }, []);
  const go = (next: string | null) => {
    history.pushState(null, '', next ? `/pint/${next}` : '/pint');
    setCode(next);
  };
  return <main className="page front party pint">{code ? <Inside key={code} code={code} leave={() => go(null)} /> : <Door enter={go} />}</main>;
}

const WRONG = 'A code’s four letters, and never a vowel.';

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
      <Title />
      <div className="mob" aria-hidden="true">
        <Boris />
        <Rishi />
        <Nigel look="hit" />
        <Barry mood="shout" />
        <Goose />
        <Milkshake />
      </div>
      <p className="standfirst">Barry’s big night out. Four stupid games, then the same again but drunk, and a paper at the end of it with your name in.</p>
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
      <p className="quiet">Two or three of you, a phone each, about five minutes. It’s a parody: the politicians are cartoons, and they never said any of it. No sign-in.</p>
      <OtherGame>There are other games. They need more of you.</OtherGame>
    </>
  );
}

function Inside({ code, leave }: { code: string; leave: () => void }) {
  const [line, setLine] = useState<Line>({ at: 'connecting' });
  const [refused, setRefused] = useState<string | null>(null);
  const socket = useRef<PintSocket | null>(null);
  const [heard, setHeard] = useState<readonly Heard[]>([]);
  const latest = useRef(line);
  latest.current = line;
  useEffect(() => {
    const s = new PintSocket(code, setLine, setRefused, (who, { mood, n }) => setHeard((all) => [...all.slice(-3), { id: (all.at(-1)?.id ?? 0) + 1, who, mood, n, at: Date.now() }]));
    socket.current = s;
    return () => s.stop();
  }, [code]);
  useEffect(() => {
    if (!refused) return;
    const t = setTimeout(() => setRefused(null), 3_500);
    return () => clearTimeout(t);
  }, [refused]);
  useAwake(line.at === 'in');

  // Every screen starts at its top.
  const place = line.at === 'in' ? `${line.view.phase}.${line.view.at}` : '';
  useEffect(() => {
    // In braces: newer browsers answer a promise, which React would take for a clean-up.
    void scrollTo(0, 0);
  }, [place]);

  // These don't change, so nothing in a round has to be set up again because somebody else did something.
  const does = useMemo(() => {
    const at = () => (latest.current.at === 'in' ? latest.current : null);
    const now = () => Date.now() - (at()?.skew ?? 0);
    return {
      now,
      act: (action: Parameters<Room['act']>[0]) => socket.current?.do(action, now()),
      play: (what: Parameters<Room['play']>[0]) => {
        const here = at();
        if (here) socket.current?.do({ t: 'mini', at: here.view.at, do: what }, now());
      },
      heckle: (what: Parameters<Room['heckle']>[0]) => socket.current?.heckle(what),
    };
  }, []);

  const where = line.at === 'in' ? line.view.where : null;
  useEffect(() => mixWithCalls(where === 'call'), [where]);

  if (line.at === 'connecting') return <p className="quiet waiting-room">Getting them in…</p>;
  if (line.at === 'no-room' || line.at === 'kicked') {
    return (
      <>
        <Title />
        <p className="standfirst">{line.at === 'kicked' ? 'You’re barred. The host did it, not Barry.' : `There’s no room called ${code}. It’s been and gone, or it never was.`}</p>
        <button className="main" onClick={leave}>
          Back to the start
        </button>
      </>
    );
  }
  if (line.at === 'stranger') return <WhoAreYou code={code} line={line} join={(name) => socket.current?.join(name)} />;

  const { view } = line;
  const room: Room = {
    ...does,
    view,
    heard,
    aloud: view.where !== 'here' || view.host === view.me,
    nameOf: (id) => aliasOf(view, does.now(), id) ?? view.players.find((p) => p.id === id)?.name ?? 'somebody',
  };
  return (
    <RoomContext.Provider value={room}>
      {!line.live && (
        <p className="signal" role="status">
          Lost the room. Getting it back…
        </p>
      )}
      <Screen />
      <Heckles />
      <div className="refused" role="alert">
        {refused && <p>{refused}</p>}
      </div>
    </RoomContext.Provider>
  );
}

function WhoAreYou({ code, line, join }: { code: string; line: Extract<Line, { at: 'stranger' }>; join: (name: string) => void }) {
  const [name, setName] = useState(lastName);
  return (
    <>
      <Title />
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
      <section className="this-lot" aria-label="The orcs">
        <p>You’ll be one of this lot. Barry says you’re all geniuses.</p>
        <div>
          {banks.FIRST_CAST.map((orc) => (
            <Face key={orc} orc={orc} />
          ))}
        </div>
      </section>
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
