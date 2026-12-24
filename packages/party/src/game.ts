// Moat Means Moat (#83): the whole game as one plain, serialisable state and one function that moves it.
// The room's Durable Object owns the state, runs every action through `act` and sends each phone its own
// `view`: roles, aims, bribes, deeds and votes never leave the server for a phone that shouldn't see them.
//
// A game is 3 or 4 crises. In each one the players read a crisis out loud, argue against a clock with a
// whisper each to act on, and the Chair picks a plan and a delegation. Each delegate secretly does his bit
// or wrecks it; one wrecker is a disaster. Between crises the players write a law, which is enforced by
// the room from then on. At the end they vote for who to throw in the moat.
import { content } from '@orc/content';
import {
  ACTS,
  AIMS,
  BRIBES,
  CROW_GOOSE,
  CROW_ORC,
  FATES,
  FIRST_CAST,
  FOUNDING_LAWS,
  JOBS,
  MANNERS,
  PENALTIES,
  PUPPETS,
  REASONS,
  TRIGGERS,
  TWISTS,
  WORDS,
  type AimId,
  type TwistId,
} from './banks.ts';
import { CRISES } from './crises.ts';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 8;
export const MAX_NAME = 14;
/** The row's clock, and the last one's. */
export const ROW_MS = 80_000;
export const SHORT_ROW_MS = 40_000;
export const LAST_ROW_MS = 90_000;
/** One snitch every this long, per player. */
export const SNITCH_GAP_MS = 6_000;

/** Turnips, the only score there is. */
export const TURNIPS = { fortress: 3, goose: 5, aim: 2, bribe: 2, law: 1, bet: 1, spotted: 1 } as const;

export type Phase =
  /** Joining. */
  | 'lobby'
  /** Everyone reads who he is. */
  | 'deal'
  /** Round the table, one at a time. */
  | 'intros'
  /** The reader reads the crisis out. */
  | 'crisis'
  /** The argument, on the clock. */
  | 'row'
  /** The Chair picks a plan and a delegation. */
  | 'plan'
  /** The delegation's secret deeds, and everyone else's side bets. */
  | 'deeds'
  /** What happened. */
  | 'result'
  /** Everyone writes a law. */
  | 'bills'
  /** Everyone votes for one. */
  | 'ballot'
  /** The new law. */
  | 'law'
  /** The last argument: who's the goose? */
  | 'last-row'
  /** Everyone votes. */
  | 'accuse'
  /** Somebody goes in the moat. */
  | 'moat'
  /** The last edition. */
  | 'paper';

export type PlayerId = string;
export const NOBODY = 'nobody';

export interface Player {
  id: PlayerId;
  /** The phone's secret, so it can come back. Never in a view. */
  key: string;
  name: string;
  away: boolean;
  /** False for someone who joined halfway through: he's in from the next game. */
  playing: boolean;
  /** Turnips from finished games in this room. */
  turnips: number;
  /** This game's cast id. */
  orc: string;
  job: string;
  reason: string;
  goose: boolean;
  aim: { id: AimId; who?: PlayerId } | null;
  sent: number;
  /** Times he was caught, and times he caught someone. */
  caught: number;
  snitched: number;
  laws: number;
  betsWon: number;
  /** How many bribes he's earned. */
  bribes: number;
  lastSnitchAt: number;
  /** He's told his own phone to keep its mouth shut, so his orc talks out of the speaker's. */
  quiet: boolean;
}

export interface Whisper {
  text: string;
  /** What the others read afterwards. */
  told: string;
}

export interface LawInForce {
  text: string;
  /** Who wrote it; null for a founding law. */
  by: PlayerId | null;
  breaches: number;
}

export interface Bill {
  by: PlayerId;
  trigger: string;
  penalty: string;
}

export interface Result {
  crisis: string;
  plan: 0 | 1;
  crew: PlayerId[];
  wreckers: number;
  text: string;
  /** Who bet on what. */
  bets: { who: PlayerId; disaster: boolean }[];
  whispers: { who: PlayerId; told: string }[];
}

export type Winner = 'fortress' | 'geese' | 'nobody';

export interface PaperPiece {
  title: string;
  /** Paragraphs. */
  text: string[];
  /** Whoever reads it out. */
  reader: PlayerId;
}

export interface Ending {
  /** Who went in the moat; null if nobody did. */
  thrown: PlayerId | null;
  /** The vote was split, so nobody went in. */
  tied: boolean;
  geese: PlayerId[];
  winner: Winner;
  votes: { who: PlayerId; on: PlayerId | typeof NOBODY }[];
  paper: PaperPiece[];
  score: { who: PlayerId; now: number; total: number; aim: string | null; got: boolean }[];
}

