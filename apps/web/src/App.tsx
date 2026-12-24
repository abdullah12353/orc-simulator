import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Captains } from './Captains.tsx';
import { loadKrugIntroduction, useFirstOpen } from './first-open-data.ts';
import { GutterNotice } from './GutterNotice.tsx';
import { Hall } from './Hall.tsx';
import { Herald } from './Herald.tsx';
import { IntroductionCard } from './IntroductionCard.tsx';
import type { IntroductionCardData } from './introduction-data.ts';
import { useLive, useWorldOpen } from './live.ts';
import { LiveStage } from './LiveStage.tsx';
import { Meddle } from './Meddle.tsx';
import { Stable } from './Stable.tsx';
import { auth, currentSession, db } from './db.ts';
import { clearPendingInvite, pendingInvite } from './invite-link.ts';
import { FrontPage } from './FrontPage.tsx';
import { InvitePanel, JoinWorld } from './Invites.tsx';
import { storyLink, withoutStoryLink } from './push-link.ts';
import { InstallPrompt, PushOptIn } from './PushOptIn.tsx';
import { StoryView } from './StoryView.tsx';
import { worldJob } from './worker.ts';

// The Paper (#82): magic-link sign-in (Neon Auth, #69), founding a world, and an open world's five sections
// (News, Letters, Stable, Orcs, Shame), with the bare list of its Fact lines, newest first, one tap from News. Opening a world connects its live socket first and waits for `ready`
// (#53); live nudges (#31, #68) refetch the lines and play new Clashes and notable events on the live stage.

type Session = NonNullable<Awaited<ReturnType<typeof currentSession>>>;

export function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [invite, setInvite] = useState<string | null>(pendingInvite);
  const [joined, setJoined] = useState<string | undefined>(undefined);

  useEffect(() => {
    // Back from a magic link, the URL carries a session verifier that this first read exchanges.
    void currentSession().then(setSession);
  }, []);

  if (session === undefined) return <main className="page">…</main>;
  if (!session) return <SignIn invite={invite} />;
  if (invite) {
    return (
      <JoinWorld
        token={invite}
        onDone={(worldId) => {
          clearPendingInvite();
          setInvite(null);
          setJoined(worldId ?? undefined);
        }}
      />
    );
  }
  return <Worlds key={joined} initial={joined} onSignedOut={() => setSession(null)} />;
}

function SignIn({ invite }: { invite: string | null }) {
  const [email, setEmail] = useState('');
  // A magic link that failed (expired, or used already) comes back with `?error=`.
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | { error: string }>(() =>
    new URLSearchParams(window.location.search).has('error') ? { error: 'That magic link has expired or was used already. Send yourself a new one.' } : 'idle',
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    setState('sending');
    // Back to the invite after sign-in. The invite is remembered (localStorage) too, so landing anywhere
    // else on this site still opens the accept screen.
    const back = invite ? `${window.location.origin}/join/${invite}` : `${window.location.origin}/`;
    const { error } = await auth.signIn.magicLink({ email, callbackURL: back, newUserCallbackURL: back, errorCallbackURL: `${window.location.origin}/` });
    setState(error ? { error: error.message ?? 'The magic link did not send. Try again.' } : 'sent');
  }

  return (
    <FrontPage>
      {invite && state !== 'sent' && <p>You've been invited to a fortress. Sign in with your email to join.</p>}
      {state === 'sent' ? (
        <p role="status">Check your email for the magic link.</p>
      ) : (
        <form onSubmit={submit}>
          <label>
            Email
            <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <button className="main" disabled={state === 'sending'}>
            Send me a magic link
          </button>
          {typeof state === 'object' && <p className="error">{state.error}</p>}
        </form>
      )}
    </FrontPage>
  );
}

interface WorldRow {
  id: string;
  name: string;
}

// A tapped push opens `/?world=<id>&story=<no>` (#42): that world, on that story.
const pushLink = typeof location === 'undefined' ? null : storyLink(location.search);

function Worlds({ initial, onSignedOut }: { initial?: string; onSignedOut: () => void }) {
  const [worlds, setWorlds] = useState<WorldRow[] | null>(null);
  const [selected, setSelected] = useState<string | null>(initial ?? pushLink?.worldId ?? null);

  async function load() {
    const { data } = await db.from('worlds').select('id, name').order('created_at');
    setWorlds(data ?? []);
    // A world we can't see (a stale push link, say) falls back to the first one.
    if (data && data.length > 0) setSelected((s) => (s && data.some((w) => w.id === s) ? s : data[0]!.id));
  }
  useEffect(() => {
    void load();
  }, []);

  if (worlds === null) return <main className="page">…</main>;
  const signOut = (
    <footer className="colophon">
      <span>ORC NONSENSE</span>
      <button className="link" onClick={() => void auth.signOut().then(onSignedOut)}>
        Sign out
      </button>
    </footer>
  );
  if (!selected) {
    return (
      <FrontPage>
        <CreateWorld onCreated={(id) => void load().then(() => setSelected(id))} />
        <InstallPrompt />
        {signOut}
      </FrontPage>
    );
  }
  const title =
    worlds.length > 1 ? (
      <select aria-label="Your fortresses" value={selected} onChange={(e) => setSelected(e.target.value)}>
        {worlds.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
          </option>
        ))}
      </select>
    ) : (
      <h1>{worlds[0]?.name}</h1>
    );
  return (
    <main className="page">
      {/* Keyed by world: nothing of one world's state (first open, Herald, Hall picks) leaks into the next. */}
      <OpenWorld key={selected} worldId={selected} title={title} />
      {signOut}
    </main>
  );
}

