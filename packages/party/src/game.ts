// Moat Means Moat (#83, #104): don't be the odd one out. The whole game's one plain state and one function that moves it. The
// room's Durable Object owns it, and each phone's only ever sent its own `view`.
//
// There's a crisis and two terrible plans, and everybody secretly taps one. Most of you win a turnip. Whoever's left goes in
// the moat. You can say what you like about which one you're tapping, and once everybody's in there are five seconds to change
// your mind. If it's a tie, you all go in.
import { CRISES, type Crisis } from './crises.ts';
import { fresh, host, refuse, sit, WHERES, type PlayerId, type Sat, type Where } from './table.ts';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 8;
/** Crises in a game. */
export const ROUNDS = 6;
/** Long enough to read it out, have a row and tap one. */
export const CRISIS_MS = 35_000;
/** Everybody's in. Last chance to stitch somebody up. */
export const SWAP_MS = 5_000;
export const MOAT_MS = 14_000;
/** How long the paper's safe from a late tap starting another one. */
export const END_MS = 3_000;

export type Phase = 'lobby' | 'crisis' | 'moat' | 'end';

export interface Player extends Sat {
  turnips: number;
  /** Times in the moat. */
  dips: number;
  /** Games he's won in this room. */
  wins: number;
}
export interface Result {
  /** What they went for. Null if it was a tie, or nobody touched anything. */
  plan: 0 | 1 | null;
  dry: PlayerId[];
  wet: PlayerId[];
  /** The wet ones who never tapped one. */
  asleep: PlayerId[];
}
export interface State {
  v: 2;
  code: string;
  rng: number;
  phase: Phase;
  /** Goes up whenever it moves on, so a late tap can't land on the next thing. */
  at: number;
  /** When it last moved on, in ms. */
  movedAt: number;
  deadline: number | null;
  players: Player[];
  nextId: number;
  where: Where;
  game: number;
  /** From 1. */
  round: number;
  /** Everybody in this one. Somebody who's only just turned up is in the next. */
  seats: PlayerId[];
  crisis: string | null;
  picks: Record<PlayerId, 0 | 1>;
  /** Everybody's picked, so it's the last few seconds. */
  swapping: boolean;
  result: Result | null;
  ready: PlayerId[];
  used: string[];
}

export type Action =
  | { t: 'join'; key: string; name: string }
  | { t: 'kick'; who: PlayerId }
  | { t: 'where'; is: Where }
  | { t: 'start' }
  | { t: 'pick'; at: number; plan: 0 | 1 }
  | { t: 'ready'; at: number };

export function newRoom(code: string, seed: number, now: number): State {
  return { v: 2, code, rng: seed | 0, phase: 'lobby', at: 0, movedAt: now, deadline: null, players: [], nextId: 1, where: 'apart', game: 0, round: 0, seats: [], crisis: null, picks: {}, swapping: false, result: null, ready: [], used: [] };
}

function to(s: State, phase: Phase, now: number, ms: number | null): void {
  s.phase = phase;
  s.at++;
  s.movedAt = now;
  s.deadline = ms === null ? null : now + ms;
  s.ready = [];
}

function crisis(s: State, now: number): void {
  s.round++;
  s.seats = s.players.filter((p) => !p.away).map((p) => p.id);
  s.crisis = fresh(s, CRISES, (c) => c.id).id;
  s.picks = {};
  s.swapping = false;
  s.result = null;
  to(s, 'crisis', now, CRISIS_MS);
}

function moat(s: State, now: number): void {
  const on = (plan: 0 | 1) => s.seats.filter((id) => s.picks[id] === plan);
  const [a, b] = [on(0), on(1)];
  const asleep = s.seats.filter((id) => s.picks[id] === undefined);
  const plan = a.length === b.length ? null : a.length > b.length ? 0 : 1;
  const dry = plan === null ? [] : plan === 0 ? a : b;
  const wet = s.seats.filter((id) => !dry.includes(id));
  s.result = { plan, dry, wet, asleep };
  for (const p of s.players) {
    if (dry.includes(p.id)) p.turnips++;
    if (wet.includes(p.id)) p.dips++;
  }
  to(s, 'moat', now, MOAT_MS);
}

