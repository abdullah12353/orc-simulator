import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import { isCode } from '@orc/party';
import { BackOfHisHead, CARTOON } from '../barry/pieces.tsx';
import { CardFace } from '../goose/cards.tsx';
import { Face, Goose } from '../party/pieces.tsx';
import { Boris, Milkshake, Nigel } from '../pint/art.tsx';
import { WORKER_URL } from '../worker-url.ts';
import { isShut } from './shut.ts';
import { gameWith, GAMES } from './which-game.ts';
import '../party/party.css';
import '../barry/barry.css';
import './games.css';

// The front door (#91): the party games on one page, and one box that takes a code for any of them. It's at `/games`, and
// it's the whole front page at the games' own address (games.html).

export const FrontDoor = () => (
  <main className="page front party barry front-door">
    <h1 className="nameplate-title">Orc Nonsense</h1>
    <h2 className="headline">What’ll it be?</h2>
    <nav className="playbills" aria-label="The games">
      {!isShut('party') && (
        <a className="playbill for-moat" href="/party">
          <Orcs />
          <h3>Moat Means Moat</h3>
          <p>You’re the government. Don’t be the odd one out.</p>
          <small>5 minutes, mostly shouting</small>
        </a>
      )}
      {!isShut('barry') && (
        <a className="playbill for-pub" href="/barry">
          <Him />
          <h3>Where’s Barry?</h3>
          <p>He’s in the pub. His wife’s on the phone. Lie.</p>
          <small>5 minutes, mostly lying</small>
        </a>
      )}
      <a className="playbill for-cards" href="/goose">
        <Hand />
        <h3>Who’s Got the Goose?</h3>
        <p>You’ve all got a card, and one’s a goose. Find it.</p>
        <small>15 minutes, mostly staring</small>
      </a>
      <a className="playbill for-farage" href="/pint">
        <Regulars />
        <h3>A Pint Too Farage</h3>
        <p>There’s only two of you. Milkshake a politician.</p>
        <small>5 minutes, mostly dairy</small>
      </a>
    </nav>
    <CodeBox />
    <p className="quiet">A phone each, and 3 to 8 of you. If there’s only two, it’s Where’s Barry? or A Pint Too Farage. Rude words, no sign-in.</p>
  </main>
);

/** Three orcs, and then one of them isn't. */
const Orcs = () => (
  <div className="lineup" aria-hidden="true">
    {['krug', 'mudgut', 'skagrot'].map((orc, i) => (
      <span key={orc} style={{ '--i': i } as CSSProperties}>
        <Face orc={orc} />
        {i === 1 && (
          <span className="face wrong-un">
            <Goose />
          </span>
        )}
      </span>
    ))}
  </div>
);

/** Barry, drawn. Until there's a drawing, it's the back of his head. */
const Him = () => (
  <div className="him" aria-hidden="true">
    {CARTOON ? <img src={CARTOON} alt="" width={720} height={720} fetchPriority="high" /> : <BackOfHisHead />}
  </div>
);

/** Two of the regulars, and what's coming to them. */
const Regulars = () => (
  <div className="regulars" aria-hidden="true">
    <Boris />
    <Nigel look="hit" />
    <Milkshake />
  </div>
);

/** What somebody's holding, and wishing he wasn't. */
const Hand = () => (
  <div className="hand" aria-hidden="true">
    <CardFace card="listen" />
    <CardFace card="goose" />
    <CardFace card="swap" />
  </div>
);

/** Somebody's shouted a code at him, and he hasn't been listening to which game it was. */
function CodeBox() {
  const [typed, setTyped] = useState('');
  const [looking, setLooking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    // Back from the room, and the browser's kept this page as he left it: mid-look.
    const back = () => setLooking(false);
    addEventListener('pageshow', back);
    return () => removeEventListener('pageshow', back);
  }, []);

  const look = async (code: string) => {
    setLooking(true);
    setError(null);
    try {
      const game = await gameWith((g) => new WebSocket(`${WORKER_URL.replace(/^http/, 'ws')}/${g}/${code}/live`), GAMES.filter((g) => !isShut(g)));
      if (game) return location.assign(`/${game}/${code}`);
      setError(`There’s no ${code}. It’s been and gone, or somebody’s having you on.`);
    } catch {
      setError('Couldn’t find out. Check your signal and try again.');
    }
    setLooking(false);
  };
  return (
    <form
      className="code-form"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        if (looking) return;
        if (isCode(typed)) void look(typed);
        else setError(WRONG);
      }}
    >
      <label>
        {looking ? 'Having a look…' : 'Got a code? Type it in'}
        <span className="boxes">
          <input
            className="code-input"
            value={typed}
            readOnly={looking}
            onChange={(e) => {
              const code = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
              setTyped(code);
              setError(code.length === 4 && !isCode(code) ? WRONG : null);
              if (isCode(code) && code !== typed) void look(code);
            }}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
          />
        </span>
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
const WRONG = 'A code’s four letters, and never a vowel.';