/** A world's screens, once its live socket says `ready` (or after 4 s, marked possibly stale: #53). */
function OpenWorld({ worldId, title }: { worldId: string; title: ReactNode }) {
  const { view, gutterClosed } = useWorldOpen(worldId);
  return (
    <>
      <header className="top">
        {title}
        {view !== 'waiting' && <InvitePanel worldId={worldId} />}
      </header>
      <GutterNotice closed={gutterClosed} />
      {view === 'waiting' ? (
        <p className="quiet">Reaching the fortress…</p>
      ) : (
        <>
          {/* Under a closed gutter the banner already says nothing moves. */}
          {view === 'stale' && !gutterClosed && (
            <p className="notice faint" role="status">
              This may be out of date. <span className="quiet">The fortress isn't answering yet; still trying.</span>
            </p>
          )}
          <WorldTabs worldId={worldId} />
        </>
      )}
    </>
  );
}

type Tab = 'herald' | 'meddle' | 'stable' | 'captains' | 'hall' | 'facts';

/** The paper's five sections. "Everything, as it happened" (`facts`) is reached from News. */
const SECTIONS: { tab: Tab; label: string }[] = [
  { tab: 'herald', label: 'News' },
  { tab: 'meddle', label: 'Letters' },
  { tab: 'stable', label: 'Stable' },
  { tab: 'captains', label: 'Orcs' },
  { tab: 'hall', label: 'Shame' },
];