function next(s: State, now: number): void {
  if (s.phase === 'crisis') return moat(s, now);
  if (s.phase !== 'moat') return;
  // They've all gone home, so there's nobody to throw in.
  if (s.round < ROUNDS && s.players.some((p) => !p.away)) return crisis(s, now);
  for (const p of champions(s)) p.wins++;
  to(s, 'end', now, null);
}

/** Whoever's got the most turnips. It can be a few of them, and it's nobody if there aren't any. */
export function champions<P extends { turnips: number }>(s: { players: P[] }): P[] {
  const most = Math.max(0, ...s.players.map((p) => p.turnips));
  return most === 0 ? [] : s.players.filter((p) => p.turnips === most);
}

/** Everybody who's here has done it, so there's no sense waiting. */
function hurry(s: State, now: number): void {
  if (s.deadline === null) return;
  const here = s.players.filter((p) => !p.away && s.seats.includes(p.id));
  if (here.length === 0) return;
  if (s.phase === 'crisis' && !s.swapping && here.every((p) => s.picks[p.id] !== undefined)) {
    s.swapping = true;
    s.deadline = Math.min(s.deadline, now + SWAP_MS);
  }
  if (s.phase === 'moat' && here.every((p) => s.ready.includes(p.id))) s.deadline = Math.min(s.deadline, now + 200);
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
    sit(s, action.key, action.name, MAX_PLAYERS, { turnips: 0, dips: 0, wins: 0 });
    return s;
  }
  const me = s.players.find((p) => p.id === who) ?? refuse('You’re not in this one.');
  switch (action.t) {
    case 'kick':
      if (host(s) !== me.id) refuse('Only the host can throw people out.');
      if (s.phase !== 'lobby' && s.phase !== 'end') refuse('Not in the middle of a crisis.');
      if (action.who === me.id) refuse('You can’t throw yourself out. That’s what the moat’s for.');
      s.players = s.players.filter((p) => p.id !== action.who);
      return s;
    case 'where':
      if (!WHERES.includes(action.is)) return state;
      s.where = action.is;
      return s;
    case 'start':
      if (s.phase === 'crisis' || s.phase === 'moat' || (s.phase === 'end' && now < s.movedAt + END_MS)) return state;
      if (s.phase === 'lobby' && host(s) !== me.id) refuse('The host starts it.');
      if (s.players.filter((p) => !p.away).length < MIN_PLAYERS) refuse('You need three. With two of you there’s no odd one.');
      s.game++;
      s.round = 0;
      for (const p of s.players) [p.turnips, p.dips] = [0, 0];
      crisis(s, now);
      return s;
    case 'pick':
      if (s.phase !== 'crisis' || action.at !== s.at || !s.seats.includes(me.id) || (action.plan !== 0 && action.plan !== 1)) return state;
      s.picks[me.id] = action.plan;
      hurry(s, now);
      return s;
    case 'ready':
      if (s.phase !== 'moat' || action.at !== s.at || s.ready.includes(me.id)) return state;
      s.ready.push(me.id);
      hurry(s, now);
      return s;
    default:
      return state;
  }
}

export interface View {
  code: string;
  phase: Phase;
  at: number;
  movedAt: number;
  deadline: number | null;
  me: PlayerId;
  host: PlayerId | null;
  players: Omit<Player, 'key'>[];
  where: Where;
  game: number;
  round: number;
  rounds: number;
  seats: PlayerId[];
  crisis: Crisis | null;
  /** Your own. Nobody else's gets sent, only that he's done it. */
  picked: 0 | 1 | null;
  done: PlayerId[];
  swapping: boolean;
  result: Result | null;
  ready: PlayerId[];
  champions: PlayerId[];
}

export function view(s: State, me: PlayerId): View {
  return {
    code: s.code,
    phase: s.phase,
    at: s.at,
    movedAt: s.movedAt,
    deadline: s.deadline,
    me,
    host: host(s),
    players: s.players.map(({ key: _, ...p }) => p),
    where: s.where,
    game: s.game,
    round: s.round,
    rounds: ROUNDS,
    seats: s.seats,
    crisis: CRISES.find((c) => c.id === s.crisis) ?? null,
    picked: s.picks[me] ?? null,
    done: s.seats.filter((id) => s.picks[id] !== undefined),
    swapping: s.swapping,
    result: s.result,
    ready: s.ready,
    champions: s.phase === 'end' ? champions(s).map((p) => p.id) : [],
  };
}
