import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { PlayerId, Where } from '@orc/party';
import { Dock, Mug, QrCode, useMood } from './pieces.tsx';
import { mixWithCalls, playClip } from './sound.ts';
import './table.css';

// What Moat Means Moat and Where's Barry? both need round the edges of the game (#104): getting everybody in, whose phone does
// the voices, and a clock.

export interface AnyView {
  code: string;
  me: PlayerId;
  host: PlayerId | null;
  where: Where;
  at: number;
  movedAt: number;
  deadline: number | null;
  players: readonly { id: PlayerId; name: string; away: boolean; orc: string }[];
}
export const nameOf = (view: AnyView, id: PlayerId | null | undefined): string => view.players.find((p) => p.id === id)?.name ?? 'somebody';
export const times = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
export const orcOf = (view: AnyView, id: PlayerId | null | undefined): string => view.players.find((p) => p.id === id)?.orc ?? '';
/** Whether this phone does the voices. In the same room it's only the host's. */
export const isAloud = (view: AnyView): boolean => view.where !== 'here' || view.host === view.me;

/** How many of these times have gone by on this phone. It only ever goes up: the room's clock is only nearly right. */
export function usePassed(times: readonly number[]): number {
  const count = () => times.filter((t) => Date.now() >= t).length;
  const [passed, setPassed] = useState(count);
  const key = times.join();
  useEffect(() => {
    const look = () => setPassed((n) => Math.max(n, count()));
    look();
    const timers = times.filter((t) => t > Date.now()).map((t) => setTimeout(look, t - Date.now() + 5));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return passed;
}

/** Clips, and how long after `from` they go. One that should've gone a while ago doesn't, for a phone that's only just come back. */
export function useClips(from: number, clips: readonly { clip: string; after: number; loud?: number; or?: string }[]): void {
  useEffect(() => {
    const timers = clips
      .filter((c) => from + c.after > Date.now() - 1_200)
      .map((c) => setTimeout(() => void playClip(c.clip, { loud: c.loud ?? 1, ...(c.or ? { or: c.or } : {}) }), Math.max(0, from + c.after - Date.now())));
    return () => timers.forEach(clearTimeout);
    // They're for when the screen turns up, and it's a new screen every time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** How long there is left. It burns down, and it beeps for the last few seconds if somebody's got to hurry up. */
export function Clock({ view, skew, beeps = false }: { view: AnyView; skew: number; beeps?: boolean }) {
  const { deadline, movedAt } = view;
  const left = () => (deadline === null ? 0 : Math.max(0, deadline + skew - Date.now()));
  const [ms, setMs] = useState(left);
  useEffect(() => {
    setMs(left());
    const t = setInterval(() => setMs(left()), 100);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadline]);
  const s = Math.ceil(ms / 1000);
  const was = useRef(s);
  useEffect(() => {
    if (beeps && s !== was.current && s > 0 && s <= 5) void playClip('../barry/pip', { loud: 0.7 });
    was.current = s;
  }, [s, beeps]);
  if (deadline === null) return null;
  return (
    <div className={`clock${s <= 5 ? ' last' : ''}`} role="timer" aria-label={`${s} seconds`}>
      <i style={{ '--left': Math.min(1, ms / Math.max(1, deadline - movedAt)) } as CSSProperties} />
      <b aria-hidden="true">{s}</b>
    </div>
  );
}

const WHERE: readonly { is: Where; title: string; under: string }[] = [
  { is: 'here', title: 'Same room', under: 'One phone does all the voices, so turn that one up.' },
  { is: 'call', title: 'On a call', under: 'Every phone does the voices. Earphones in, or he’ll get them twice.' },
  { is: 'apart', title: 'Miles apart', under: 'Every phone does the voices, so turn it up.' },
];

/** Who's in, how to get in, and one line on what they're in for. */
export function Lobby({
  view,
  act,
  path,
  title,
  invite,
  how,
  least,
  most,
  apart,
  children,
}: {
  view: AnyView;
  act: (action: { t: 'start' } | { t: 'kick'; who: PlayerId } | { t: 'where'; is: Where }) => void;
  path: string;
  title: ReactNode;
  invite: { title: string; text: string };
  how: ReactNode;
  least: number;
  most: number;
  /** What to say if they're miles apart, when that isn't as simple as turning it up. */
  apart?: string;
  children?: ReactNode;
}) {
  useMood('paper');
  useEffect(() => mixWithCalls(view.where === 'call'), [view.where]);
  const link = `${location.origin}/${path}/${view.code}`;
  const [copied, setCopied] = useState(false);
  const [out, setOut] = useState<PlayerId | null>(null);
  const mine = view.host === view.me;
  const short = least - view.players.filter((p) => !p.away).length;
  const share = async () => {
    try {
      if ('share' in navigator) return await navigator.share({ ...invite, url: link });
      await (navigator as Navigator).clipboard.writeText(link);
      setCopied(true);
    } catch {
      // he changed his mind
    }
  };
  return (
    <>
      {title}
      <section className="join-at" aria-label="How to get in">
        <QrCode text={link} />
        <div>
          <p>Get them to point a camera at it, or type</p>
          <strong className="code">{view.code}</strong>
          <button onClick={() => void share()}>{copied ? 'Copied' : 'Send the link'}</button>
        </div>
      </section>
      {how}
      <ul className="lads" aria-label={`${view.players.length} of ${most} in`}>
        {view.players.map((p) => (
          <li key={p.id}>
            <Mug view={view} id={p.id} />
            {mine && p.id !== view.me && (
              <button className={`out${out === p.id ? ' sure' : ''}`} aria-label={`Throw ${p.name} out`} onClick={() => (out === p.id ? act({ t: 'kick', who: p.id }) : setOut(p.id))}>
                {out === p.id ? 'Out' : '×'}
              </button>
            )}
          </li>
        ))}
      </ul>
      {children}
      <fieldset className="where-are-you">
        <legend>Where is everybody?</legend>
        {WHERE.map((x) => (
          <label key={x.is} className={view.where === x.is ? 'on' : ''}>
            <input type="radio" name="where" checked={view.where === x.is} onChange={() => act({ t: 'where', is: x.is })} />
            {x.title}
          </label>
        ))}
        <p>{(view.where === 'apart' && apart) || WHERE.find((x) => x.is === view.where)!.under}</p>
      </fieldset>
      {mine ? (
        <Dock>
          <button className="main" disabled={short > 0} onClick={() => act({ t: 'start' })}>
            {short > 0 ? `You need ${short === 1 ? 'one' : 'two'} more` : view.players.length === 2 ? 'Start, both of you' : `Start, all ${view.players.length} of you`}
          </button>
        </Dock>
      ) : (
        <p className="quiet">{nameOf(view, view.host)} starts it.</p>
      )}
    </>
  );
}

/** Everybody taps it and it moves on. If they don't, it moves on anyway. */
export function Next({ view, act, ready, children }: { view: AnyView; act: (action: { t: 'ready'; at: number }) => void; ready: readonly PlayerId[]; children: string }) {
  const said = ready.includes(view.me);
  const slow = view.players.filter((p) => !p.away && !ready.includes(p.id));
  return (
    <Dock>
      <button className="main" disabled={said} onClick={() => act({ t: 'ready', at: view.at })}>
        {said ? (slow.length === 1 ? `Waiting for ${slow[0]!.name}` : `Waiting for ${slow.length} of them`) : children}
      </button>
    </Dock>
  );
}

/** Another go. Not straight away, or a late tap on whatever was there before would start one. */
export function Again({ view, skew, after, act }: { view: AnyView; skew: number; after: number; act: (action: { t: 'start' }) => void }) {
  const open = usePassed([view.movedAt + skew + after + 150]) > 0;
  return (
    <Dock>
      <button className="main" disabled={!open} onClick={() => act({ t: 'start' })}>
        Same again
      </button>
    </Dock>
  );
}