function WorldTabs({ worldId }: { worldId: string }) {
  const [tab, showTab] = useState<Tab>('herald');
  // A section opens at its top, wherever the last one was scrolled to.
  const setTab = (next: Tab) => {
    showTab(next);
    window.scrollTo(0, 0);
  };
  const [story, setStory] = useState<number | null>(pushLink?.worldId === worldId ? pushLink.storyNo : null);
  // First open (#43, D58): Krúg's Introduction, then the edition, then the guided first Rumour. Never again,
  // but a first open cut short (the app closed) resumes where it stopped.
  const { step, finish } = useFirstOpen(worldId);
  if (step === undefined) return <p className="quiet">…</p>;
  if (step === 'introduction') return <FirstIntroduction worldId={worldId} onDone={() => finish('introduction')} />;
  return (
    <>
      {(step === 'edition' || (step === 'rumour' && tab !== 'meddle')) && (
        <p className="notice first-open">
          {step === 'edition' ? "That's the news. Now make some." : 'Your first Rumour is waiting.'}
          <button
            className="main"
            onClick={() => {
              if (step === 'edition') finish('edition');
              setTab('meddle');
            }}
          >
            Plant your first Rumour
          </button>
        </p>
      )}
      <LiveStage key={worldId} worldId={worldId} />
      {story !== null && (
        <StoryView
          worldId={worldId}
          storyNo={story}
          onClose={() => {
            setStory(null);
            history.replaceState(null, '', withoutStoryLink(location.pathname + location.search));
          }}
        />
      )}
      <nav className="sections" aria-label="Sections">
        {SECTIONS.map((s) => {
          const on = tab === s.tab || (s.tab === 'herald' && tab === 'facts');
          return (
            <button key={s.tab} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined} onClick={() => setTab(s.tab)}>
              {s.label}
            </button>
          );
        })}
      </nav>
      {tab === 'herald' && story === null && (
        <>
          <Herald worldId={worldId} />
          <button className="link" onClick={() => setTab('facts')}>
            Everything, as it happened
          </button>
          <InstallPrompt />
        </>
      )}
      {tab === 'meddle' && (
        <Meddle worldId={worldId} guided={step === 'rumour'} onSent={() => finish('rumour')} onSkipGuide={() => finish('rumour')} />
      )}
      {tab === 'stable' && (
        <>
          <Stable worldId={worldId} />
          <PushOptIn worldId={worldId} />
        </>
      )}
      {tab === 'captains' && <Captains worldId={worldId} />}
      {tab === 'hall' && <Hall worldId={worldId} />}
      {tab === 'facts' && <FactLines worldId={worldId} />}
    </>
  );
}

/** Krúg's Introduction, played before anything else on a Player's first open. */
function FirstIntroduction({ worldId, onDone }: { worldId: string; onDone: () => void }) {
  const [data, setData] = useState<IntroductionCardData | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    void loadKrugIntroduction(worldId).then((d) => !cancelled && setData(d));
    return () => {
      cancelled = true;
    };
  }, [worldId]);
  useEffect(() => {
    if (data === null) onDone(); // no Krúg to introduce: straight on to the edition
  }, [data]);
  if (!data) return <p className="quiet">…</p>;
  return <IntroductionCard data={data} onDone={onDone} />;
}

function CreateWorld({ onCreated }: { onCreated: (worldId: string) => void }) {
  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { data, error } = await worldJob<{ worldId: string }>('/worlds', { name, displayName }, 'Could not create the world.');
    setBusy(false);
    if (error !== undefined) return setError(error);
    onCreated(data.worldId);
  }

  return (
    <form onSubmit={submit}>
      <h2>Found a fortress</h2>
      <label>
        World name
        <input required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        Your name in the Herald
        <input required maxLength={40} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
      </label>
      <button className="main" disabled={busy}>
        Create world
      </button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}

interface FactRow {
  no: number;
  at: string;
  line: string;
}

function FactLines({ worldId }: { worldId: string }) {
  const [facts, setFacts] = useState<FactRow[]>([]);
  const [version, setVersion] = useState(0);
  // Every live nudge (a productive tick, or the channel reconnecting) refetches.
  useLive(worldId, () => setVersion((v) => v + 1));

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const { data } = await db
        .from('facts')
        .select('no, at, line')
        .eq('world_id', worldId)
        .neq('line', '')
        .order('at', { ascending: false })
        .order('no', { ascending: false })
        .limit(200);
      if (!cancelled && data) setFacts(data);
    })();
    return () => {
      cancelled = true;
    };
  }, [worldId, version]);

  return (
    <section>
      <header className="sect">
        <h2>Everything, as it happened</h2>
      </header>
      {facts.length === 0 && <p className="quiet">Nothing has happened yet. Give it a few ticks.</p>}
      <ol className="facts">
        {facts.map((f) => (
          <li key={f.no}>
            <time dateTime={f.at}>{new Date(f.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</time>
            <span>{f.line}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
