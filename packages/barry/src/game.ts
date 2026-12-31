// Where's Barry? (#89, #104): lie to Susan before the beep. The whole game's one plain state and one function that moves it, like
// Moat Means Moat's.
//
// One phone rings, and it's Susan. She asks whoever's it is something daft about Barry, and he's got ten seconds to answer her
// out loud. Then everybody else says whether they'd have believed it. Three they wouldn't, and she walks in. Whoever was on
// the phone goes home with her.
import { fresh, host, random, refuse, shuffle, sit, WHERES, type PlayerId, type Sat, type Where } from '@orc/party';
import { ASKS, BOUGHT, CHEERS, DOUBTED, HANDBRAKE, ONE_MORE_YEAR, RINGS, SHOUTS, STEPS, WINCES, type BarryLine } from './words.ts';

export { host, playerByKey, Refused, type PlayerId, type Where } from '@orc/party';

/** With two, one of you lies and the other one's Susan. */
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;
/** She gives up after this many. */
export const CALLS = 8;
export const STRIKES = STEPS.length;

export const RING_MS = 9_000;
/** A couple of seconds to read it, and ten to lie. */
export const LIE_MS = 12_000;
/** He can't say he's done before he's started. */
export const LEAST_MS = 1_500;
export const VOTE_MS = 12_000;
export const VERDICT_MS = 9_000;
/** How long the end's safe from a late tap starting another one. */
export const END_MS = 3_000;
/** How often Barry joins in. */
const JOINS_IN = 0.6;

export type Phase = 'lobby' | 'ring' | 'lie' | 'vote' | 'verdict' | 'end';

export interface Player extends Sat {
  /** Lies she's believed tonight. */
  lies: number;
  /** Times he's gone home with Susan, in this pub. */
  taken: number;
}
export interface Verdict {
  bought: boolean;
  believed: PlayerId[];
  rubbish: PlayerId[];
  susan: string;
  barry: BarryLine;
}
export interface State {
  v: 2;
  code: string;
  rng: number;
  phase: Phase;
  /** Goes up whenever it moves on, so a late tap can't land on the next thing. */
  at: number;
  movedAt: number;
  deadline: number | null;
  players: Player[];
  nextId: number;
  where: Where;
  game: number;
  /** From 1. */
  call: number;
  /** Whoever's still to have a go before anybody has another. */
  queue: PlayerId[];
  caller: PlayerId | null;
  ask: string | null;
  ring: BarryLine | null;
  /** What Barry shouts in the middle of it, and how far in. */
  shout: (BarryLine & { after: number }) | null;
  votes: Record<PlayerId, boolean>;
  /** How many she hasn't believed. */
  strikes: number;
  verdict: Verdict | null;
  /** Who went home with her. Null at the end if she gave up. */
  taken: PlayerId | null;
  ready: PlayerId[];
  used: string[];
}

export type Action =
  | { t: 'join'; key: string; name: string }
  | { t: 'kick'; who: PlayerId }
  | { t: 'where'; is: Where }
  | { t: 'start' }
  | { t: 'answer'; at: number }
  /** "And that's the truth, Susan." */
  | { t: 'said'; at: number }
  | { t: 'vote'; at: number; believed: boolean }
  | { t: 'ready'; at: number };

export function newRoom(code: string, seed: number, now: number): State {
  return { v: 2, code, rng: seed | 0, phase: 'lobby', at: 0, movedAt: now, deadline: null, players: [], nextId: 1, where: 'apart', game: 0, call: 0, queue: [], caller: null, ask: null, ring: null, shout: null, votes: {}, strikes: 0, verdict: null, taken: null, ready: [], used: [] };
}

const here = (s: State) => s.players.filter((p) => !p.away);
const line = (s: State, bank: readonly BarryLine[]): BarryLine => fresh(s, bank, (x) => x.clip);

function to(s: State, phase: Phase, now: number, ms: number | null): void {
  s.phase = phase;
  s.at++;
  s.movedAt = now;
  s.deadline = ms === null ? null : now + ms;
  s.ready = [];
}

function ring(s: State, now: number): void {
  s.call++;
  s.queue = s.queue.filter((id) => here(s).some((p) => p.id === id));
  if (s.queue.length === 0) {
    s.queue = shuffle(s, here(s).map((p) => p.id));
    // Nobody gets two running.
    if (s.queue.length > 1 && s.queue[0] === s.caller) s.queue.push(s.queue.shift()!);
  }
  s.caller = s.queue.shift() ?? null;
  s.ask = fresh(s, ASKS, (x) => x);
  s.ring = line(s, RINGS);
  s.shout = random(s) < JOINS_IN ? { ...line(s, SHOUTS), after: Math.round(4_000 + random(s) * 3_000) } : null;
  s.votes = {};
  s.verdict = null;
  to(s, 'ring', now, RING_MS);
}

function judge(s: State, now: number): void {
  const said = (believed: boolean) => s.players.filter((p) => s.votes[p.id] === believed).map((p) => p.id);
  const [believed, rubbish] = [said(true), said(false)];
  // If it's a tie she's had a long day.
  const bought = rubbish.length <= believed.length;
  const caller = s.players.find((p) => p.id === s.caller);
  if (!bought) s.strikes++;
  else if (caller) caller.lies++;
  s.verdict = {
    bought,
    believed,
    rubbish,
    susan: bought ? fresh(s, BOUGHT, (x) => x) : `${fresh(s, DOUBTED, (x) => x)} ${STEPS[s.strikes - 1]!.says}`,
    barry: bought ? line(s, CHEERS) : s.strikes === STRIKES ? HANDBRAKE : line(s, WINCES),
  };
  to(s, 'verdict', now, VERDICT_MS);
}