export interface State {
  v: 1;
  code: string;
  rng: number;
  phase: Phase;
  /** How many games this room has started. */
  game: number;
  /** Crises in a game. */
  crises: 3 | 4;
  /** The crisis we're on, from 1. */
  round: number;
  players: Player[];
  nextId: number;
  /** The seats: this game's players, in the order the Chair goes round. */
  seats: PlayerId[];
  twist: TwistId | null;
  /** Whose turn it is to introduce himself, as a seat. */
  intro: number;
  crisis: string | null;
  whispers: Record<PlayerId, Whisper>;
  bribed: Record<PlayerId, string>;
  plan: 0 | 1 | null;
  crew: PlayerId[];
  deeds: Record<PlayerId, 'bit' | 'wreck'>;
  bets: Record<PlayerId, boolean>;
  results: Result[];
  hands: Record<PlayerId, { triggers: string[]; penalties: string[] }>;
  bills: Bill[];
  /** Who voted for which bill, by its place on the ballot. */
  ballots: Record<PlayerId, number>;
  laws: LawInForce[];
  accusations: Record<PlayerId, PlayerId | typeof NOBODY>;
  /** Who's tapped "ready" in the deal. */
  ready: PlayerId[];
  ending: Ending | null;
  /** When the clock runs out, in ms; null with no clock. */
  deadline: number | null;
  /** When the game last moved on, in ms: the phones time their noises from it. */
  movedAt: number;
  /** The latest snitching, numbered so a phone can tell it's new. */
  snitch: { no: number; by: PlayerId; on: PlayerId; law: string; at: number } | null;
  /** Whose phone does the announcer and the crashes: null is the host's, whoever that is; NOBODY is silence. */
  speaker: PlayerId | typeof NOBODY | null;
  /** What this room has already seen, so another go is different. */
  used: Record<'crises' | 'words' | 'acts' | 'triggers' | 'penalties' | 'orcs' | 'jobs' | 'reasons' | 'founding' | 'twists', string[]>;
}

export type Action =
  | { t: 'join'; key: string; name: string }
  | { t: 'rename'; name: string }
  | { t: 'kick'; who: PlayerId }
  | { t: 'crises'; n: 3 | 4 }
  | { t: 'start' }
  | { t: 'ready' }
  | { t: 'next' }
  | { t: 'plan'; plan: 0 | 1; crew: PlayerId[] }
  | { t: 'deed'; wreck: boolean }
  | { t: 'bet'; disaster: boolean }
  | { t: 'bill'; trigger: string; penalty: string }
  | { t: 'ballot'; bill: number }
  | { t: 'snitch'; on: PlayerId; law: number }
  | { t: 'accuse'; who: PlayerId | typeof NOBODY }
  /** This phone does the announcer from now on, or it stops and nobody's makes a sound. */
  | { t: 'speaker'; on: boolean }
  /** This phone keeps its own orc quiet, or lets him talk again. */
  | { t: 'quiet'; on: boolean }
  /** The host: carry on without whoever we're waiting for. */
  | { t: 'force'; phase: Phase }
  | { t: 'again' };

/** An action the rules don't allow, with the line to show the player. */
export class Refused extends Error {}

function refuse(line: string): never {
  throw new Refused(line);
}

// ---- chance: one mulberry32 stream, kept in the state

