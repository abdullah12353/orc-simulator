// A Pint Too Farage: a night in the Leavers Arms for two or three, in six short rounds. The room's one plain state and one
// function that moves it, the same way as the other party games. Whoever wins a round gets pints on the tab, the last
// round's worth double, and then Barry hands out honours that nobody can appeal. There's always another night.
import { banks, cleanName } from '@orc/party';
import * as harbour from './harbour.ts';
import { print, type Paper } from './herald.ts';
import * as hide from './hide.ts';
import * as milk from './milk.ts';
import { dice, type Dice, type Mini, type MiniId, type Note, type PlayerId } from './mini.ts';
import { plan, type Happening } from './nonsense.ts';
import * as order from './order.ts';
import * as pour from './pour.ts';
import * as roll from './roll.ts';
import * as spin from './spin.ts';
import { BEFORE, DREADFUL, DREW, GAMES, HONOURS, times, WON, type Said } from './words.ts';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 3;
/** How many rounds there are in a night. There are seven games, so there's always one you've not had. */
export const ROUNDS = 6;

const MINIS: Record<MiniId, { mini: Mini<never, unknown>; twists: readonly string[] }> = {
  milk: { mini: milk.mini as Mini<never, unknown>, twists: milk.TWISTS },
  pour: { mini: pour.mini as Mini<never, unknown>, twists: pour.TWISTS },
  spin: { mini: spin.mini as Mini<never, unknown>, twists: spin.TWISTS },
  harbour: { mini: harbour.mini as Mini<never, unknown>, twists: harbour.TWISTS },
  hide: { mini: hide.mini as Mini<never, unknown>, twists: hide.TWISTS },
  roll: { mini: roll.mini as Mini<never, unknown>, twists: roll.TWISTS },
  order: { mini: order.mini as Mini<never, unknown>, twists: order.TWISTS },
};
export const MINI_IDS = Object.keys(MINIS) as MiniId[];

/** What each one's own view is, by which game it is. */
export interface MiniViews {
  milk: milk.View;
  pour: pour.View;
  spin: spin.View;
  harbour: harbour.View;
  hide: hide.View;
  roll: roll.View;
  order: order.View;
}

export type Phase =
  | 'lobby'
  /** What it is and how it goes, until everybody's ready. */
  | 'intro'
  | 'play'
  | 'result'
  | 'honours'
  | 'paper';

const INTRO_MS = 25_000;
/** Three, two, one. */
export const COUNT_MS = 3_200;
const RESULT_MS = 11_000;
const HONOURS_MS = 13_000;
/** Everybody's tapped, and the last one's still got his thumb down. */
const BREATH_MS = 300;

export interface Player {
  id: PlayerId;
  /** The phone's secret, so it can come back. Never in a view. */
  key: string;
  name: string;
  away: boolean;
  orc: string;
  pints: number;
  turnips: number;
  nights: number;
}

interface Round {
  mini: MiniId;
  twist: string | null;
  seats: PlayerId[];
  said: Said;
  /** Null until it's on. */
  state: unknown;
  startsAt: number;
  happenings: Happening[];
}
export interface Result {
  mini: MiniId;
  /** Best first. */
  table: { who: PlayerId; score: number; pints: number }[];
  winner: PlayerId | null;
  double: boolean;
  said: Said;
}
export interface Honour {
  title: string;
  why: string;
  who: PlayerId;
}

export interface State {
  v: 1;
  code: string;
  rng: number;
  phase: Phase;
  /** Goes up whenever it moves on, so a late tap can't land on the next thing. */
  at: number;
  players: Player[];
  nextId: number;
  night: number;
  /** From 0. */
  no: number;
  running: MiniId[];
  round: Round | null;
  ready: PlayerId[];
  deadline: number | null;
  results: Result[];
  notes: (Note & { mini: MiniId | null })[];
  happened: string[];
  honours: Honour[];
  paper: Paper | null;
  /** What this room's had already, so the next night's different. */
  had: string[];
  /** Everybody's in the same room, so only one phone does the voices. */
  together: boolean;
}

