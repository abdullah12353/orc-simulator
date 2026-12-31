// A Pint Too Farage: a night in the Leavers Arms for two or three. There are four daft games with one thing to do in each,
// and you get them all twice: once sober, and then the same again but drunk. The room's one plain state and one function
// that moves it, the same way as the other party games. Whoever wins a round gets pints on the tab, the last round's worth
// double, and then Barry hands out honours that nobody can appeal. There's always another night.
import { banks, cleanName } from '@orc/party';
import * as drink from './drink.ts';
import * as find from './find.ts';
import { print, type Paper } from './herald.ts';
import * as milk from './milk.ts';
import { dice, type Dice, type Mini, type MiniId, type Note, type PlayerId, type Pub } from './mini.ts';
import { plan, type Happening } from './nonsense.ts';
import * as order from './order.ts';
import { CALLS, DREADFUL, DREW, HONOURS, MISHAPS, REACT, sayingIt, times, WISDOM, WON, type Said } from './words.ts';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 3;

const MINIS: Record<MiniId, Mini<never, unknown>> = {
  milk: milk.mini as Mini<never, unknown>,
  drink: drink.mini as Mini<never, unknown>,
  find: find.mini as Mini<never, unknown>,
  order: order.mini as Mini<never, unknown>,
};
export const MINI_IDS = Object.keys(MINIS) as MiniId[];
/** How long the paper's safe from anybody starting again on top of it. */
export const PAPER_MS = 4_000;
/** How many rounds there are in a night: all of them, and then the same again but drunk. */
export const ROUNDS = MINI_IDS.length * 2;

/** What each one's own view is, by which game it is. */
export interface MiniViews {
  milk: milk.View;
  drink: drink.View;
  find: find.View;
  order: order.View;
}

export type Phase =
  | 'lobby'
  /** One thing to do, and Barry shouting it. It doesn't wait for anybody. */
  | 'intro'
  | 'play'
  | 'result'
  | 'honours'
  | 'paper';

const INTRO_MS = 5_000;
/** Three, two, one. */
export const COUNT_MS = 2_400;
const RESULT_MS = 8_500;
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
  nights: number;
}

/** Somebody saying something, out loud. */
export interface Talk {
  id: number;
  at: number;
  ms: number;
  said: Said;
  /** It's already up on the screen, so it doesn't want a caption. */
  shown: boolean;
  /** He'll cut somebody off to say it. */
  now: boolean;
}
interface Round {
  mini: MiniId;
  drunk: boolean;
  seats: PlayerId[];
  said: Said;
  /** Null until it's on. */
  state: unknown;
  startsAt: number;
  happenings: Happening[];
  talk: Talk[];
  talks: number;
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
  notes: Note[];
  happened: string[];
  honours: Honour[];
  paper: Paper | null;
  /** What this room's had already, so the next night's different. */
  had: string[];
  /** A room from before anybody was asked hasn't got one. */
  where?: Where;
}

/** Where everybody is, which is what decides whose phone does the voices. */
export const WHERES = ['here', 'call', 'apart'] as const;
export type Where = (typeof WHERES)[number];

export type Action =
  | { t: 'join'; key: string; name: string }
  | { t: 'kick'; who: PlayerId }
  /** Anybody can say, because it's him who can't hear it that knows. */
  | { t: 'where'; is: Where }
  | { t: 'start' }
  /** He's seen enough. */
  | { t: 'ready'; at: number }
  /** Something in the round that's on. Which round it's for goes with it. */
  | { t: 'mini'; at: number; do: { t: string } & Record<string, unknown> };

export class Refused extends Error {}
function refuse(line: string): never {
  throw new Refused(line);
}

export const playerByKey = (s: State, key: string): Player | undefined => s.players.find((p) => p.key === key);
/** The first one whose phone's on. */
export const host = (s: State): PlayerId | null => (s.players.find((p) => !p.away) ?? s.players[0])?.id ?? null;

