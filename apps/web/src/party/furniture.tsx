import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { banks, orcName, type Action, type PlayerId, type View } from '@orc/party';
import { LENGTHS } from './clips.ts';
import { columns, Goose, listed, mateOf, nameOf, OrcHead, PickMug, useReached } from './pieces.tsx';
import { RUDE, revealMs } from './score.ts';
import { playClip, shutUp, wakeSound } from './sound.ts';
import { Tutorial } from './Tutorial.tsx';

// What's on the phone in every phase of the party (#83, #87): the running tally at the top, the bar at the
// thumb (your card, a heckle, and snitching), the shout when somebody's caught, and the cover over a secret.

export type Act = (action: Action) => void;

/** The top strip: which crisis, and how they've gone. It keeps a straight face until the result's been turned over. */
export function Tally({ view, skew }: { view: View; skew: number }) {
  const told = useReached(view.phase === 'result' ? view.movedAt + skew + revealMs(view).what : 0);
  const history = told ? view.history : view.history.slice(0, -1);
  const lost = history.filter((h) => h.wreckers > 0).length;
  const left = view.toLose - lost;
  return (
    <div className="tally">
      <ol aria-label="How the crises have gone">
        {Array.from({ length: view.crises }, (_, i) => {
          const h = history[i];
          const state = h ? (h.wreckers > 0 ? 'disaster' : 'sorted') : i + 1 === view.round ? 'now' : 'to come';
          return (
            <li key={i} className={state.replace(' ', '-')}>
              <span aria-hidden="true">{h ? (h.wreckers > 0 ? '✗' : '✓') : i + 1}</span>
              <span className="sr">{`Crisis ${i + 1}: ${state}`}</span>
            </li>
          );
        })}
      </ol>
      <p>{left > 0 ? `${left} more disaster${left === 1 ? '' : 's'} and the goose is winning` : 'You’ve got to catch the goose now'}</p>
    </div>
  );
}

/** Covered until it's tapped, and covered again by itself: there are people sat either side of you. */
export function Secret({ label, onSeen, children }: { label: string; onSeen?: () => void; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setOpen(false), 15_000);
    return () => clearTimeout(t);
  }, [open]);
  return (
    <button
      type="button"
      className={`secret${open ? ' open' : ''}`}
      aria-expanded={open}
      onClick={() => {
        if (!open) onSeen?.();
        setOpen(!open);
      }}
    >
      {open ? (
        <span className="inside">
          {children}
          <small className="again">Tap to hide it</small>
        </span>
      ) : (
        <span className="cover">
          <strong>{label}</strong>
          <span>Shield your phone, then tap</span>
        </span>
      )}
    </button>
  );
}

/** What only you know about yourself. */
export function MySecret({ view }: { view: View }) {
  const you = view.you!;
  if (you.goose) {
    return (
      <>
        <Goose />
        <strong className="big">You’re a goose.</strong>
        <span>Get sent. Wreck it. Look upset.</span>
        <span>
          You need {view.toLose} disasters, and nobody pointing at you when the moat comes up.
          {you.otherGeese.length > 0 && ` ${listed(you.otherGeese.map((id) => nameOf(view, id)))} is one too, and knows about you.`}
        </span>
      </>
    );
  }
  return (
    <>
      <OrcHead />
      <strong className="big">You’re an orc.</strong>
      <span>Get the crises sorted and find the goose.</span>
      <span>
        <b>And quietly:</b> {you.aim}
      </span>
    </>
  );
}

/** Your orc's mouth: a line of his or a noise, out of your own phone, whenever you fancy. */
function Heckle({ view }: { view: View }) {
  const [busy, setBusy] = useState(0);
  const pack = useRef<string[]>([]);
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setBusy(0), busy);
    return () => clearTimeout(t);
  }, [busy]);
  // He's been told to keep it down, or everybody has.
  if (view.speaker === null || view.players.some((p) => p.id === view.me && p.quiet)) return null;
  const shout = () => {
    if (pack.current.length === 0) {
      const { orc } = view.you!;
      const own = banks.FIRST_CAST.includes(orc) ? ['heckle-1', 'heckle-2', 'heckle-3', 'heckle-4', 'reply-1', 'reply-2', 'noise-1', 'noise-2'].map((l) => `${orc}-${l}`) : ['growl', 'grunt', 'spit'];
      pack.current = [...own, 'burp', 'fart'].sort(() => Math.random() - 0.5);
    }
    const clip = pack.current.pop()!;
    shutUp();
    void playClip(clip, { or: 'grunt', chat: true });
    // Long enough for somebody else to get a word in.
    setBusy((LENGTHS[clip] ?? 2_000) + 3_000);
  };
  return (
    <button className={`heckle${busy ? ' busy' : ''}`} disabled={busy > 0} style={{ '--busy': `${busy}ms` } as CSSProperties} onClick={shout}>
      Heckle
    </button>
  );
}

/** The bar at the thumb: your own card, a heckle, and the Snitch button. */
export function Bar({ view, act }: { view: View; act: Act }) {
  const card = useRef<HTMLDialogElement>(null);
  const snitch = useRef<HTMLDialogElement>(null);
  const you = view.you!;
  return (
    <>
      <nav className="party-bar">
        <button onClick={() => card.current?.showModal()}>Who am I?</button>
        <Heckle view={view} />
        <button className="snitch" onClick={() => snitch.current?.showModal()}>
          Snitch!
        </button>
      </nav>
      <Sheet sheet={card} title={`${orcName(you.orc)}, ${you.job}`}>
        <p className="manner">{you.manner}.</p>
        <Secret label="Your secret">
          <MySecret view={view} />
        </Secret>
        <Laws view={view} />
        <Tutorial view={view} act={act} className="watch" label="How does this work again?" />
        <Noises view={view} act={act} />
      </Sheet>
      <Sheet sheet={snitch} title="Who’s broken the law?" className="grassing">
        <SnitchForm key={`${view.snitch?.no ?? 0}.${view.laws.length}`} view={view} act={act} done={() => snitch.current?.close()} />
      </Sheet>
    </>
  );
}