export type Action =
  | { t: 'join'; key: string; name: string }
  | { t: 'kick'; who: PlayerId }
  | { t: 'together'; on: boolean }
  | { t: 'start' }
  /** He's read it, or he's seen enough. */
  | { t: 'ready'; at: number }
  /** Something in the round that's on. Which round it's for goes with it. */
  | { t: 'mini'; at: number; do: { t: string } & Record<string, unknown> }
  /** Something about whatever's happening: he got the goose, or he moved. */
  | { t: 'happening'; at: number; id: number; what: 'won' | 'caught' };

export class Refused extends Error {}
function refuse(line: string): never {
  throw new Refused(line);
}

export const playerByKey = (s: State, key: string): Player | undefined => s.players.find((p) => p.key === key);
/** The first one whose phone's on. */
export const host = (s: State): PlayerId | null => (s.players.find((p) => !p.away) ?? s.players[0])?.id ?? null;

export function newRoom(code: string, seed: number): State {
  return { v: 1, code, rng: seed | 0, phase: 'lobby', at: 0, players: [], nextId: 1, night: 0, no: 0, running: [], round: null, ready: [], deadline: null, results: [], notes: [], happened: [], honours: [], paper: null, had: [], together: true };
}

/** Whether the phone's there. Nobody waits for one that isn't. */
export function setAway(state: State, who: PlayerId, away: boolean, now: number): State {
  const s = structuredClone(state);
  const p = s.players.find((x) => x.id === who);
  if (p) p.away = away;
  if (away) hurry(s, now);
  // Everybody'd gone, so it stopped where it was.
  else if (s.deadline === null && (s.phase === 'intro' || s.phase === 'result' || s.phase === 'honours')) s.deadline = now + INTRO_MS;
  return s;
}

// ---- getting on with it

/** Whoever's here has all tapped, so why wait. */
function hurry(s: State, now: number): void {
  if ((s.phase !== 'intro' && s.phase !== 'result' && s.phase !== 'honours') || s.deadline === null) return;
  const here = seated(s).filter((p) => !p.away);
  if (here.length > 0 && here.every((p) => s.ready.includes(p.id))) s.deadline = Math.min(s.deadline, now + BREATH_MS);
}
/** Everybody who's in this round. Somebody who's only just turned up is in the next one. */
const seated = (s: State): Player[] => s.players.filter((p) => s.round?.seats.includes(p.id));

function to(s: State, phase: Phase, deadline: number | null): void {
  s.phase = phase;
  s.at++;
  s.ready = [];
  s.deadline = deadline;
}

function begin(s: State, now: number, d: Dice): void {
  const here = s.players.filter((p) => !p.away);
  if (here.length < MIN_PLAYERS) refuse('You need a mate. Two of you, at least.');
  s.night++;
  s.no = 0;
  s.results = [];
  s.notes = [];
  s.happened = [];
  s.honours = [];
  s.paper = null;
  for (const p of s.players) [p.pints, p.turnips] = [0, 0];
  // Whatever was left out last night's in, and it never opens with the same one twice.
  const left = MINI_IDS.filter((id) => s.running.length > 0 && !s.running.includes(id));
  const opened = s.running[0];
  const rest = d.shuffle(MINI_IDS.filter((id) => !left.includes(id))).slice(0, ROUNDS - left.length);
  let running = d.shuffle([...left, ...rest]);
  // Nobody wants to start with the one that needs reading.
  while (running[0] === opened || running[0] === 'spin' || running[0] === 'hide') running = d.shuffle(running);
  s.running = running;
  // It remembers a couple of nights, and then it forgets, like Barry.
  s.had = s.had.slice(-70);
  introduce(s, now, d);
}

function introduce(s: State, now: number, d: Dice): void {
  const mini = s.running[s.no]!;
  const twists = MINIS[mini].twists;
  const said = BEFORE[mini].filter((x) => !s.had.includes(x.line));
  const line = d.pick(said.length > 0 ? said : BEFORE[mini]);
  s.had.push(line.line);
  const here = s.players.filter((p) => !p.away);
  s.round = {
    mini,
    // The first time round, everybody gets it straight.
    twist: s.no > 0 && d.chance(s.night > 1 ? 0.6 : 0.4) ? d.pick(twists) : null,
    seats: (here.length >= MIN_PLAYERS ? here : s.players).map((p) => p.id),
    said: line,
    state: null,
    startsAt: 0,
    happenings: [],
  };
  to(s, 'intro', now + INTRO_MS);
}