export function newRoom(code: string, seed: number): State {
  return { v: 1, code, rng: seed | 0, phase: 'lobby', at: 0, players: [], nextId: 1, night: 0, no: 0, running: [], round: null, ready: [], deadline: null, results: [], notes: [], happened: [], honours: [], paper: null, had: [], where: 'apart' };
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
  if ((s.phase !== 'result' && s.phase !== 'honours') || s.deadline === null) return;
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
  for (const p of s.players) p.pints = 0;
  // It never opens with the same one as last night, and you never get the same one twice running.
  const opened = s.running[0];
  let sober = d.shuffle(MINI_IDS);
  while (sober[0] === opened) sober = d.shuffle(MINI_IDS);
  let drunk = d.shuffle(MINI_IDS);
  while (drunk[0] === sober.at(-1)) drunk = d.shuffle(MINI_IDS);
  s.running = [...sober, ...drunk];
  // It remembers a couple of nights, and then it forgets, like Barry.
  s.had = s.had.slice(-120);
  introduce(s, now, d);
}

/** One this room's not had lately. */
function pick(s: State, bank: readonly Said[], d: Dice): Said {
  const fresh = bank.filter((x) => !s.had.includes(x.line));
  const said = d.pick(fresh.length > 0 ? fresh : bank);
  s.had.push(said.line);
  return said;
}

function introduce(s: State, now: number, d: Dice): void {
  const mini = s.running[s.no]!;
  const drunk = s.no >= MINI_IDS.length;
  const here = s.players.filter((p) => !p.away);
  s.round = {
    mini,
    drunk,
    seats: (here.length >= MIN_PLAYERS ? here : s.players).map((p) => p.id),
    said: pick(s, CALLS[mini][drunk ? 'again' : 'first'], d),
    state: null,
    startsAt: 0,
    happenings: [],
    talk: [],
    talks: 0,
  };
  to(s, 'intro', now + INTRO_MS);
}

/** Everybody else in the pub, as far as a round's concerned. */
function pub(s: State, d: Dice): Pub {
  const r = s.round!;
  return {
    dice: d,
    pick: (bank) => pick(s, bank, d),
    say(what, at, { now = false, shown = false } = {}) {
      const over = r.talk.filter((t) => t.at + t.ms > at);
      if (!now) {
        // A bit of peace between them.
        const room = Math.min(...over.map((t) => t.at)) - at - 300;
        if (over.some((t) => t.at <= at) || r.talk.some((t) => t.at <= at && t.at + t.ms + 500 > at) || room < 1_800) return;
        const bank = (typeof what === 'string' ? REACT[what] : [what]).filter((x) => sayingIt(x) <= room);
        if (bank.length === 0) return;
        const said = typeof what === 'string' ? pick(s, bank, d) : what;
        r.talk.push({ id: ++r.talks, at, ms: sayingIt(said), said, shown, now });
      } else {
        const said = typeof what === 'string' ? pick(s, REACT[what], d) : what;
        const next = Math.min(...over.filter((t) => t.now && t.at > at).map((t) => t.at));
        const ms = Math.min(sayingIt(said), next - at);
        // Whoever was talking isn't, and whoever was about to thinks better of it.
        for (const t of over) if (t.at <= at) t.ms = at - t.at;
        r.talk = r.talk.filter((t) => t.ms > 0 && (t.now || t.at <= at || t.at >= at + ms));
        r.talk.push({ id: ++r.talks, at, ms, said, shown, now });
      }
      r.talk.sort((a, b) => a.at - b.at);
    },
    hush(from) {
      r.talk = r.talk.filter((t) => t.at <= from);
    },
  };
}

