import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { banks, isCode, MAX_NAME } from '@orc/party';
import { MIN_PLAYERS, type Action, type CardId } from '@orc/goose';
import { OtherGame } from '../games/OtherGame.tsx';
import { Face, listed } from '../party/pieces.tsx';
import { fetchPictures } from '../party/pictures.ts';
import { wakeSound } from '../party/sound.ts';
import { Background } from './Background.tsx';
import { Beats } from './beats.tsx';
import { CardFace } from './cards.tsx';
import { Guide, InShort, Popup } from './Guide.tsx';
import { Screen, Title } from './screens.tsx';
import { Skagrot } from './Skagrot.tsx';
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
  /** The room he's opened to have a go on his own: the orcs sit down as soon as he's in. */
  const [alone, setAlone] = useState<string | null>(null);
  useLayoutEffect(() => {
    // Its own colours (./goose.css), on the page itself, so there's no newsprint round the edges.
    document.documentElement.dataset.game = 'goose';
    return () => void delete document.documentElement.dataset.game;
  }, []);
  useEffect(fetchPictures, []);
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
  const go = (to: string | null, onHisOwn = false) => {
    setAlone(onHisOwn ? to : null);
    history.pushState(null, '', to ? `/goose/${to}` : '/goose');
    setCode(to);
  };
  return <main className="page front party goose">{code ? <Room key={code} code={code} alone={alone === code} leave={() => go(null)} /> : <Door enter={go} />}</main>;
}

const FAN: CardId[] = ['listen', 'peek', 'goose', 'swap', 'pass'];

/** Open a room, have a go on your own, or type somebody else's code. */
function Door({ enter }: { enter: (code: string, alone?: boolean) => void }) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = async (alone: boolean) => {
    setBusy(true);
    try {
      enter(await openRoom(), alone);
    } catch {
      setError('Couldn’t open a room. Check your signal and try again.');
      setBusy(false);
    }
  };
  return (
    <>
      <Title />
      <div className="fan" aria-hidden="true">
        {FAN.map((card) => (
          <CardFace key={card} card={card} />
        ))}
      </div>
      <p className="standfirst">One of you’s secretly got a goose. Work out who before the bell goes.</p>
      <button className="main" disabled={busy} onClick={() => void open(false)}>
        {busy ? 'Opening…' : 'Open a room'}
      </button>
      <button disabled={busy} onClick={() => void open(true)}>
        Try it on your own first, with three orcs
      </button>
      <Popup label="How it works" title="How it works" className="">
        <InShort />
        <Guide />
      </Popup>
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
      <p className="quiet">Up to 8 of you in one room, a phone each, about 15 minutes. If there aren’t four of you, orcs make up the numbers. No acting, no getting up, no sign-in.</p>
      <OtherGame>There are other games. They’re louder.</OtherGame>
    </>
  );
}
const WRONG = 'A code’s four letters, and never a vowel.';

function Room({ code, alone, leave }: { code: string; alone: boolean; leave: () => void }) {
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

  // On his own: he's nobody to tell his name to, and the orcs are sat down before he gets there.
  const [begun, setBegun] = useState(!alone);
  const asked = !begun && line.at === 'stranger' && !line.error;
  const empty = !begun && line.at === 'in' && line.view.phase === 'lobby' && line.view.players.length === 1;
  const off = line.at === 'in' && line.view.phase !== 'lobby';
  useEffect(() => {
    if (asked) socket.current?.join(lastName() || 'Me');
  }, [asked]);
  useEffect(() => {
    if (!empty) return;
    for (let i = 1; i < MIN_PLAYERS; i++) socket.current?.do({ t: 'stand-in' });
    socket.current?.do({ t: 'start' });
  }, [empty]);
  useEffect(() => {
    if (begun) return;
    // If it's not got going by itself, he can have the lobby and do it by hand.
    const t = setTimeout(() => setBegun(true), off ? 0 : 5_000);
    return () => clearTimeout(t);
  }, [begun, off]);

  // Every screen starts at its top.
  const place = line.at === 'in' ? `${line.view.phase}.${line.view.at}` : '';
  useEffect(() => {
    // In braces: newer browsers answer a promise, which React would take for a clean-up.
    void scrollTo(0, 0);
  }, [place]);

  const finding = <p className="quiet waiting-room">Finding the goose…</p>;
  if (line.at === 'connecting' || asked) return finding;
  // The beats are there from before the deal, or he'd never be shown it.
  if (!begun && line.at === 'in' && !off)
    return (
      <>
        {finding}
        <Beats key="beats" view={line.view} />
      </>
    );
  if (line.at === 'no-room' || line.at === 'kicked') {
    return (
      <>
        <Title />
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
      <Screen view={line.view} skew={line.skew} act={act} />
      <Beats key="beats" view={line.view} />
      <Skagrot view={line.view} />
      <Background view={line.view} />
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
        <p>You’ll be one of this lot.</p>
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