function play(s: State, now: number, d: Dice): void {
  const r = s.round!;
  const { mini } = MINIS[r.mini];
  r.startsAt = now + COUNT_MS;
  r.state = mini.begin({ seats: r.seats, at: r.startsAt, dice: d, twist: r.twist, had: s.had });
  r.happenings = plan(r.mini, r.startsAt, mini.ends(r.state as never), s.no, s.had, d);
  to(s, 'play', null);
}

/** Two for winning. With three of you, one for second. If it's a tie at the top, they get one each. */
export function pintsFor(tally: { who: PlayerId; score: number }[]): Record<PlayerId, number> {
  const sorted = [...tally].sort((a, b) => b.score - a.score);
  const top = sorted.filter((x) => x.score === sorted[0]?.score);
  const out = Object.fromEntries(tally.map((x) => [x.who, 0]));
  if (top.length > 1) for (const x of top) out[x.who] = 1;
  else if (sorted[0]) {
    out[sorted[0].who] = 2;
    if (sorted.length > 2 && sorted[1]!.score > sorted[2]!.score) out[sorted[1]!.who] = 1;
  }
  return out;
}

function finish(s: State, now: number, d: Dice): void {
  const r = s.round!;
  const { mini } = MINIS[r.mini];
  const tally = mini.tally(r.state as never);
  const double = s.no === ROUNDS - 1;
  const rows = r.seats.map((who) => ({ who, score: tally[who] ?? 0 }));
  const pints = pintsFor(rows);
  const table = rows.map((x) => ({ ...x, pints: pints[x.who]! * (double ? 2 : 1) })).sort((a, b) => b.pints - a.pints || b.score - a.score);
  for (const row of table) {
    const p = s.players.find((x) => x.id === row.who);
    if (p) p.pints += row.pints;
  }
  const winner = table[0]!.pints > (table[1]?.pints ?? 0) ? table[0]!.who : null;
  const notes = mini.notes(r.state as never);
  s.notes.push(...notes.map((n) => ({ ...n, mini: r.mini })));
  for (const h of r.happenings) {
    if (h.at > now) continue;
    s.happened.push(h.kind);
    if (h.kind === 'barry') for (const who of h.won) s.notes.push({ kind: 'shouted', who, n: 1, mini: null });
    for (const who of h.caught) s.notes.push({ kind: 'caught', who, n: 1, mini: null });
  }
  const dreadful = rows.every((x) => x.score <= 0) || notes.some((n) => ['milk-susan', 'harbour-sank'].includes(n.kind));
  const bank = dreadful ? DREADFUL : winner ? WON : DREW;
  const fresh = bank.filter((x) => !s.had.includes(x.line));
  const said = d.pick(fresh.length > 0 ? fresh : bank);
  s.had.push(said.line);
  const name = s.players.find((p) => p.id === winner)?.name ?? 'him';
  s.results.push({ mini: r.mini, table, winner, double, said: { ...said, line: said.line.replaceAll('{who}', name) } });
  to(s, 'result', now + RESULT_MS);
}

/** Two of them, for whatever somebody was clearly the best at. They're a pint each, and they can turn the whole night over. */
function honour(s: State, now: number, d: Dice): void {
  const totals = new Map<string, Map<PlayerId, number>>();
  const add = (kind: string, who: PlayerId, n: number) => {
    const t = totals.get(kind) ?? new Map<PlayerId, number>();
    t.set(who, (t.get(who) ?? 0) + n);
    totals.set(kind, t);
  };
  for (const n of s.notes) if (HONOURS[n.kind]) add(n.kind, n.who, n.n);
  for (const p of s.players) if (p.turnips > 0) add('turnips', p.id, p.turnips);
  const lowest = [...s.players].sort((a, b) => a.pints - b.pints);
  if (lowest.length > 1 && lowest[0]!.pints < lowest[1]!.pints) add('last', lowest[0]!.id, 1);
  const clear = [...totals].flatMap(([kind, t]) => {
    const [first, second] = [...t].sort((a, b) => b[1] - a[1]);
    return first && (!second || first[1] > second[1]) && s.players.some((p) => p.id === first[0]) ? [{ kind, who: first[0], n: first[1] }] : [];
  });
  const given: typeof clear = [];
  // Turnips always count, or nobody'd chase the goose.
  const turnips = clear.find((x) => x.kind === 'turnips');
  if (turnips) given.push(turnips);
  for (const x of d.shuffle(clear)) if (given.length < 2 && !given.includes(x)) given.push(x);
  s.honours = given.map(({ kind, who, n }) => {
    const { title, why } = HONOURS[kind]!;
    s.players.find((p) => p.id === who)!.pints++;
    return { who, title, why: why.replace('{n}', kind === 'harbour-rwanda' || kind === 'turnips' ? String(n) : times(n)) };
  });
  to(s, 'honours', now + HONOURS_MS);
}