function random(s: State): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const chance = (s: State, p: number) => random(s) < p;
const pick = <T>(s: State, items: readonly T[]): T => items[Math.floor(random(s) * items.length)]!;
function shuffle<T>(s: State, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random(s) * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** `n` items this room hasn't seen. When too few are left, the bank starts again. */
function deal<T>(s: State, bank: keyof State['used'], items: readonly T[], n: number, id: (item: T) => string = String): T[] {
  let fresh = items.filter((i) => !s.used[bank].includes(id(i)));
  if (fresh.length < n) {
    s.used[bank] = [];
    fresh = [...items];
  }
  const dealt = shuffle(s, fresh).slice(0, n);
  s.used[bank].push(...dealt.map(id));
  return dealt;
}

// ---- who's who

export const orcName = (orc: string): string => content.cast.find((c) => c.id === orc)?.name ?? '';
const player = (s: State, id: PlayerId): Player => s.players.find((p) => p.id === id) ?? refuse('Nobody by that name here.');
const nameOf = (s: State, id: PlayerId) => orcName(player(s, id).orc);
const seated = (s: State) => s.seats.map((id) => player(s, id));

/** The first player whose phone is on: he can start, kick and move things on. */
export const host = (s: State): PlayerId | null => (s.players.find((p) => !p.away) ?? s.players[0])?.id ?? null;
/** The one phone that plays the fortress. The host's, if whoever took it on has gone to sleep. */
export function speaker(s: State): PlayerId | null {
  if (s.speaker === NOBODY) return null;
  return s.players.find((p) => p.id === s.speaker && !p.away)?.id ?? host(s);
}
/** The Chair goes round the table, one crisis each. */
export const chair = (s: State): PlayerId | null => (s.round > 0 ? (s.seats[(s.round - 1 + s.game) % s.seats.length] ?? null) : null);
/** Whoever sits after the Chair reads the crisis out. */
export const reader = (s: State): PlayerId | null => (s.round > 0 ? (s.seats[(s.round + s.game) % s.seats.length] ?? null) : null);
export const crewSize = (players: number): number => (players >= 5 ? 3 : 2);
/** How many disasters the goose needs: all but one of the crises. */
export const disastersToLose = (crises: number): number => crises - 1;
/** The laws are in force: from the deal until somebody's in the moat. */
export const inPlay = (phase: Phase): boolean => phase !== 'lobby' && phase !== 'moat' && phase !== 'paper';

/** "Krúg and Vrakk", "Krúg, Vrakk and Brogg". */
export function list(names: readonly string[]): string {
  return names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)!}`;
}
export const lawText = (law: { trigger: string; penalty: string }): string => `Anyone who ${law.trigger} must ${law.penalty}.`;

export function newRoom(code: string, seed: number, now: number): State {
  return {
    v: 1,
    code,
    rng: seed | 0,
    game: 0,
    crises: 3,
    players: [],
    nextId: 1,
    seats: [],
    twist: null,
    laws: [],
    movedAt: now,
    snitch: null,
    speaker: null,
    used: { crises: [], words: [], acts: [], triggers: [], penalties: [], orcs: [], jobs: [], reasons: [], founding: [], twists: [] },
    ...cleared(),
    phase: 'lobby',
  };
}

/** Everything a game starts without. */
const cleared = () => ({
  phase: 'deal' as Phase,
  round: 0,
  intro: 0,
  crisis: null as string | null,
  whispers: {},
  bribed: {},
  plan: null as 0 | 1 | null,
  crew: [] as PlayerId[],
  deeds: {},
  bets: {},
  results: [] as Result[],
  hands: {},
  bills: [] as Bill[],
  ballots: {},
  accusations: {},
  ready: [] as PlayerId[],
  ending: null as Ending | null,
  deadline: null as number | null,
});

/** A player with nothing dealt to him. */
const blank = () => ({
  orc: '',
  job: '',
  reason: '',
  goose: false,
  aim: null as Player['aim'],
  sent: 0,
  caught: 0,
  snitched: 0,
  laws: 0,
  betsWon: 0,
  bribes: 0,
  lastSnitchAt: 0,
});

/** A name fit to print: no control characters, single spaces, at most MAX_NAME. */
export const cleanName = (name: string): string => [...name.replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, MAX_NAME).join('').trim();

/** Who a phone's key belongs to. */
export const playerByKey = (s: State, key: string): Player | undefined => s.players.find((p) => p.key === key);

/** Whether the phone is there. It never moves the game on by itself: a locked phone isn't a vote. */
export function setAway(state: State, who: PlayerId, away: boolean): State {
  const s = structuredClone(state);
  const p = s.players.find((x) => x.id === who);
  if (p) p.away = away;
  return s;
}

/** Who the game is waiting for. Empty when it's a clock, or nobody in particular. */
export function waitingFor(s: State): PlayerId[] {
  const not = (done: (id: PlayerId) => boolean) => s.seats.filter((id) => !done(id));
  const only = (id: PlayerId | null | undefined) => (id ? [id] : []);
  switch (s.phase) {
    case 'deal':
      return not((id) => s.ready.includes(id));
    case 'intros':
      return only(s.seats[s.intro]);
    case 'crisis':
      return only(reader(s));
    case 'plan':
    case 'result':
      return only(chair(s));
    case 'deeds':
      return not((id) => id in s.deeds || id in s.bets);
    case 'bills':
      return not((id) => s.bills.some((b) => b.by === id));
    case 'ballot':
      return not((id) => id in s.ballots);
    case 'law':
      return only(s.laws.at(-1)?.by);
    case 'accuse':
      return not((id) => id in s.accusations);
    default:
      return [];
  }
}

// ---- moving the game

/** One action by one player (or null: a new phone joining). Throws `Refused` if it isn't allowed; `state` is never changed. */
export function act(state: State, who: PlayerId | null, action: Action, now: number): State {
  return stamped(state, acted(state, who, action, now), now);
}

/** Marks the time if the game's moved on. */
function stamped(was: State, s: State, now: number): State {
  if (s.game !== was.game || s.phase !== was.phase || s.round !== was.round || s.intro !== was.intro) s.movedAt = now;
  return s;
}

function acted(state: State, who: PlayerId | null, action: Action, now: number): State {
  const s = structuredClone(state);
  if (action.t === 'join') {
    join(s, action.key, action.name);
    return s;
  }
  const me = player(s, who ?? '');
  const isHost = host(s) === me.id;
  const only = (id: PlayerId | null | undefined, line: string) => void (id === me.id || refuse(line));
  const during = (...phases: Phase[]) => void (phases.includes(s.phase) || refuse('Too late, that’s gone.'));
  const seat = () => void (s.seats.includes(me.id) || refuse('You’re in from the next game.'));

  switch (action.t) {
    case 'rename':
      during('lobby', 'paper');
      me.name = freeName(s, action.name, me.id);
      break;
    case 'kick':
      during('lobby');
      if (!isHost || action.who === me.id) refuse('Only the host can do that.');
      s.players = s.players.filter((p) => p.id !== action.who);
      break;
    case 'crises':
      during('lobby', 'paper');
      if (!isHost) refuse('Only the host can do that.');
      s.crises = action.n === 4 ? 4 : 3;
      break;
    case 'start':
    case 'again':
      during(action.t === 'start' ? 'lobby' : 'paper');
      if (!isHost) refuse('Only the host can start it.');
      start(s);
      break;
    case 'ready':
      during('deal');
      seat();
      if (!s.ready.includes(me.id)) s.ready.push(me.id);
      break;
    case 'next':
      seat();
      if (s.phase === 'intros') only(s.seats[s.intro], 'It isn’t your turn.');
      else if (s.phase === 'crisis') only(reader(s), 'You’re not the one reading.');
      else if (s.phase === 'law') only(s.laws.at(-1)?.by, 'It isn’t your law.');
      else if (s.phase === 'moat') only(host(s), 'Only the host can do that.');
      else {
        during('row', 'last-row', 'result');
        only(chair(s), 'Only the Chair can do that.');
      }
      step(s, now);
      break;
    case 'plan': {
      during('row', 'plan');
      only(chair(s), 'Only the Chair can do that.');
      const size = crewSize(s.seats.length);
      const crew = Array.isArray(action.crew) ? [...new Set(action.crew)] : [];
      if (crew.length !== size || crew.some((id) => !s.seats.includes(id))) refuse(`Pick ${size} to send.`);
      send(s, action.plan === 1 ? 1 : 0, crew);
      break;
    }
    case 'deed':
      during('deeds');
      if (!s.crew.includes(me.id)) refuse('You weren’t sent.');
      if (me.id in s.deeds) refuse('What’s done is done.');
      s.deeds[me.id] = action.wreck === true ? 'wreck' : 'bit';
      break;
    case 'bet':
      during('deeds');
      seat();
      if (s.crew.includes(me.id)) refuse('You can’t bet on yourself.');
      if (me.id in s.bets) refuse('You’ve had your bet.');
      s.bets[me.id] = action.disaster === true;
      break;
    case 'bill': {
      during('bills');
      seat();
      const hand = s.hands[me.id];
      if (!hand?.triggers.includes(action.trigger) || !hand.penalties.includes(action.penalty)) refuse('That isn’t one of yours.');
      if (s.bills.some((b) => b.by === me.id)) refuse('You’ve handed yours in.');
      s.bills.push({ by: me.id, trigger: action.trigger, penalty: action.penalty });
      break;
    }
    case 'ballot': {
      during('ballot');
      seat();
      const bill = Number.isInteger(action.bill) ? s.bills[action.bill] : undefined;
      if (!bill) refuse('That isn’t on the ballot.');
      if (bill.by === me.id) refuse('You can’t vote for your own.');
      s.ballots[me.id] = action.bill;
      break;
    }
    case 'snitch': {
      if (!inPlay(s.phase)) refuse('There’s no law right now.');
      seat();
      const law = Number.isInteger(action.law) ? s.laws[action.law] : undefined;
      if (!law) refuse('There’s no such law.');
      if (action.on === me.id) refuse('You can’t grass on yourself.');
      if (!s.seats.includes(action.on)) refuse('He’s not playing.');
      if (now - me.lastSnitchAt < SNITCH_GAP_MS) refuse('Give it a second, you grass.');
      me.lastSnitchAt = now;
      me.snitched++;
      player(s, action.on).caught++;
      law.breaches++;
      s.snitch = { no: (s.snitch?.no ?? 0) + 1, by: me.id, on: action.on, law: law.text, at: now };
      break;
    }
    case 'accuse':
      during('accuse');
      seat();
      if (action.who === me.id) refuse('You can’t throw yourself in.');
      if (action.who !== NOBODY && !s.seats.includes(action.who)) refuse('He’s not playing.');
      s.accusations[me.id] = action.who;
      break;
    case 'speaker':
      if (action.on === true) {
        s.speaker = me.id;
        me.quiet = false;
      } else if (speaker(s) === me.id) s.speaker = NOBODY;
      break;
    case 'quiet':
      me.quiet = action.on === true;
      break;
    case 'force':
      if (!isHost) refuse('Only the host can do that.');
      if (!inPlay(s.phase) && s.phase !== 'moat') refuse('There’s nothing to move on.');
      // The phase he saw when he tapped: a tap that arrives late mustn't skip the next one.
      if (action.phase !== s.phase) return state;
      step(s, now);
      break;
    default:
      refuse('No idea what you’re on about.');
  }
  // These end by themselves once everyone's had his go.
  if (['deal', 'deeds', 'bills', 'ballot', 'accuse'].includes(s.phase) && waitingFor(s).length === 0) step(s, now);
  return s;
}

/** The clock: an argument that's run out of time ends. */
export function tick(state: State, now: number): State {
  if (state.deadline === null || now < state.deadline) return state;
  const s = structuredClone(state);
  step(s, now);
  return stamped(state, s, now);
}

function freeName(s: State, raw: string, me: PlayerId | null): string {
  const name = cleanName(String(raw ?? '')) || refuse('You need a name.');
  if (s.players.some((p) => p.id !== me && p.name.toLowerCase() === name.toLowerCase())) refuse(`There’s already a ${name}. Be someone else.`);
  return name;
}

function join(s: State, key: string, rawName: string): void {
  if (playerByKey(s, key)) return;
  if (s.players.length >= MAX_PLAYERS) refuse('The Cabinet’s full.');
  s.players.push({ id: `p${s.nextId}`, key, name: freeName(s, rawName, null), away: false, playing: false, turnips: 0, quiet: false, ...blank() });
  s.nextId++;
}

/** How many geese. The first game in a room always has one; after that nobody can be sure. */
function gooseCount(s: State, players: number): number {
  if (s.game === 1) return 1;
  const r = random(s);
  if (players >= 6) return r < 0.55 ? 1 : r < 0.8 ? 2 : 0;
  return r < 0.75 ? 1 : 0;
}

/** An orc each, and not the one he had last time. */
function dealOrcs(s: State, had: string[]): string[] {
  const drawn = [...FIRST_CAST];
  const spare = had.length - drawn.length;
  const rest = content.cast.filter((c) => !drawn.includes(c.id)).map((c) => c.id);
  const orcs = spare > 0 ? [...drawn, ...deal(s, 'orcs', rest, spare)] : drawn;
  let dealt = shuffle(s, orcs);
  for (let i = 0; i < 50 && had.some((orc, seat) => orc === dealt[seat]); i++) dealt = shuffle(s, orcs);
  return dealt.slice(0, had.length);
}

function start(s: State): void {
  const here = s.players.filter((p) => !p.away);
  if (here.length < MIN_PLAYERS) refuse(`It takes ${MIN_PLAYERS} to run a fortress.`);
  const orcs = dealOrcs(s, here.map((p) => p.orc));
  for (const p of s.players) Object.assign(p, blank(), { playing: here.includes(p) });
  Object.assign(s, cleared(), { game: s.game + 1, seats: here.map((p) => p.id) });

  const n = here.length;
  s.twist = s.game === 1 ? null : deal(s, 'twists', Object.keys(TWISTS) as TwistId[], 1)[0]!;
  const jobs = deal(s, 'jobs', JOBS, n);
  const reasons = deal(s, 'reasons', REASONS, n);
  here.forEach((p, i) => Object.assign(p, { orc: orcs[i]!, job: jobs[i]!, reason: reasons[i]! }));

  for (const id of shuffle(s, s.seats).slice(0, gooseCount(s, n))) player(s, id).goose = true;
  const aims = shuffle(s, Object.keys(AIMS) as AimId[]);
  for (const p of here.filter((x) => !x.goose)) {
    const id = aims.pop()!;
    p.aim = AIMS[id].aboutSomeone ? { id, who: pick(s, s.seats.filter((o) => o !== p.id)) } : { id };
  }

  s.laws = deal(s, 'founding', FOUNDING_LAWS, s.twist === 'strict' ? 2 : 1, (l) => l.trigger).map((l) => ({ text: lawText(l), by: null, breaches: 0 }));
}

/** On to whatever comes next, with defaults for anyone who hasn't had his go. */
function step(s: State, now: number): void {
  s.deadline = null;
  switch (s.phase) {
    case 'deal':
      s.phase = 'intros';
      s.intro = 0;
      break;
    case 'intros':
      if (++s.intro >= s.seats.length) crisis(s);
      break;
    case 'crisis':
      s.phase = 'row';
      s.deadline = now + (s.twist === 'short' ? SHORT_ROW_MS : ROW_MS);
      break;
    case 'row':
      s.phase = 'plan';
      break;
    case 'plan':
      // The Chair's wandered off: the fortress decides for him.
      send(s, chance(s, 0.5) ? 1 : 0, shuffle(s, s.seats).slice(0, crewSize(s.seats.length)));
      break;
    case 'deeds':
      outcome(s);
      break;
    case 'result':
      if (s.round >= s.crises) {
        s.phase = 'last-row';
        s.deadline = now + LAST_ROW_MS;
      } else drafting(s);
      break;
    case 'bills':
      if (s.bills.length === 0) crisis(s);
      else if (s.bills.length === 1) enact(s, s.bills[0]!);
      else {
        s.phase = 'ballot';
        s.bills = shuffle(s, s.bills);
      }
      break;
    case 'ballot':
      enact(s, winner(s));
      break;
    case 'law':
      crisis(s);
      break;
    case 'last-row':
      s.phase = 'accuse';
      break;
    case 'accuse':
      finish(s);
      break;
    case 'moat':
      s.phase = 'paper';
      break;
    default:
      break;
  }
}

function crisis(s: State): void {
  s.round++;
  s.phase = 'crisis';
  s.crisis = deal(s, 'crises', CRISES, 1, (c) => c.id)[0]!.id;
  s.plan = null;
  s.crew = [];
  s.deeds = {};
  s.bets = {};
  s.whispers = {};
  s.bribed = {};
  for (const id of s.seats) s.whispers[id] = whisper(s, id);
  // Only a loyal orc is worth bribing. Everyone always has an ordinary whisper too, so a missing one says nothing.
  const loyal = shuffle(s, seated(s).filter((p) => !p.goose));
  const bribes = s.twist === 'bribes' ? 2 : chance(s, 0.5) ? 1 : 0;
  for (const p of loyal.slice(0, bribes)) s.bribed[p.id] = pick(s, BRIBES);
}

/** Something for `me` to do, or something to know, during the row. */
function whisper(s: State, me: PlayerId): Whisper {
  const others = s.seats.filter((id) => id !== me);
  const crow = s.twist === 'crows' ? 0.4 : 0.14;
  const r = random(s);
  if (r < crow) {
    const about = player(s, pick(s, others));
    // Right about two times in three.
    const goose = chance(s, 2 / 3) ? about.goose : !about.goose;
    const who = orcName(about.orc);
    return { text: pick(s, goose ? CROW_GOOSE : CROW_ORC).replaceAll('{who}', who), told: `heard from a crow that ${who} ${goose ? 'is a goose' : 'isn’t a goose'}` };
  }
  if (r < crow + 0.2) {
    const text = pick(s, PUPPETS).replaceAll('{who}', nameOf(s, pick(s, others)));
    return { text, told: `was told: ${text}` };
  }
  if (chance(s, 0.5)) {
    const word = deal(s, 'words', WORDS, 1)[0]!;
    return { text: `Get “${word}” into the row without anyone noticing.`, told: `had to say “${word}”` };
  }
  const text = deal(s, 'acts', ACTS, 1)[0]!;
  return { text, told: `was told: ${text}` };
}

function send(s: State, plan: 0 | 1, crew: PlayerId[]): void {
  s.plan = plan;
  s.crew = s.seats.filter((id) => crew.includes(id));
  s.deadline = null;
  s.phase = 'deeds';
  for (const id of s.crew) player(s, id).sent++;
}

function outcome(s: State): void {
  const wreckers = s.crew.filter((id) => s.deeds[id] === 'wreck');
  const disaster = wreckers.length > 0;
  const plan = CRISES.find((c) => c.id === s.crisis)!.plans[s.plan!];
  for (const id of wreckers) if (id in s.bribed) player(s, id).bribes++;
  const bets = s.seats.filter((id) => id in s.bets).map((id) => ({ who: id, disaster: s.bets[id]! }));
  for (const b of bets) if (b.disaster === disaster) player(s, b.who).betsWon++;
  s.results.push({
    crisis: s.crisis!,
    plan: s.plan!,
    crew: s.crew,
    wreckers: wreckers.length,
    text: (disaster ? plan.disaster : plan.sorted).replaceAll('{crew}', list(s.crew.map((id) => nameOf(s, id)))),
    bets,
    whispers: s.seats.map((id) => ({ who: id, told: s.whispers[id]!.told })),
  });
  s.phase = 'result';
}

function drafting(s: State): void {
  s.phase = 'bills';
  s.bills = [];
  s.ballots = {};
  s.hands = {};
  const triggers = deal(s, 'triggers', TRIGGERS, s.seats.length * 3);
  const penalties = deal(s, 'penalties', PENALTIES, s.seats.length * 3);
  s.seats.forEach((id, i) => {
    s.hands[id] = { triggers: triggers.slice(i * 3, i * 3 + 3), penalties: penalties.slice(i * 3, i * 3 + 3) };
  });
}

/** The most votes; the fortress tosses a coin between equals. */
function winner(s: State): Bill {
  const votes = s.bills.map((_, i) => Object.values(s.ballots).filter((v) => v === i).length);
  const most = Math.max(...votes);
  return pick(s, s.bills.filter((_, i) => votes[i] === most));
}

function enact(s: State, bill: Bill): void {
  s.laws.push({ text: lawText(bill), by: bill.by, breaches: 0 });
  player(s, bill.by).laws++;
  s.phase = 'law';
}

// ---- the end

const disasters = (s: State) => s.results.filter((r) => r.wreckers > 0).length;

function aimMet(s: State, p: Player, thrown: PlayerId | null): boolean {
  if (!p.aim) return false;
  const who = p.aim.who;
  switch (p.aim.id) {
    case 'home':
      return p.sent <= 1;
    case 'keen':
      return p.sent >= 2;
    case 'crook':
      return p.caught >= 3;
    case 'saint':
      return p.caught === 0;
    case 'grass':
      return p.snitched >= 3;
    case 'suspect':
      return Object.values(s.accusations).includes(p.id);
    case 'lawmaker':
      return p.laws > 0;
    case 'gloom':
      return disasters(s) >= 2;
    case 'sunny':
      return s.results.length - disasters(s) >= 2;
    case 'punter':
      return p.betsWon > 0;
    case 'grudge':
      return thrown !== null && thrown === who;
    case 'mate':
      return s.results.some((r) => r.crew.includes(p.id) && r.crew.includes(who!));
    case 'set-up':
      return player(s, who!).caught >= 2;
  }
}

const aimText = (s: State, p: Player): string | null =>
  p.aim ? AIMS[p.aim.id].aim.replaceAll('{who}', p.aim.who ? nameOf(s, p.aim.who) : '') : null;

function finish(s: State): void {
  const tally = new Map<string, number>();
  for (const on of Object.values(s.accusations)) tally.set(on, (tally.get(on) ?? 0) + 1);
  const most = Math.max(0, ...tally.values());
  const top = [...tally].filter(([, n]) => n === most).map(([on]) => on);
  const tied = top.length !== 1;
  const thrown = !tied && top[0] !== NOBODY ? top[0]! : null;

  const all = seated(s);
  const geese = all.filter((p) => p.goose).map((p) => p.id);
  const lost = disasters(s) >= disastersToLose(s.results.length);
  // With no goose at all, they win if not much went wrong, or if they saw it was only ever them.
  const won: Winner =
    geese.length === 0
      ? !lost || thrown === null
        ? 'fortress'
        : 'nobody'
      : !lost || (thrown !== null && geese.includes(thrown))
        ? 'fortress'
        : 'geese';

  const score = all.map((p) => {
    const got = aimMet(s, p, thrown);
    const vote = s.accusations[p.id];
    const spotted = !p.goose && vote !== undefined && (geese.length > 0 ? geese.includes(vote) : vote === NOBODY);
    const side = p.goose ? (won === 'geese' ? TURNIPS.goose : 0) : won === 'fortress' ? TURNIPS.fortress : 0;
    const now =
      side + (got ? TURNIPS.aim : 0) + p.bribes * TURNIPS.bribe + p.laws * TURNIPS.law + p.betsWon * TURNIPS.bet + (spotted ? TURNIPS.spotted : 0);
    p.turnips += now;
    return { who: p.id, now, total: p.turnips, aim: aimText(s, p), got };
  });
  score.sort((a, b) => b.now - a.now || b.total - a.total);

  const votes = s.seats.filter((id) => id in s.accusations).map((id) => ({ who: id, on: s.accusations[id]! }));
  s.ending = { thrown, tied, geese, winner: won, votes, paper: [], score };
  s.ending.paper = paper(s, s.ending);
  s.phase = 'moat';
}

const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

/** The last edition, a piece each to read out. */
function paper(s: State, e: Ending): PaperPiece[] {
  const all = seated(s);
  const real = (id: PlayerId) => `${nameOf(s, id)} (${player(s, id).name})`;
  const pieces: Omit<PaperPiece, 'reader'>[] = [];

  // The last fate is for losing the lot, whether that's three or four.
  const bad = disasters(s);
  const lead = bad === s.results.length ? FATES.at(-1)! : FATES[Math.min(bad, FATES.length - 2)]!;
  pieces.push({ title: lead.headline, text: [lead.text] });

  const pair = e.geese.length > 1;
  const goose: string[] = [];
  if (e.geese.length === 0) {
    goose.push('Nobody was a goose. There was never a goose. Everything that went wrong in this fortress was the work of its own Cabinet, with its own hands.');
    goose.push(e.thrown ? `${real(e.thrown)} is an orc, he’s soaking wet, and he’d like a word.` : 'Nobody got thrown in, either, which is the most sensible thing this Cabinet’s ever done by accident.');
  } else {
    goose.push(
      pair
        ? `The geese were ${list(e.geese.map(real))}. There were two of them, and they knew. They sat in our meetings. They ate our biscuits. They asked twice about the bread.`
        : `The goose was ${real(e.geese[0]!)}. He sat in our meetings. He ate our biscuits. He asked twice about the bread.`,
    );
    if (e.thrown && e.geese.includes(e.thrown)) goose.push(`Into the moat went ${nameOf(s, e.thrown)}, where he floated, which frankly settles it.${pair ? ' The other one’s still at large.' : ''}`);
    else if (e.thrown) goose.push(`So naturally the Cabinet threw ${real(e.thrown)} in the moat. He can’t swim. He mentioned it several times.`);
    else if (e.tied) goose.push('The Cabinet couldn’t agree who to throw in, so nobody got wet and the silver’s gone missing.');
    else goose.push('The Cabinet decided that nobody was a goose. Somewhere, a goose is telling that story at parties.');
  }
  pieces.push({ title: e.geese.length === 0 ? 'You did this to yourselves' : pair ? 'Geese unmasked' : 'Goose unmasked', text: goose });

  const bribed = all.filter((p) => p.bribes > 0);
  pieces.push({
    title: 'Follow the turnips',
    text:
      bribed.length > 0
        ? bribed.map((p) => `${real(p.id)} took ${p.bribes * TURNIPS.bribe} turnips from the next valley and wrecked ${p.bribes > 1 ? `${p.bribes} perfectly good plans` : 'a perfectly good plan'}. He’s calling it “consultancy”.`)
        : ['Nobody took a single bribe. The next valley says it’s never met a Cabinet this honest, and it’s been a bit embarrassing for everyone.'],
  });

  const worst = Math.max(...all.map((p) => p.caught));
  const grass = Math.max(...all.map((p) => p.snitched));
  const order: string[] = [];
  if (worst > 0) order.push(`Most wanted: ${list(all.filter((p) => p.caught === worst).map((p) => real(p.id)))}, caught breaking the law ${times(worst)}. A disgrace to the uniform. There isn’t a uniform.`);
  else order.push('Nobody was caught breaking a single law. Either this is the finest Cabinet in history or none of you were looking.');
  if (grass > 0) order.push(`Biggest grass in the fortress: ${list(all.filter((p) => p.snitched === grass).map((p) => real(p.id)))}, who snitched ${times(grass)}. Lunch will be a lonely affair.`);
  pieces.push({ title: 'Law and order', text: order });

  return pieces.map((p, i) => ({ ...p, reader: s.seats[(i + s.game) % s.seats.length]! }));
}

// ---- what one phone may see

export interface SeatView {
  id: PlayerId;
  name: string;
  orc: string;
  job: string;
  away: boolean;
  playing: boolean;
  caught: number;
  turnips: number;
  /** His phone's been told to keep quiet. */
  quiet: boolean;
}

export interface View {
  code: string;
  phase: Phase;
  game: number;
  crises: 3 | 4;
  round: number;
  me: PlayerId;
  host: PlayerId | null;
  chair: PlayerId | null;
  reader: PlayerId | null;
  players: SeatView[];
  seats: PlayerId[];
  waiting: PlayerId[];
  deadline: number | null;
  /** When the game last moved on, by the room's clock. */
  movedAt: number;
  laws: LawInForce[];
  snitch: State['snitch'];
  /** Whose phone does the announcer and the crashes; null if every phone's silent. */
  speaker: PlayerId | null;
  twist: { title: string; text: string } | null;
  /** The evidence: who was sent on each crisis so far, and how many of them wrecked it. */
  history: { headline: string; crew: PlayerId[]; wreckers: number }[];
  /** This many disasters and the fortress is lost, unless the goose is caught. */
  toLose: number;
  /** Your own card. Null while you're waiting for the next game. */
  you: { orc: string; job: string; reason: string; manner: string; goose: boolean; otherGeese: PlayerId[]; aim: string | null } | null;
  /** Whose turn it is to introduce himself. */
  intro: PlayerId | null;
  crisis: { headline: string; text: string; plans: [string, string] } | null;
  crewSize: number;
  whisper: string | null;
  bribe: string | null;
  plan: 0 | 1 | null;
  crew: PlayerId[];
  result: Result | null;
  hand: { triggers: string[]; penalties: string[] } | null;
  /** The ballot, in the order it's numbered. Never says who wrote what, only which one's yours. */
  bills: { text: string; mine: boolean }[];
  /** What you've already picked in the ballot. */
  ballot: number | null;
  /** Who you've said goes in the moat. */
  accused: string | null;
  ending: Ending | null;
}

export function view(s: State, me: PlayerId): View {
  const p = player(s, me);
  const seat = s.seats.includes(me) && s.phase !== 'lobby';
  const arguing = s.phase === 'row' || s.phase === 'plan' || s.phase === 'deeds';
  const card = CRISES.find((c) => c.id === s.crisis);
  const over = s.phase === 'moat' || s.phase === 'paper';
  return {
    code: s.code,
    phase: s.phase,
    game: s.game,
    crises: s.crises,
    round: s.round,
    me,
    host: host(s),
    chair: chair(s),
    reader: reader(s),
    players: s.players.map(({ id, name, orc, job, away, playing, caught, turnips, quiet }) => ({ id, name, orc, job, away, playing, caught, turnips, quiet })),
    seats: s.seats,
    waiting: waitingFor(s),
    deadline: s.deadline,
    movedAt: s.movedAt,
    laws: s.laws,
    snitch: s.snitch,
    speaker: speaker(s),
    twist: s.twist ? TWISTS[s.twist] : null,
    history: s.results.map((r) => ({ headline: CRISES.find((c) => c.id === r.crisis)!.headline, crew: r.crew, wreckers: r.wreckers })),
    toLose: disastersToLose(s.phase === 'paper' ? s.results.length : s.crises),
    you: seat
      ? {
          orc: p.orc,
          job: p.job,
          reason: p.reason,
          manner: MANNERS[p.orc] ?? '',
          goose: p.goose,
          otherGeese: p.goose
            ? seated(s)
                .filter((o) => o.goose && o.id !== me)
                .map((o) => o.id)
            : [],
          aim: aimText(s, p),
        }
      : null,
    intro: s.phase === 'intros' ? (s.seats[s.intro] ?? null) : null,
    crisis: card && inPlay(s.phase) ? { headline: card.headline, text: card.text, plans: [card.plans[0].label, card.plans[1].label] } : null,
    crewSize: crewSize(s.seats.length),
    whisper: seat && arguing ? (s.whispers[me]?.text ?? null) : null,
    bribe: seat && arguing ? (s.bribed[me] ?? null) : null,
    plan: s.plan,
    crew: s.crew,
    result: s.phase === 'result' ? (s.results.at(-1) ?? null) : null,
    hand: s.phase === 'bills' ? (s.hands[me] ?? null) : null,
    bills: s.phase === 'ballot' ? s.bills.map((b) => ({ text: lawText(b), mine: b.by === me })) : [],
    ballot: s.phase === 'ballot' ? (s.ballots[me] ?? null) : null,
    accused: s.phase === 'accuse' ? (s.accusations[me] ?? null) : null,
    ending: over ? s.ending : null,
  };
}