function play(s: State, now: number, d: Dice): void {
  const r = s.round!;
  const mini = MINIS[r.mini];
  const p = pub(s, d);
  r.startsAt = now + COUNT_MS;
  r.state = mini.begin({ seats: r.seats, at: r.startsAt, drunk: r.drunk }, p);
  if (r.drunk) {
    const h = plan(r.mini, r.startsAt, s.had, d);
    r.happenings = [h];
    // In the other two, somebody's already shouting something that matters.
    if (r.mini === 'milk' || r.mini === 'drink') p.say(MISHAPS[h.kind], h.at + 600, { now: true });
  }
  if (r.mini === 'milk') {
    const ends = mini.ends(r.state as never);
    p.say('hurry', ends - 5_500);
    if (!r.drunk) p.say(pick(s, WISDOM, d), r.startsAt + d.between(7_000, 9_000));
  }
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
  const mini = MINIS[r.mini];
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
  s.notes.push(...notes);
  s.happened.push(...r.happenings.filter((h) => h.at <= now).map((h) => h.kind));
  const dreadful = rows.every((x) => x.score <= 0) || (notes.some((n) => n.kind === 'milk-susan') && d.chance(0.5));
  const said = pick(s, dreadful ? DREADFUL : winner ? WON : DREW, d);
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
  const lowest = [...s.players].sort((a, b) => a.pints - b.pints);
  if (lowest.length > 1 && lowest[0]!.pints < lowest[1]!.pints) add('last', lowest[0]!.id, 1);
  const clear = [...totals].flatMap(([kind, t]) => {
    const [first, second] = [...t].sort((a, b) => b[1] - a[1]);
    return first && (!second || first[1] > second[1]) && s.players.some((p) => p.id === first[0]) ? [{ kind, who: first[0], n: first[1] }] : [];
  });
  const given = d.shuffle(clear).slice(0, 2);
  s.honours = given.map(({ kind, who, n }) => {
    const { title, why } = HONOURS[kind]!;
    s.players.find((p) => p.id === who)!.pints++;
    return { who, title, why: why.replace('{n}', times(n)) };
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
    notes: s.notes,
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
  const mini = MINIS[r.mini];
  const next = mini.next(r.state as never);
  return Math.min(mini.ends(r.state as never), next ?? Infinity);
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
      const mini = MINIS[r.mini];
      mini.tick(r.state as never, now, pub(s, d));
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
  s.players.push({ id: `p${s.nextId}`, key, name, away: false, orc, pints: 0, nights: 0 });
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
    case 'where':
      if (!WHERES.includes(action.is)) return state;
      s.where = action.is;
      return s;
    case 'start':
      if (s.phase !== 'lobby' && s.phase !== 'paper') return state;
      if (s.phase === 'lobby' && host(s) !== me.id) refuse('The host starts it.');
      // “Same again” turns up right where “Get the paper” was, so a late tap on that isn't a rematch.
      if (s.phase === 'paper' && now < s.at + PAPER_MS) return state;
      begin(s, now, d);
      return s;
    case 'ready':
      if (action.at !== s.at || (s.phase !== 'result' && s.phase !== 'honours')) return state;
      if (!s.ready.includes(me.id)) s.ready.push(me.id);
      hurry(s, now);
      return s;
    case 'mini': {
      const r = s.round;
      if (s.phase !== 'play' || action.at !== s.at || !r || !r.seats.includes(me.id) || typeof action.do !== 'object' || action.do === null) return state;
      MINIS[r.mini].act(r.state as never, me.id, action.do, done, now, pub(s, d));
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
  where: Where;
  round: { [K in MiniId]: { mini: K; drunk: boolean; seats: PlayerId[]; said: Said; startsAt: number; endsAt: number; play: MiniViews[K] | null } }[MiniId] | null;
  talk: Talk[];
  happenings: Happening[];
  result: Result | null;
  honours: Honour[];
  paper: Paper | null;
  champion: PlayerId | null;
}

/** What one phone's told. Nobody's key, and nothing a round's keeping to itself. */
export function view(s: State, me: PlayerId, now: number): View {
  const r = s.round;
  const mini = r ? MINIS[r.mini] : null;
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
    // If nobody's said, they all do the voices. Barry twice is better than no Barry.
    where: s.where ?? 'apart',
    round: r
      ? ({
          mini: r.mini,
          drunk: r.drunk,
          seats: r.seats,
          said: r.said,
          startsAt: r.startsAt,
          endsAt: s.phase === 'play' ? mini!.ends(r.state as never) : 0,
          play: s.phase === 'play' ? mini!.view(r.state as never, me, now) : null,
        } as View['round'])
      : null,
    talk: s.phase === 'play' ? (r?.talk ?? []) : [],
    happenings: s.phase === 'play' ? (r?.happenings ?? []) : [],
    result: s.phase === 'result' ? (s.results.at(-1) ?? null) : null,
    honours: s.honours,
    paper: s.paper,
    champion: s.phase === 'paper' ? champion(s) : null,
  };
}