/** Null if it's a draw, however many of them there are at the top. */
export function champion(s: Pick<State, 'players'>): PlayerId | null {
  const sorted = [...s.players].sort((a, b) => b.pints - a.pints);
  return sorted[0] && sorted[0].pints > (sorted[1]?.pints ?? -1) ? sorted[0].id : null;
}

function goToPress(s: State): void {
  const won = champion(s);
  const p = s.players.find((x) => x.id === won);
  if (p) p.nights++;
  s.paper = print({
    code: s.code,
    night: s.night,
    players: s.players.map(({ id, name }) => ({ id, name })),
    notes: [...s.notes, ...s.players.flatMap((x) => (x.turnips > 0 ? [{ kind: 'turnips', who: x.id, n: x.turnips, mini: null }] : []))],
    happened: s.happened,
    pints: Object.fromEntries(s.players.map((x) => [x.id, x.pints])),
    champion: won,
  });
  s.round = null;
  to(s, 'paper', null);
}

/** When something next happens by itself, or null. */
export function wakeAt(s: State): number | null {
  if (s.phase !== 'play') return s.deadline;
  const r = s.round!;
  const { mini } = MINIS[r.mini];
  const times = [mini.ends(r.state as never)];
  const next = mini.next(r.state as never);
  if (next !== null) times.push(next);
  const paid = r.happenings.find((h) => h.kind === 'brussels' && !h.done);
  if (paid) times.push(paid.at);
  return Math.min(...times);
}

/** Everything that was due by `now`. The same state back if nothing was. */
export function tick(state: State, now: number): State {
  let due = wakeAt(state);
  if (due === null || due > now) return state;
  const s = structuredClone(state);
  const d = dice(s);
  for (let guard = 0; guard < 200 && due !== null && due <= now; guard++) {
    if (s.phase !== 'play' && s.players.every((p) => p.away)) {
      // There's nobody here to see it.
      s.deadline = null;
      return s;
    }
    if (s.phase === 'play') {
      const r = s.round!;
      const { mini } = MINIS[r.mini];
      mini.tick(r.state as never, now, d);
      const paid = r.happenings.find((h) => h.kind === 'brussels' && !h.done && h.at <= now);
      if (paid) {
        paid.done = true;
        const tally = mini.tally(r.state as never);
        const poorest = [...r.seats].sort((a, b) => (tally[a] ?? 0) - (tally[b] ?? 0))[0]!;
        if (mini.gift?.(r.state as never, poorest)) paid.won = [poorest];
      }
      if (now >= mini.ends(r.state as never)) finish(s, now, d);
    } else if (s.phase === 'intro') play(s, now, d);
    else if (s.phase === 'result') {
      s.no++;
      if (s.no < ROUNDS) introduce(s, now, d);
      else honour(s, now, d);
    } else if (s.phase === 'honours') goToPress(s);
    due = wakeAt(s);
  }
  return s;
}

function join(s: State, key: string, raw: string, d: Dice): void {
  if (playerByKey(s, key)) return;
  if (s.players.length >= MAX_PLAYERS) refuse('There’s three of you already, and one stool.');
  const name = cleanName(String(raw ?? '')) || refuse('You need a name.');
  if (s.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) refuse(`There’s already a ${name}. Be someone else.`);
  const orc = d.pick(banks.FIRST_CAST.filter((id) => !s.players.some((p) => p.orc === id)));
  s.players.push({ id: `p${s.nextId}`, key, name, away: false, orc, pints: 0, turnips: 0, nights: 0 });
  s.nextId++;
}

