import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { orcName, type Action, type PlayerId, type View } from '@orc/party';
import { Tutorial } from './Tutorial.tsx';

// What's on the phone in every phase of the party (#83): the running tally at the top, the bar at the
// thumb (your card, and snitching), the shout when somebody's caught, and the cover over a secret.

export type Act = (action: Action) => void;

/** "Krúg (Dave)", or just his name before there are any orcs. */
export function nameOf(view: View, id: PlayerId | null | undefined): string {
  const p = view.players.find((x) => x.id === id);
  if (!p) return 'somebody';
  return p.orc ? `${orcName(p.orc)} (${p.name})` : p.name;
}
export const orcOf = (view: View, id: PlayerId): string => {
  const p = view.players.find((x) => x.id === id);
  return p ? orcName(p.orc) || p.name : 'somebody';
};
export const listed = (names: string[]): string => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)!}`);

/** The top strip: which crisis, and how they've gone. */
export function Tally({ view }: { view: View }) {
  const lost = view.history.filter((h) => h.wreckers > 0).length;
  const left = view.toLose - lost;
  return (
    <div className="tally">
      <ol aria-label="How the crises have gone">
        {Array.from({ length: view.crises }, (_, i) => {
          const h = view.history[i];
          const state = h ? (h.wreckers > 0 ? 'disaster' : 'sorted') : i + 1 === view.round ? 'now' : 'to come';
          return (
            <li key={i} className={state.replace(' ', '-')}>
              <span aria-hidden="true">{h ? (h.wreckers > 0 ? '✗' : '✓') : i + 1}</span>
              <span className="sr">{`Crisis ${i + 1}: ${state}`}</span>
            </li>
          );
        })}
      </ol>
      <p>{left > 0 ? `${left} more disaster${left === 1 ? '' : 's'} and it’s over` : 'All that’s left is to catch the goose'}</p>
    </div>
  );
}

/** Covered until it's tapped, and covered again by itself: there are people sat either side of you. */
export function Secret({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setOpen(false), 15_000);
    return () => clearTimeout(t);
  }, [open]);
  return (
    <button type="button" className={`secret${open ? ' open' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? (
        <span className="inside">{children}</span>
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
        <strong className="big">You’re a goose.</strong>
        <span>
          You need {view.toLose} disasters, and nobody pointing at you when the moat comes up. Get sent. Wreck it. Look upset.
          {you.otherGeese.length > 0 && ` ${listed(you.otherGeese.map((id) => nameOf(view, id)))} is one too, and knows about you.`}
        </span>
      </>
    );
  }
  return (
    <>
      <strong className="big">You’re an orc.</strong>
      <span>Get the crises sorted and find the goose.</span>
      <span>
        <b>And quietly:</b> {you.aim}
      </span>
    </>
  );
}

/** The bar at the thumb: your own card, and the Snitch button. */
export function Bar({ view, act }: { view: View; act: Act }) {
  const card = useRef<HTMLDialogElement>(null);
  const snitch = useRef<HTMLDialogElement>(null);
  const you = view.you!;
  return (
    <>
      <nav className="party-bar">
        <button onClick={() => card.current?.showModal()}>Who am I?</button>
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
      <Sheet sheet={snitch} title="Who’s broken the law?">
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
          ? 'The announcer and the crashing come out of this phone. Put it in the middle, turned right up, or connect it to a speaker. Every orc talks out of his own phone, so get them all turned up.'
          : view.speaker === null
            ? 'They’re off. The fortress is eerily quiet.'
            : `${quiet ? 'Your phone’s keeping quiet.' : 'Your orc talks out of this phone, so turn it right up.'} The announcer and the crashing come out of ${nameOf(view, view.speaker)}’s. If you’ve got the speaker, take over.`}
      </p>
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

function SnitchForm({ view, act, done }: { view: View; act: Act; done: () => void }) {
  const [on, setOn] = useState<PlayerId | null>(null);
  const others = view.seats.filter((id) => id !== view.me);
  return (
    <>
      <div className="picks two">
        {others.map((id) => (
          <button key={id} type="button" className={on === id ? 'on' : ''} aria-pressed={on === id} onClick={() => setOn(id)}>
            {orcOf(view, id)}
            <small>{view.players.find((p) => p.id === id)?.name}</small>
          </button>
        ))}
      </div>
      <h2>Which one?</h2>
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

function Sheet({ sheet, title, children }: { sheet: React.RefObject<HTMLDialogElement | null>; title: string; children: ReactNode }) {
  const id = useId();
  return (
    <dialog
      ref={sheet}
      className="sheet"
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
          <strong>{now.on === me ? 'You’ve been snitched on' : `${orcOf(view, now.on)}’s been caught`}</strong>
          <span>{now.law}</span>
          <small>{now.by === me ? 'You did that. You grass.' : `Grassed up by ${nameOf(view, now.by)}.`}</small>
        </>
      )}
    </div>
  );
}