/** Every orc talks out of his own phone; the announcer and the crashing come out of one, and anyone can take that on. */
export function Noises({ view, act }: { view: View; act: Act }) {
  const mine = view.speaker === view.me;
  const quiet = view.players.some((p) => p.id === view.me && p.quiet);
  return (
    <section className="noises">
      <h2>The noises</h2>
      <p>
        {mine
          ? 'The announcer and the crashing come out of this phone. Turn it right up and put it in the middle, or connect it to a speaker.'
          : view.speaker === null
            ? 'They’re off. The fortress is eerily quiet.'
            : `${quiet ? 'Your phone’s keeping quiet.' : 'Your orc talks out of this phone, so turn it right up.'} ${mateOf(view, view.speaker)}’s phone does the announcer.`}
      </p>
      {view.speaker !== null && !quiet && <TryNoise />}
      <button type="button" onClick={() => act({ t: 'speaker', on: !mine })}>
        {mine ? 'Turn all the noises off' : view.speaker ? 'Do the announcer on my phone' : 'Turn them on'}
      </button>
      {!mine && view.speaker !== null && (
        <button type="button" onClick={() => act({ t: 'quiet', on: !quiet })}>
          {quiet ? 'Let my orc talk' : 'Keep my phone quiet'}
        </button>
      )}
    </section>
  );
}

/** So you find out it's on silent now, and not when your orc's supposed to be shouting. */
export function TryNoise() {
  const [n, setN] = useState(() => Math.floor(Math.random() * RUDE.length));
  return (
    <button
      type="button"
      className="try-noise"
      onClick={() => {
        wakeSound();
        setN(n + 1);
        // A phone that's only just been woken takes a moment.
        setTimeout(() => void playClip(RUDE[n % RUDE.length]!), 150);
      }}
    >
      {'Check it’s loud enough'}
    </button>
  );
}

function SnitchForm({ view, act, done }: { view: View; act: Act; done: () => void }) {
  const [on, setOn] = useState<PlayerId | null>(null);
  const others = view.seats.filter((id) => id !== view.me);
  return (
    <>
      <div className="line-up" style={columns(others.length)}>
        {others.map((id) => (
          <PickMug key={id} view={view} id={id} on={on === id} pick={() => setOn(id)} />
        ))}
      </div>
      <h2>{on ? `What’s ${mateOf(view, on)} done?` : 'Then what he’s done'}</h2>
      <div className="picks">
        {view.laws.map((l, i) => (
          <button
            key={l.text}
            type="button"
            className="law-pick"
            disabled={!on}
            onClick={() => {
              act({ t: 'snitch', on: on!, law: i });
              done();
            }}
          >
            {l.text}
          </button>
        ))}
      </div>
      <p className="quiet">Everyone’s phone tells them. There’s no appeal.</p>
    </>
  );
}

export function Laws({ view }: { view: View }) {
  return (
    <section className="laws">
      <h2>The law</h2>
      <ol>
        {view.laws.map((l) => (
          <li key={l.text}>{l.text}</li>
        ))}
      </ol>
    </section>
  );
}

function Sheet({ sheet, title, className = '', children }: { sheet: React.RefObject<HTMLDialogElement | null>; title: string; className?: string; children: ReactNode }) {
  const id = useId();
  return (
    <dialog
      ref={sheet}
      className={`sheet ${className}`}
      aria-labelledby={id}
      {...{ closedby: 'any' }}
      // Safari has no `closedby`: a tap on the backdrop lands outside the sheet's own box.
      onPointerUp={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        if (e.target === e.currentTarget && e.clientY < r.top) e.currentTarget.close();
      }}
    >
      <h1 id={id}>{title}</h1>
      {children}
      <button type="button" className="close" onClick={() => sheet.current?.close()}>
        Close
      </button>
    </dialog>
  );
}

/** Somebody's been snitched on: every phone says so, and his own honks. */
export function Caught({ view, onMe }: { view: View; onMe: () => void }) {
  const seen = useRef(view.snitch?.no ?? 0);
  const box = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<NonNullable<View['snitch']> | null>(null);
  const { snitch, me } = view;
  useEffect(() => {
    if (!snitch || snitch.no <= seen.current) return;
    seen.current = snitch.no;
    setNow(snitch);
    if (snitch.on === me) onMe();
    const t = setTimeout(() => setNow(null), snitch.on === me ? 8_000 : 4_500);
    return () => clearTimeout(t);
    // Only a new snitching counts, not every new view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snitch?.no]);
  useEffect(() => {
    // In the top layer, so it's over an open sheet as well.
    const el = box.current;
    // Older iPhones have no popovers: it still shows, only under a sheet.
    if (!el || !('showPopover' in el)) return;
    if (el.matches(':popover-open')) el.hidePopover();
    if (now) el.showPopover();
  }, [now]);
  return (
    <div ref={box} popover="manual" hidden={!now} className={`caught${now?.on === me ? ' me' : ''}`} role="alert" onClick={() => setNow(null)}>
      {now && (
        <>
          <strong>{now.on === me ? 'You’ve been snitched on' : `${mateOf(view, now.on)}’s been caught`}</strong>
          <span>{now.law}</span>
          <small>{now.by === me ? 'You did that. You grass.' : `Grassed up by ${nameOf(view, now.by)}.`}</small>
        </>
      )}
    </div>
  );
}