/** `when` is when he did it, if his phone said. It's believed, within reason. */
export function act(state: State, who: PlayerId | null, action: Action, now: number, when = now): State {
  const s = structuredClone(state);
  const d = dice(s);
  if (action.t === 'join') {
    join(s, action.key, action.name, d);
    return s;
  }
  const me = s.players.find((p) => p.id === who) ?? refuse('You’re not in this one.');
  const done = Math.min(now, Math.max(now - 500, Number.isFinite(when) ? when : now));
  switch (action.t) {
    case 'kick':
      if (host(s) !== me.id) refuse('Only the host can throw people out.');
      if (s.phase !== 'lobby' && s.phase !== 'paper') refuse('Not in the middle of a round.');
      if (action.who === me.id) refuse('You can’t throw yourself out. Barry’s tried.');
      s.players = s.players.filter((p) => p.id !== action.who);
      return s;
    case 'together':
      if (host(s) === me.id) s.together = action.on === true;
      return s;
    case 'start':
      if (s.phase !== 'lobby' && s.phase !== 'paper') return state;
      if (s.phase === 'lobby' && host(s) !== me.id) refuse('The host starts it.');
      begin(s, now, d);
      return s;
    case 'ready':
      if (action.at !== s.at || (s.phase !== 'intro' && s.phase !== 'result' && s.phase !== 'honours')) return state;
      if (!s.ready.includes(me.id)) s.ready.push(me.id);
      hurry(s, now);
      return s;
    case 'mini': {
      const r = s.round;
      if (s.phase !== 'play' || action.at !== s.at || !r || !r.seats.includes(me.id) || typeof action.do !== 'object' || action.do === null) return state;
      MINIS[r.mini].mini.act(r.state as never, me.id, action.do, done, now, d);
      return s;
    }
    case 'happening': {
      const r = s.round;
      const h = r?.happenings.find((x) => x.id === action.id);
      if (s.phase !== 'play' || action.at !== s.at || !r || !h || !r.seats.includes(me.id) || done < h.at - 200 || done > h.at + h.ms + 800) return state;
      if (action.what === 'caught' && h.kind === 'susan' && !h.caught.includes(me.id)) h.caught.push(me.id);
      else if (action.what === 'won' && ((h.kind === 'goose' && h.won.length === 0) || (h.kind === 'geese' && h.won.length < 3))) {
        h.won.push(me.id);
        me.turnips++;
      } else if (action.what === 'won' && h.kind === 'barry' && h.won.length === 0) h.won.push(me.id);
      else return state;
      return s;
    }
    default:
      return state;
  }
}

export interface View {
  code: string;
  phase: Phase;
  at: number;
  me: PlayerId;
  host: PlayerId | null;
  players: Omit<Player, 'key'>[];
  night: number;
  no: number;
  rounds: number;
  ready: PlayerId[];
  deadline: number | null;
  together: boolean;
  round: { [K in MiniId]: { mini: K; twist: string | null; twistName: string | null; twistLine: string | null; seats: PlayerId[]; said: Said; startsAt: number; endsAt: number; play: MiniViews[K] | null } }[MiniId] | null;
  happenings: Happening[];
  result: Result | null;
  honours: Honour[];
  paper: Paper | null;
  champion: PlayerId | null;
}

/** What one phone's told. Nobody's key, and nothing a round's keeping to itself. */
export function view(s: State, me: PlayerId, now: number): View {
  const r = s.round;
  const twist = r?.twist ? GAMES[r.mini].twists[r.twist] : undefined;
  const { mini } = r ? MINIS[r.mini] : { mini: null };
  return {
    code: s.code,
    phase: s.phase,
    at: s.at,
    me,
    host: host(s),
    players: s.players.map(({ key: _, ...p }) => p),
    night: s.night,
    no: s.no,
    rounds: ROUNDS,
    ready: s.ready,
    deadline: s.deadline,
    together: s.together,
    round: r
      ? ({
          mini: r.mini,
          twist: r.twist,
          twistName: twist?.name ?? null,
          twistLine: twist?.line ?? null,
          seats: r.seats,
          said: r.said,
          startsAt: r.startsAt,
          endsAt: s.phase === 'play' ? mini!.ends(r.state as never) : 0,
          play: s.phase === 'play' ? mini!.view(r.state as never, me, now) : null,
        } as View['round'])
      : null,
    happenings: s.phase === 'play' ? (r?.happenings ?? []) : [],
    result: s.phase === 'result' ? (s.results.at(-1) ?? null) : null,
    honours: s.honours,
    paper: s.paper,
    champion: s.phase === 'paper' ? champion(s) : null,
  };
}