function next(s: State, now: number): void {
  switch (s.phase) {
    case 'ring':
      return to(s, 'lie', now, LIE_MS);
    case 'lie':
      return to(s, 'vote', now, VOTE_MS);
    case 'vote':
      return judge(s, now);
    case 'verdict': {
      const caught = s.strikes >= STRIKES;
      if (!caught && s.call < CALLS && here(s).length >= MIN_PLAYERS) return ring(s, now);
      s.taken = caught ? s.caller : null;
      const p = s.players.find((x) => x.id === s.taken);
      if (p) p.taken++;
      return to(s, 'end', now, null);
    }
  }
}

function hurry(s: State, now: number): void {
  if (s.deadline === null) return;
  const others = here(s).filter((p) => p.id !== s.caller);
  if (s.phase === 'vote' && others.length > 0 && others.every((p) => s.votes[p.id] !== undefined)) s.deadline = Math.min(s.deadline, now + 400);
  if (s.phase === 'verdict' && here(s).length > 0 && here(s).every((p) => s.ready.includes(p.id))) s.deadline = Math.min(s.deadline, now + 200);
}

/** Whatever's due. It gives back the very same state if nothing is. */
export function tick(state: State, now: number): State {
  if (state.deadline === null || now < state.deadline) return state;
  const s = structuredClone(state);
  next(s, now);
  return s;
}

export function setAway(state: State, who: PlayerId, away: boolean, now: number): State {
  const s = structuredClone(state);
  const p = s.players.find((x) => x.id === who);
  if (p) p.away = away;
  if (away) hurry(s, now);
  return s;
}

export function act(state: State, who: PlayerId | null, action: Action, now: number): State {
  const s = structuredClone(state);
  if (action.t === 'join') {
    sit(s, action.key, action.name, MAX_PLAYERS, { lies: 0, taken: 0 });
    return s;
  }
  const me = s.players.find((p) => p.id === who) ?? refuse('You’re not in this one.');
  const calling = s.caller === me.id;
  switch (action.t) {
    case 'kick':
      if (host(s) !== me.id) refuse('Only the host can throw people out.');
      if (s.phase !== 'lobby' && s.phase !== 'end') refuse('Not while she’s on the phone.');
      if (action.who === me.id) refuse('You can’t throw yourself out. Barry’s tried.');
      s.players = s.players.filter((p) => p.id !== action.who);
      return s;
    case 'where':
      if (!WHERES.includes(action.is)) return state;
      s.where = action.is;
      return s;
    case 'start':
      if ((s.phase !== 'lobby' && s.phase !== 'end') || (s.phase === 'end' && now < s.movedAt + END_MS)) return state;
      if (s.phase === 'lobby' && host(s) !== me.id) refuse('The host starts it.');
      if (here(s).length < MIN_PLAYERS) refuse('You need a mate. Somebody’s got to not believe you.');
      s.game++;
      s.call = 0;
      s.strikes = 0;
      s.taken = null;
      s.queue = [];
      for (const p of s.players) p.lies = 0;
      ring(s, now);
      return s;
    case 'answer':
      if (s.phase !== 'ring' || action.at !== s.at || !calling) return state;
      next(s, now);
      return s;
    case 'said':
      if (s.phase !== 'lie' || action.at !== s.at || !calling || now < s.movedAt + LEAST_MS) return state;
      next(s, now);
      return s;
    case 'vote':
      if (s.phase !== 'vote' || action.at !== s.at || calling || typeof action.believed !== 'boolean') return state;
      s.votes[me.id] = action.believed;
      hurry(s, now);
      return s;
    case 'ready':
      if (s.phase !== 'verdict' || action.at !== s.at || s.ready.includes(me.id)) return state;
      s.ready.push(me.id);
      hurry(s, now);
      return s;
    default:
      return state;
  }
}

export interface View extends Pick<State, 'code' | 'phase' | 'at' | 'movedAt' | 'deadline' | 'where' | 'game' | 'call' | 'caller' | 'ring' | 'strikes' | 'verdict' | 'taken' | 'ready'> {
  me: PlayerId;
  host: PlayerId | null;
  players: Omit<Player, 'key'>[];
  calls: number;
  /** Null until he's picked up. */
  ask: string | null;
  shout: State['shout'];
  /** Your own vote. */
  vote: boolean | null;
  voted: PlayerId[];
  /** What Barry says at the end. */
  last: BarryLine | null;
}

export function view(s: State, me: PlayerId): View {
  const { code, phase, at, movedAt, deadline, where, game, call, caller, ring, strikes, verdict, taken, ready } = s;
  return {
    code, phase, at, movedAt, deadline, where, game, call, caller, ring, strikes, verdict, taken, ready,
    me,
    host: host(s),
    players: s.players.map(({ key: _, ...p }) => p),
    calls: CALLS,
    ask: phase === 'ring' || phase === 'lobby' ? null : s.ask,
    shout: phase === 'lie' ? s.shout : null,
    vote: s.votes[me] ?? null,
    voted: Object.keys(s.votes),
    last: phase === 'end' && taken === null ? ONE_MORE_YEAR : null,
  };
}
