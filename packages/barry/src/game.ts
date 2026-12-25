// Where's Barry? (#89): the whole game as one plain, serialisable state and one function that moves it, the
// same way as Moat Means Moat. The room's Durable Object owns the state, runs every action through `act` and
// sends each phone its own `view`.
//
// Barry told his wife he'd be home for his tea. That was nine years ago. Tonight Susan rings round the pub:
// one phone at a time rings, and whoever's it is has to tell her where Barry is. Everything anybody tells
// her is true for the rest of the night, and she asks the next one about it. Then the pub votes on whether
// she bought it. Every time she doesn't, she's a step nearer the door.
import { content } from '@orc/content';
import { banks, cleanName, list, orcName } from '@orc/party';
import {
  ALL_AFTER,
  ALL_ASKS,
  AND_FINALLY,
  ASKS,
  BARRY_ASKS,
  BARRY_SAID,
  BARRY_WOULD_KNOW,
  BEST_LIAR,
  BOSS_ASKS,
  BOUGHT,
  BRIEF,
  CHECKS,
  CHEERS,
  COVERS,
  DOUBTED,
  FIRST_WORDS,
  FIRST_YEAR,
  FROM_THE_TOP,
  GRASSED,
  HANDBRAKE,
  HAS_SHE_GONE,
  HUSH_WORDS,
  HUSHES,
  IN_WRITING,
  LAST_TIME,
  LINE_UP,
  MOUTHS,
  NOBODY_GRASSED,
  NOISE_WORDS,
  OLD_NOTES,
  ONE_MORE_YEAR,
  OPENERS,
  PHOTO_ASKS,
  PHOTO_WORDS,
  PLACES,
  PUT_BOSS_ON,
  PUT_HIM_ON,
  RINGS,
  ROAR_ASKS,
  SHOUTS,
  SHRUGS,
  STAYED,
  TAKEN,
  TAKEN_AGAIN,
  TIPS,
  TWISTS,
  WINCES,
  WORST_LIAR,
  WRONG,
  YEARS,
  type BarryLine,
  type Cover,
  type Lie,
  type PlaceId,
  type TwistId,
} from './words.ts';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 8;

/** How long things take, in ms. */
export const MS = {
  where: 30_000,
  there: 7_000,
  ask: 20_000,
  noise: 11_000,
  barry: 6_000,
  all: 9_500,
  hand: 9_000,
  gaffe: 4_000,
  photo: 9_000,
  roar: 4_000,
  vote: 15_000,
  verdict: 16_000,
  last: 16_000,
  /** After he's said it, she looks at her notes. */
  notes: 4_000,
  door: 19_000,
  lineup: 16_000,
  pick: 25_000,
} as const;
/** The silence lasts somewhere between these. */
export const HUSH_MS = [3_500, 8_000] as const;
/** How long a phone rings before anybody else can say he isn't picking up. */
export const RING_OUT_MS = 12_000;
/** How long somebody has to back a grass up, and how long he's ignored for if nobody does. */
export const BACK_MS = 7_000;
export const WOLF_MS = 10_000;
/** Once he's been caught, he gets this long before he can be caught again. */
export const CAUGHT_GAP_MS = 4_000;
export const MAX_STRIKES = 3;
/** Pork scratchings, for being the grass and getting her here. */
export const GRASS_PAY = 5;

export type Phase =
  /** Joining. */
  | 'lobby'
  /** Somebody reads out what's going on tonight. */
  | 'brief'
  /** One phone's ringing. Nobody else knows whose until he picks it up. */
  | 'ring'
  /** He's picked it up. */
  | 'call'
  /** Has she bought it? */
  | 'vote'
  /** What she makes of it. */
  | 'verdict'
  /** Closing time: the whole story, from the top, a lie each. */
  | 'last'
  /** She's here. */
  | 'door'
  /** They're all Barry, one at a time. */
  | 'lineup'
  /** Who's the most Barry? */
  | 'pick'
  /** How it ended. */
  | 'end'
  /** The Herald. */
  | 'paper';

export type PlayerId = string;
export const NOBODY = 'nobody';

export interface Player {
  id: PlayerId;
  /** The phone's secret, so it can come back. Never in a view. */
  key: string;
  name: string;
  orc: string;
  away: boolean;
  /** False for someone who joined halfway through: he's in from the next game. */
  playing: boolean;
  /** Pork scratchings: tonight's, and everything from finished games. */
  tonight: number;
  total: number;
  /** Calls he's had tonight, and how many votes they got him each way. */
  calls: number;
  believed: number;
  doubted: number;
  /** Times he was caught, and times he caught somebody. */
  caught: number;
  catches: number;
  /** He's had his one "BAAAARRY!". */
  roared: boolean;
  /** Nobody backed him up last time, so nobody's listening until then. */
  wolfUntil: number;
}

/** A lie she's been told, and who told it. */
export interface Told extends Lie {
  by: PlayerId;
  /** Who he was being when he said it, if it wasn't himself: "Barry", or "the dentist". */
  as: string | null;
  /** Which call it was. */
  call: number;
  /** How many times she's asked again. */
  checked: number;
}

/** "Custard" or "custody". */
export type Mouth = readonly [string, string];

/** One thing that happens on a call. */
export type Beat =
  | { t: 'where'; covers: string[] }
  /** Where he is, from now on. */
  | { t: 'there' }
  /** `to` answers, as himself or as somebody else, and whatever he says is true. If it's `old`, somebody's told her this before, on another night. */
  | { t: 'ask'; line: string; lie: Lie; mouth: Mouth | null; to: PlayerId; as: string | null; old?: true }
  /** She's been told this once. */
  | { t: 'check'; line: string; of: number; mouth: Mouth | null; to: PlayerId; as: string | null }
  /** Everybody else does the background. */
  | { t: 'noise'; line: string; cards: Record<PlayerId, string> }
  /** Barry joins in. If his phone can't, `by` shouts it for him. */
  | { t: 'barry'; clip: string; line: string; by: PlayerId }
  /** Everybody answers at once. */
  | { t: 'all'; line: string }
  /** She wants to talk to Barry, or the dentist, and `to` is it. */
  | { t: 'hand'; line: string; to: PlayerId; as: string }
  /** Nobody make a sound. */
  | { t: 'hush'; line: string }
  /** Somebody's phone made one. */
  | { t: 'gaffe'; by: PlayerId; clip: string; spelt: string }
  /** Everybody gets in the picture. */
  | { t: 'photo'; line: string }
  /** "BAAAARRY!" */
  | { t: 'roar'; by: PlayerId };

export type EventId = 'noise' | 'barry' | 'all' | 'hand' | 'boss' | 'hush' | 'photo';

export interface Verdict {
  bought: boolean;
  line: string;
  /** Where she's got to, if she's moved: "I'm getting my big coat." */
  place: string | null;
  yes: PlayerId[];
  no: PlayerId[];
  strikes: number;
}

/** Somebody's go at one of the lies: at closing time, or in the line-up. */
export interface Turn {
  who: PlayerId;
  of: number;
  line: string;
  /** He got it wrong at closing time, and this is where she's got to because of it. */
  slipped: string | null;
}

export interface PaperPiece {
  title: string;
  /** Paragraphs. */
  text: string[];
  /** Whoever reads it out. */
  reader: PlayerId;
}

export interface Ending {
  /** He's still in the pub, and nobody's gone home with her. */
  stayed: boolean;
  /** Who she took instead, and how many times that is, counting every night they've ever had. */
  taken: PlayerId | null;
  times: number;
  picks: { who: PlayerId; on: PlayerId }[];
  grass: PlayerId | null;
  /** What another year's done to him. */
  year: string;
  paper: PaperPiece[];
  score: { who: PlayerId; now: number; total: number }[];
}

/** Everything the words are dealt from, so nothing comes round twice until it's all been seen. */
const BANK = {
  covers: COVERS,
  asks: ASKS,
  alls: ALL_ASKS,
  barrys: BARRY_ASKS,
  bosses: BOSS_ASKS,
  photos: PHOTO_ASKS,
  hushes: HUSHES,
  roars: ROAR_ASKS,
  shouts: SHOUTS,
  noises: WRONG,
  tips: TIPS,
  mouths: MOUTHS,
  twists: Object.keys(TWISTS) as TwistId[],
  // The paper.
  stayed: STAYED,
  taken: TAKEN,
  shrugs: SHRUGS,
  written: IN_WRITING,
  bests: BEST_LIAR,
  worsts: WORST_LIAR,
  grassed: GRASSED,
  loyal: NOBODY_GRASSED,
  finally: AND_FINALLY,
  openers: OPENERS,
  bought: BOUGHT,
  doubted: DOUBTED,
  rings: RINGS,
  cheers: CHEERS,
  winces: WINCES,
  // The ways she has of putting things.
  checks: CHECKS,
  saids: BARRY_SAID,
  knows: BARRY_WOULD_KNOW,
  olds: OLD_NOTES,
  afters: ALL_AFTER,
  rackets: NOISE_WORDS,
  shushes: HUSH_WORDS,
  snaps: PHOTO_WORDS,
  hims: PUT_HIM_ON,
  bossOns: PUT_BOSS_ON,
  tops: FROM_THE_TOP,
} as const;
type Bank = keyof typeof BANK;
type Dealt<B extends Bank> = (typeof BANK)[B][number];
type Used = Record<Bank, string[]>;

/** Somebody who's got his name on the wall. He goes by his name, so a new phone doesn't lose him it. */
export interface Regular {
  name: string;
  /** Times he's gone home with Susan, and times he's won the bag. */
  home: number;
  bags: number;
}
/** Something she was told on another night, and who told her. It's only the label, so a phone can't make a lie up. */
export interface Note {
  label: string;
  who: string;
}

/** What a pub remembers from one night to the next. It's kept on the phones, never on the server. */
export interface Memory {
  years: number;
  nights: number;
  used: Partial<Used>;
  wall: Regular[];
  notes: Note[];
}
/** How many regulars there's room for, how much she takes from one night, and how much she keeps. */
const WALL = 24;
const TAKES = 7;
const KEEPS = 21;

/** The lies that still mean something a week later. */
const LASTING: ReadonlyMap<string, Lie> = new Map([LAST_TIME, ...ASKS, ...BARRY_ASKS, ...SHOUTS, ...WRONG].map((l) => [l.label, l]));

export interface State {
  v: 1;
  code: string;
  rng: number;
  phase: Phase;
  /** Goes up by one every time anything happens, so a tap that arrives late skips nothing. */
  at: number;
  /** When it last did, and when the clock runs out (null with no clock), in ms. */
  movedAt: number;
  deadline: number | null;
  /** How many games this room has started. */
  game: number;
  long: boolean;
  /** How long Barry's been out, and how many nights that's been played over. */
  years: number;
  nights: number;
  wall: Regular[];
  /** The old notebooks, the latest first. */
  notes: Note[];
  players: Player[];
  nextId: number;
  seats: PlayerId[];
  twist: TwistId | null;
  grass: PlayerId | null;
  reader: PlayerId | null;
  /** The call we're on, from 1, and how many there'll be. */
  call: number;
  calls: number;
  /** The one thing that goes wrong on each call after the first. */
  events: EventId[];
  /** The call she gets the old notebook out on, if she's got one. */
  digs: number;
  /** Everywhere she stops on the way, and how many of them she's been through. */
  steps: PlaceId[];
  closer: number;
  cover: string | null;
  told: Told[];
  caller: PlayerId | null;
  /** Whose phones rang out on this call, and whoever had the last one. */
  passed: PlayerId[];
  before: PlayerId | null;
  tip: { id: string; says: string; rule: string } | null;
  hello: string;
  beats: Beat[];
  beat: number;
  strikes: number;
  roared: boolean;
  /** The latest grassing, numbered so a phone can tell it's new. */
  claim: { no: number; by: PlayerId; on: PlayerId; time: number; backed: boolean } | null;
  votes: Record<PlayerId, boolean>;
  verdict: Verdict | null;
  /** What Barry's just said from the bar. */
  barry: BarryLine | null;
  turns: Turn[];
  turn: number;
  /** He's said his bit, and she's looking at her notes. */
  said: boolean;
  picks: Record<PlayerId, PlayerId>;
  ending: Ending | null;
  /** Whose phone does Barry and the bangs: null is the host's, whoever that is; NOBODY is silence. */
  speaker: PlayerId | typeof NOBODY | null;
  used: Used;
}

export type Action =
  | { t: 'join'; key: string; name: string }
  | { t: 'rename'; name: string }
  | { t: 'kick'; who: PlayerId }
  | { t: 'long'; on: boolean }
  | { t: 'start' }
  | { t: 'again' }
  /** "Read it", "Said it", "Hang up": whoever's on is done. */
  | { t: 'next'; at: number }
  | { t: 'answer'; at: number }
  /** That phone's rung long enough. */
  | { t: 'pass'; at: number }
  | { t: 'where'; cover: string }
  | { t: 'catch' }
  | { t: 'roar'; at: number }
  | { t: 'vote'; buy: boolean }
  | { t: 'pick'; who: PlayerId }
  /** This phone does Barry from now on, or it stops and nobody's makes a sound. */
  | { t: 'speaker'; on: boolean }
  /** The host: carry on without whoever we're waiting for. */
  | { t: 'force'; at: number };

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

const idOf = (item: unknown): string => {
  if (typeof item === 'string') return item;
  if (Array.isArray(item)) return String(item[0]);
  const { id, clip, label } = item as { id?: string; clip?: string; label?: string };
  return id ?? clip ?? label ?? '';
};

/** `n` from a bank that this pub hasn't seen. When too few are left it starts again, but not with the last one. */
function deal<B extends Bank>(s: State, bank: B, n = 1, fits: (item: Dealt<B>) => boolean = () => true): Dealt<B>[] {
  const all = (BANK[bank] as readonly Dealt<B>[]).filter(fits);
  let fresh = all.filter((i) => !s.used[bank].includes(idOf(i)));
  if (fresh.length < n) {
    const last = s.used[bank].slice(-1);
    fresh = all.filter((i) => !last.includes(idOf(i)));
    s.used[bank] = fresh.length < n ? [] : last;
    if (fresh.length < n) fresh = all;
  }
  const dealt = shuffle(s, fresh).slice(0, n);
  s.used[bank].push(...dealt.map(idOf));
  return dealt;
}

// ---- who's who

const player = (s: State, id: PlayerId): Player => s.players.find((p) => p.id === id) ?? refuse('Nobody by that name here.');
const nameOf = (s: State, id: PlayerId): string => player(s, id).name;
const coverOf = (s: State): Cover => COVERS.find((c) => c.id === s.cover)!;
const beatOf = (s: State): Beat | undefined => (s.phase === 'call' ? s.beats[s.beat] : undefined);
/** Everyone playing whose phone is on, or everyone if they've all gone dark. */
function awake(s: State, but: readonly (PlayerId | null)[] = []): PlayerId[] {
  const seats = s.seats.filter((id) => !but.includes(id));
  const on = seats.filter((id) => !player(s, id).away);
  return on.length > 0 ? on : seats;
}

/** The first player whose phone is on: he can start, kick and move things on. */
export const host = (s: State): PlayerId | null => (s.players.find((p) => !p.away) ?? s.players[0])?.id ?? null;
/** The one phone that plays the pub. The host's, if whoever took it on has gone to sleep. */
export function speaker(s: State): PlayerId | null {
  if (s.speaker === NOBODY) return null;
  return s.players.find((p) => p.id === s.speaker && !p.away)?.id ?? host(s);
}
/** Whoever Susan's talking to right now, if it's anybody. */
export function talker(s: State): PlayerId | null {
  if (s.phase === 'last' || s.phase === 'lineup') return s.turns[s.turn]?.who ?? null;
  const b = beatOf(s);
  if (!b) return null;
  if (b.t === 'ask' || b.t === 'check' || b.t === 'hand') return b.to;
  return b.t === 'where' || b.t === 'there' ? s.caller : null;
}
/** Whoever was talking to her last on this call: he's the one who can be caught. */
function suspect(s: State): PlayerId | null {
  if (s.phase === 'last') return s.turns[s.turn]!.who;
  if (s.phase !== 'call' && s.phase !== 'vote') return null;
  for (const b of s.beats.slice(0, s.beat + 1).reverse()) if (b.t === 'ask' || b.t === 'check') return b.to;
  return null;
}
/** Everyone who's been on the phone doesn't get a vote on how it went. */
function voters(s: State): PlayerId[] {
  const on = [s.caller, ...s.beats.flatMap((b) => (b.t === 'hand' ? [b.to] : []))];
  return s.seats.filter((id) => !on.includes(id));
}

const CALLS = { short: [6, 5, 5, 6, 7, 8], long: [9, 8, 10, 9, 10, 11] } as const;
/** Everybody gets a call, and a short night still has enough of them to go wrong. */
export const callsFor = (players: number, long: boolean): number => CALLS[long ? 'long' : 'short'][players - MIN_PLAYERS]!;
/** She's here if about half of them go badly. */
export function stepsFor(calls: number): PlaceId[] {
  const n = Math.min(5, Math.ceil(calls / 2));
  const all: Record<number, PlaceId[]> = { 2: ['coat', 'door'], 3: ['coat', 'car', 'door'], 4: ['coat', 'car', 'park', 'door'], 5: ['coat', 'car', 'lights', 'park', 'door'] };
  return all[n]!;
}

/** Who the game is waiting for, when that isn't a secret. */
export function waitingFor(s: State): PlayerId[] {
  switch (s.phase) {
    case 'brief':
      return s.reader ? [s.reader] : [];
    case 'vote':
      return voters(s).filter((id) => !(id in s.votes));
    case 'pick':
      return s.seats.filter((id) => !(id in s.picks));
    case 'last':
    case 'lineup':
    case 'call': {
      const on = talker(s);
      return on ? [on] : [];
    }
    default:
      return [];
  }
}

// ---- a room

/** The banks worth remembering from one night to the next. */
const KEPT: readonly Bank[] = ['covers', 'asks', 'alls', 'barrys', 'bosses', 'photos', 'hushes', 'roars', 'shouts', 'noises', 'tips', 'mouths', 'twists', 'stayed', 'taken', 'shrugs', 'written', 'bests', 'worsts', 'grassed', 'loyal', 'finally', 'tops'];
const whole = (x: unknown, from: number, to: number): number => (Number.isInteger(x) ? Math.min(to, Math.max(from, x as number)) : from);

/** What a phone says this pub remembers, believed only where it could be true. */
export function cleanMemory(raw: unknown): Memory {
  const m = (raw && typeof raw === 'object' ? raw : {}) as { years?: unknown; nights?: unknown; used?: Record<string, unknown>; wall?: unknown; notes?: unknown };
  const used: Partial<Used> = {};
  for (const bank of KEPT) {
    const said = m.used?.[bank];
    if (Array.isArray(said)) used[bank] = (BANK[bank] as readonly unknown[]).map(idOf).filter((id) => said.includes(id));
  }
  const rows = (x: unknown) => (Array.isArray(x) ? x : []).filter((r): r is Record<string, unknown> => r !== null && typeof r === 'object').slice(0, 100);
  const named = (x: unknown) => (typeof x === 'string' ? cleanName(x) : '');
  const wall = rows(m.wall).map((r): Regular => ({ name: named(r.name), home: whole(r.home, 0, 999), bags: whole(r.bags, 0, 999) }));
  const notes = rows(m.notes).map((r): Note => ({ label: String(r.label), who: named(r.who) }));
  return {
    years: whole(m.years, FIRST_YEAR, 999),
    nights: whole(m.nights, 0, 9999),
    used,
    wall: wall.filter((r, i) => r.name && r.home + r.bags > 0 && wall.findIndex((x) => same(x.name, r.name)) === i).slice(0, WALL),
    notes: notes.filter((n, i) => n.who && LASTING.has(n.label) && notes.findIndex((x) => x.label === n.label) === i).slice(0, KEEPS),
  };
}
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const memory = (s: State): Memory => ({ years: s.years, nights: s.nights, used: Object.fromEntries(KEPT.map((b) => [b, s.used[b]])), wall: s.wall, notes: s.notes });

export function newRoom(code: string, seed: number, now: number, remembered?: unknown): State {
  const { used, ...pub } = cleanMemory(remembered);
  return {
    v: 1,
    code,
    rng: seed | 0,
    at: 0,
    movedAt: now,
    deadline: null,
    game: 0,
    long: false,
    ...pub,
    players: [],
    nextId: 1,
    speaker: null,
    used: Object.fromEntries((Object.keys(BANK) as Bank[]).map((b) => [b, used[b] ?? []])) as Used,
    ...cleared(),
  };
}

/** Everything a game starts without. */
const cleared = () => ({
  phase: 'lobby' as Phase,
  seats: [] as PlayerId[],
  twist: null as TwistId | null,
  grass: null as PlayerId | null,
  reader: null as PlayerId | null,
  call: 0,
  calls: 0,
  events: [] as EventId[],
  digs: 0,
  steps: [] as PlaceId[],
  closer: 0,
  cover: null as string | null,
  told: [] as Told[],
  before: null as PlayerId | null,
  turns: [] as Turn[],
  turn: 0,
  said: false,
  picks: {},
  ending: null as Ending | null,
  ...hungUp(),
});

/** Everything a call starts without. */
const hungUp = () => ({
  caller: null as PlayerId | null,
  passed: [] as PlayerId[],
  tip: null as State['tip'],
  hello: '',
  beats: [] as Beat[],
  beat: 0,
  strikes: 0,
  roared: false,
  claim: null as State['claim'],
  votes: {},
  verdict: null as Verdict | null,
  barry: null as BarryLine | null,
});

const blank = () => ({ orc: '', tonight: 0, calls: 0, believed: 0, doubted: 0, caught: 0, catches: 0, roared: false, wolfUntil: 0 });

/** Who a phone's key belongs to. */
export const playerByKey = (s: State, key: string): Player | undefined => s.players.find((p) => p.key === key);

/** Whether the phone is there. It never moves the game on by itself: a locked phone isn't a vote. */
export function setAway(state: State, who: PlayerId, away: boolean): State {
  const s = structuredClone(state);
  const p = s.players.find((x) => x.id === who);
  if (p) p.away = away;
  return s;
}

// ---- moving the game

/** One action by one player (or null: a new phone joining). Throws `Refused` if it isn't allowed; `state` is never changed. */
export function act(state: State, who: PlayerId | null, action: Action, now: number): State {
  const s = structuredClone(state);
  if (action.t === 'join') {
    join(s, action.key, action.name);
    return s;
  }
  const me = player(s, who ?? '');
  const isHost = host(s) === me.id;
  const hostOnly = () => void (isHost || refuse('Only the host can do that.'));
  const during = (...phases: Phase[]) => void (phases.includes(s.phase) || refuse('Too late, that’s gone.'));
  const seat = () => void (s.seats.includes(me.id) || refuse('You’re in from the next game.'));

  switch (action.t) {
    case 'rename':
      during('lobby', 'paper');
      me.name = freeName(s, action.name, me.id);
      break;
    case 'kick':
      during('lobby');
      hostOnly();
      if (action.who === me.id) refuse('You can’t throw yourself out.');
      s.players = s.players.filter((p) => p.id !== action.who);
      break;
    case 'long':
      during('lobby', 'paper');
      hostOnly();
      s.long = action.on === true;
      break;
    case 'start':
    case 'again':
      during(action.t === 'start' ? 'lobby' : 'paper');
      hostOnly();
      start(s, now);
      break;
    case 'next': {
      // The moment he saw when he tapped: one that arrives late mustn't skip the next one.
      if (action.at !== s.at) return state;
      seat();
      const b = beatOf(s);
      if (s.phase === 'brief') void (me.id === s.reader || hostOnly());
      else if (s.phase === 'end') hostOnly();
      else if (s.phase === 'verdict') void (me.id === s.caller || refuse('It isn’t your phone.'));
      else if (s.phase === 'last' || s.phase === 'lineup' || b?.t === 'ask' || b?.t === 'check' || b?.t === 'hand' || b?.t === 'there') {
        if (me.id !== talker(s)) refuse('It isn’t you she’s talking to.');
        // At closing time she looks at her notes first, so there's time for somebody to grass.
        if (s.phase === 'last') {
          if (s.said) return state;
          s.said = true;
          s.deadline = Math.min(s.deadline!, now + MS.notes);
          break;
        }
      } else refuse('You’ll have to wait.');
      onwards(s, now);
      break;
    }
    case 'answer':
      if (action.at !== s.at) return state;
      during('ring');
      if (me.id !== s.caller) refuse('It isn’t your phone.');
      answer(s, now);
      break;
    case 'pass':
      if (action.at !== s.at) return state;
      during('ring');
      seat();
      if (now - s.movedAt < RING_OUT_MS) refuse('Give him a second.');
      ringOut(s, now);
      break;
    case 'where': {
      const b = beatOf(s);
      if (b?.t !== 'where') return state;
      if (me.id !== s.caller) refuse('It isn’t your phone.');
      if (!b.covers.includes(action.cover)) refuse('He’s not there.');
      settle(s, action.cover, now);
      break;
    }
    case 'catch':
      seat();
      grass(s, me, now);
      break;
    case 'roar': {
      const b = beatOf(s);
      seat();
      if (action.at !== s.at || (b?.t !== 'ask' && b?.t !== 'check')) refuse('Not now. Wait till she’s asked something.');
      if (me.id === b.to || me.id === s.caller) refuse('You’re the one on the phone.');
      if (me.roared) refuse('You’ve had yours tonight.');
      if (s.roared) refuse('Somebody’s already done it.');
      me.roared = s.roared = true;
      const lie = deal(s, 'roars')[0]!;
      // Whatever she'd asked is forgotten.
      s.beats.splice(s.beat, 1, { t: 'roar', by: me.id }, { t: 'ask', line: lie.ask, lie, mouth: null, to: b.to, as: b.as });
      go(s, now, MS.roar);
      break;
    }
    case 'vote':
      during('vote');
      seat();
      if (!voters(s).includes(me.id)) refuse('You were on the phone. You don’t get a vote.');
      s.votes[me.id] = action.buy === true;
      break;
    case 'pick':
      during('pick');
      seat();
      if (action.who === me.id) refuse('You can’t pick yourself.');
      if (!s.seats.includes(action.who)) refuse('He’s not in the line-up.');
      s.picks[me.id] = action.who;
      break;
    case 'speaker':
      if (action.on === true) s.speaker = me.id;
      else if (speaker(s) === me.id) s.speaker = NOBODY;
      break;
    case 'force':
      hostOnly();
      if (action.at !== s.at) return state;
      if (s.phase === 'lobby' || s.phase === 'paper') refuse('There’s nothing to move on.');
      onwards(s, now);
      break;
    default:
      refuse('No idea what you’re on about.');
  }
  // Votes end by themselves once everyone who's here has had one.
  if ((action.t === 'vote' || action.t === 'pick') && waitingFor(s).every((id) => player(s, id).away)) onwards(s, now);
  return s;
}

/** The clock. */
export function tick(state: State, now: number): State {
  if (state.deadline === null || now < state.deadline) return state;
  const s = structuredClone(state);
  onwards(s, now);
  return s;
}

/** Something's happened. */
function go(s: State, now: number, ms: number | null): void {
  s.at++;
  s.movedAt = now;
  s.deadline = ms === null ? null : now + ms;
}

/** On to whatever comes next: somebody's done, the clock's run out, or the host's had enough of waiting. */
function onwards(s: State, now: number): void {
  switch (s.phase) {
    case 'brief':
      return ring(s, now);
    case 'ring':
      return ringOut(s, now);
    case 'call':
      return beatOver(s, now);
    case 'vote':
      return judge(s, now);
    case 'verdict':
      if (s.closer >= s.steps.length) return door(s, now);
      return s.call >= s.calls ? lastOrders(s, now) : ring(s, now);
    case 'last':
      if (s.closer >= s.steps.length) return door(s, now);
      if (s.turn + 1 >= s.turns.length) return finish(s, now, null);
      s.turn++;
      s.said = false;
      s.claim = null;
      return go(s, now, MS.last);
    case 'door':
      return lineup(s, now);
    case 'lineup':
      if (s.turn + 1 >= s.turns.length) {
        s.phase = 'pick';
        return go(s, now, MS.pick);
      }
      s.turn++;
      return go(s, now, MS.lineup);
    case 'pick':
      return finish(s, now, mostBarry(s));
    case 'end':
      s.phase = 'paper';
      return go(s, now, null);
    default:
      return;
  }
}

function freeName(s: State, raw: string, me: PlayerId | null): string {
  const name = cleanName(String(raw ?? '')) || refuse('You need a name.');
  if (s.players.some((p) => p.id !== me && same(p.name, name))) refuse(`There’s already a ${name}. Be someone else.`);
  if (/^(barry|susan)$/i.test(name)) refuse(`There’s only one ${name}.`);
  return name;
}

function join(s: State, key: string, rawName: string): void {
  if (playerByKey(s, key)) return;
  if (s.players.length >= MAX_PLAYERS) refuse('The pub’s full.');
  s.players.push({ id: `p${s.nextId}`, key, name: freeName(s, rawName, null), away: false, playing: false, total: 0, ...blank() });
  s.nextId++;
}

/** A face each, and not the one he had last time. The drawn ones first. */
function dealFaces(s: State, had: string[]): string[] {
  const rest = content.cast.map((c) => c.id).filter((id) => !banks.FIRST_CAST.includes(id));
  const faces = [...banks.FIRST_CAST, ...shuffle(s, rest).slice(0, Math.max(0, had.length - banks.FIRST_CAST.length))];
  let dealt = shuffle(s, faces);
  for (let i = 0; i < 50 && had.some((face, seat) => face === dealt[seat]); i++) dealt = shuffle(s, faces);
  return dealt.slice(0, had.length);
}

function start(s: State, now: number): void {
  const here = s.players.filter((p) => !p.away);
  if (here.length < MIN_PLAYERS) refuse(`It takes ${MIN_PLAYERS} to hide a man.`);
  const n = here.length;
  const faces = dealFaces(s, here.map((p) => p.orc));
  for (const p of s.players) Object.assign(p, blank(), { playing: here.includes(p) });
  here.forEach((p, i) => (p.orc = faces[i]!));
  Object.assign(s, cleared(), { phase: 'brief', game: s.game + 1, seats: here.map((p) => p.id) });

  // The first night anybody plays is plain. After that there's always something.
  if (s.game > 1 || s.nights > 0) s.twist = deal(s, 'twists', 1, (t) => (t !== 'grass' || n >= 4) && (t !== 'old' || s.notes.length >= 5))[0]!;
  if (s.twist === 'grass') s.grass = pick(s, awake(s));
  s.reader = s.game === 1 ? host(s) : s.seats[s.game % n]!;
  s.calls = callsFor(n, s.long);
  s.steps = stepsFor(s.calls);
  s.closer = s.twist === 'early' ? 1 : 0;
  s.events = mishaps(s);
  // Early on, while there's still a night left to remind them of the last one.
  s.digs = chance(s, 0.5) ? 2 : 3;
  go(s, now, null);
}

/** Some twists start every call with the same thing going wrong. */
const EVERY_CALL: Partial<Record<TwistId, EventId>> = { drunk: 'barry', loud: 'all', noisy: 'noise' };

/** What goes wrong on each call after the first: never the same thing twice running. */
function mishaps(s: State): EventId[] {
  const n = s.calls - 1;
  const swaps: EventId[] = chance(s, 0.5) ? ['hand', 'boss'] : ['boss', 'hand'];
  if (s.twist === 'swap') return Array.from({ length: n }, (_, i) => swaps[i % 2]!);
  const all = (['noise', 'barry', 'all', 'hand', 'boss', 'hush', 'photo'] as const).filter((e) => e !== (s.twist && EVERY_CALL[s.twist]));
  // Putting Barry on and putting the dentist on are the same trick.
  const alike = (a: EventId, b: EventId) => a === b || (swaps.includes(a) && swaps.includes(b));
  let out: EventId[] = [];
  do out = [...shuffle(s, all), ...shuffle(s, all)];
  while (out.some((e, i) => i > 0 && alike(e, out[i - 1]!)));
  return out.slice(0, n);
}

// ---- a call

function ring(s: State, now: number): void {
  Object.assign(s, hungUp());
  s.call++;
  s.phase = 'ring';
  s.barry = deal(s, 'rings')[0]!;
  ringing(s, now);
}

function ringOut(s: State, now: number): void {
  s.passed.push(s.caller!);
  ringing(s, now);
}

/** Everybody gets a call before anybody gets two. After that it's whoever's got the fewest scratchings. */
function ringing(s: State, now: number): void {
  let pool = awake(s, s.passed);
  if (pool.length === 0) {
    s.passed = [];
    pool = awake(s);
  }
  if (pool.length > 1) pool = pool.filter((id) => id !== s.before);
  const fewest = Math.min(...pool.map((id) => player(s, id).calls));
  pool = pool.filter((id) => player(s, id).calls === fewest);
  if (fewest > 0) {
    const poorest = Math.min(...pool.map((id) => player(s, id).tonight));
    pool = pool.filter((id) => player(s, id).tonight === poorest);
  }
  s.caller = pick(s, pool);
  s.tip = s.call === 1 ? null : advice(s);
  go(s, now, null);
}

/** Barry's advice. Nothing that needs a mate on a call where somebody else is about to be put on. */
function advice(s: State): State['tip'] {
  const event = s.events[s.call - 2];
  const alone = event === 'hand' || event === 'boss';
  const tip = deal(s, 'tips', 1, (t) => !(alone && /\{mate\}/.test(t.says + t.rule)) && !(s.twist === 'duke' && t.id === 'posh') && !(s.twist === 'headache' && t.id === 'whisper'))[0]!;
  const mate = nameOf(s, pick(s, awake(s, [s.caller])));
  return { id: tip.id, says: tip.says.replaceAll('{mate}', mate), rule: tip.rule.replaceAll('{mate}', mate) };
}

function answer(s: State, now: number): void {
  player(s, s.caller!).calls++;
  s.before = s.caller;
  s.phase = 'call';
  s.beat = 0;
  if (s.call === 1) {
    s.hello = FIRST_WORDS;
    s.beats = [{ t: 'where', covers: shuffle(s, freshCovers(s)).slice(0, 3).map((c) => c.id) }];
  } else {
    s.hello = deal(s, 'openers')[0]!;
    const opens = s.twist && EVERY_CALL[s.twist];
    const goes = s.events[s.call - 2]!;
    const middle = mishap(s, goes);
    const on = goes === 'hand' ? (middle[0] as Extract<Beat, { t: 'hand' }>) : { to: s.caller!, as: null };
    const first = opens ? mishap(s, opens) : [((s.twist === 'old' || s.call === s.digs) && dig(s)) || ask(s, question(s))];
    s.beats = [...first, ...middle, ...checks(s, s.twist === 'notes' ? 2 : 1, on)];
  }
  go(s, now, lasts(s));
}

/** Only the one that's picked counts as used, so the other two can come round again. */
function freshCovers(s: State): readonly Cover[] {
  const fresh = COVERS.filter((c) => !s.used.covers.includes(c.id));
  if (fresh.length >= 3) return fresh;
  s.used.covers = [];
  return COVERS;
}

/** That's where he is, then. */
function settle(s: State, cover: string, now: number): void {
  s.cover = cover;
  s.used.covers.push(cover);
  s.told.push({ label: 'Where he was', ask: 'Where’s Barry?', told: 'where he was', by: s.caller!, as: null, call: 1, checked: 0 });
  s.beats = [s.beats[0]!, { t: 'there' }, ...mishap(s, (s.twist && EVERY_CALL[s.twist]) || 'noise'), ask(s, question(s))];
  s.beat = 1;
  go(s, now, lasts(s));
}

/** Something about where he's meant to be, or just something. */
function question(s: State): Lie {
  const here = coverOf(s).asks.filter((a) => !s.told.some((t) => t.label === a.label));
  if (here.length > 0 && (s.call === 1 || chance(s, 0.5))) return pick(s, here);
  return deal(s, 'asks')[0]!;
}

/** Something from an old notebook, and not something he told her himself. What he says now is true tonight as well. */
function dig(s: State): Beat | null {
  const i = s.notes.findIndex((n) => !same(n.who, nameOf(s, s.caller!)) && !s.told.some((t) => t.label === n.label));
  if (i < 0) return null;
  const { label, who } = s.notes.splice(i, 1)[0]!;
  const lie = LASTING.get(label)!;
  return { t: 'ask', line: deal(s, 'olds')[0]!.replaceAll('{who}', who).replaceAll('{told}', lie.told), lie, mouth: mouth(s, 1), to: s.caller!, as: null, old: true };
}

const mouth = (s: State, p: number): Mouth | null => (chance(s, p) ? deal(s, 'mouths')[0]! : null);
const ask = (s: State, lie: Lie, line = lie.ask, to = s.caller!, as: string | null = null): Beat => ({ t: 'ask', line, lie, mouth: mouth(s, 0.5), to, as });

/** One thing going wrong, and her asking about it. */
function mishap(s: State, event: EventId): Beat[] {
  const others = awake(s, [s.caller]);
  switch (event) {
    case 'noise': {
      const cover = coverOf(s);
      const makers = shuffle(s, others);
      const wrong = deal(s, 'noises', s.twist === 'noisy' && makers.length > 2 ? 2 : 1, (w) => !w.fits?.includes(cover.id));
      const right = shuffle(s, cover.noises);
      const cards = Object.fromEntries(makers.map((id, i) => [id, wrong[i]?.card ?? right[(i - wrong.length) % right.length]!]));
      return [{ t: 'noise', line: deal(s, 'rackets')[0]!, cards }, ...wrong.map((w) => ask(s, w))];
    }
    case 'barry': {
      const shout = deal(s, 'shouts')[0]!;
      return [{ t: 'barry', clip: shout.clip, line: shout.line, by: pick(s, others) }, ask(s, shout)];
    }
    case 'all': {
      const lie = deal(s, 'alls')[0]!;
      return [{ t: 'all', line: lie.ask }, ask(s, lie, deal(s, 'afters')[0]!)];
    }
    case 'hand': {
      const to = pick(s, others);
      const lie = deal(s, 'barrys')[0]!;
      return [{ t: 'hand', line: deal(s, 'hims')[0]!, to, as: 'Barry' }, ask(s, lie, lie.ask, to, 'Barry')];
    }
    case 'boss': {
      const to = pick(s, others);
      const { boss } = coverOf(s);
      const lie = deal(s, 'bosses')[0]!;
      return [{ t: 'hand', line: deal(s, 'bossOns')[0]!.replaceAll('{boss}', boss), to, as: boss }, ask(s, lie, lie.ask, to, boss)];
    }
    case 'hush': {
      const g = deal(s, 'hushes')[0]!;
      return [{ t: 'hush', line: deal(s, 'shushes')[0]! }, { t: 'gaffe', by: pick(s, awake(s)), clip: g.clip, spelt: g.spelt }, ask(s, g)];
    }
    case 'photo': {
      const about = pick(s, others);
      const { label, ask: line, told } = deal(s, 'photos')[0]!;
      const fill = (x: string) => x.replaceAll('{who}', nameOf(s, about));
      return [{ t: 'photo', line: deal(s, 'snaps')[0]! }, ask(s, { label: fill(label), ask: fill(line), told: fill(told), about })];
    }
  }
}

const capital = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** Everything she's been told but where he is, which is written along the top of everybody's phone. */
const known = (s: State): number[] => s.told.map((_, i) => i).slice(1);

/** How daft it'd be to ask him about this one: he told her it himself, or it's about him. */
const daft = (t: Told, id: PlayerId): number => (t.by === id ? 2 : t.about === id ? 1 : 0);
/** Takes the first of the least daft out of the pile. */
function least<T>(from: T[], score: (x: T) => number): T {
  const scores = from.map(score);
  return from.splice(scores.indexOf(Math.min(...scores)), 1)[0]!;
}

/** Things somebody else has told her, whichever she's asked about least. */
function checks(s: State, n: number, on: { to: PlayerId; as: string | null }): Beat[] {
  const from = shuffle(s, known(s)).filter((i) => daft(s.told[i]!, on.to) === 0);
  from.sort((a, b) => s.told[a]!.checked - s.told[b]!.checked);
  return from.slice(0, n).map((of): Beat => {
    const t = s.told[of]!;
    t.checked++;
    return { t: 'check', line: again(s, t, on.as), of, mouth: mouth(s, 1), to: on.to, as: on.as };
  });
}

/** How she asks for something she's already been told. */
function again(s: State, t: Told, as: string | null): string {
  const line = deal(s, as === 'Barry' ? 'knows' : t.as === 'Barry' ? 'saids' : 'checks')[0]!;
  return capital(line.replaceAll('{who}', t.as ?? nameOf(s, t.by)).replaceAll('{told}', t.told));
}

/** How long this bit of the call gets. */
function lasts(s: State): number {
  const b = s.beats[s.beat]!;
  if (b.t === 'hush') return HUSH_MS[0] + random(s) * (HUSH_MS[1] - HUSH_MS[0]);
  if (b.t === 'ask' || b.t === 'check') return s.twist === 'hurry' ? MS.ask / 2 : MS.ask;
  return MS[b.t];
}

function beatOver(s: State, now: number): void {
  const b = s.beats[s.beat]!;
  // He never said, so Barry's wherever's first on the list.
  if (b.t === 'where') return settle(s, b.covers[0]!, now);
  if (b.t === 'ask') s.told.push({ ...plain(b.lie), by: b.to, as: b.as, call: s.call, checked: 0 });
  s.beat++;
  if (s.beat < s.beats.length) return go(s, now, lasts(s));
  s.phase = 'vote';
  go(s, now, MS.vote);
}
const plain = ({ label, ask, told, thing, about }: Lie): Lie => ({ label, ask, told, ...(thing ? { thing } : {}), ...(about ? { about } : {}) });

/** Somebody says he's broken Barry's rule, or changed the story. It takes two of them. */
function grass(s: State, me: Player, now: number): void {
  const on = suspect(s) ?? refuse('Nobody’s said anything yet.');
  if (me.id === on || (s.phase !== 'last' && me.id === s.caller)) refuse('You can’t grass on yourself.');
  const c = s.claim;
  if (c && !c.backed && c.on === on && now - c.time < BACK_MS) {
    if (c.by === me.id) refuse('Somebody else has to say so too.');
    return caught(s, c, now);
  }
  if (now < me.wolfUntil) refuse('Nobody believed you last time. Give it a second.');
  if (s.phase === 'last' ? s.turns[s.turn]!.slipped !== null : s.strikes >= MAX_STRIKES) refuse('He’s been caught. Leave him alone.');
  if (c?.backed && now - c.time < CAUGHT_GAP_MS) refuse('He’s only just been caught. Give him a second.');
  s.claim = { no: (c?.no ?? 0) + 1, by: me.id, on, time: now, backed: false };
  me.wolfUntil = now + WOLF_MS;
  // With nobody else awake to ask, his word will have to do.
  const backers = s.seats.filter((id) => id !== me.id && id !== on && (s.phase === 'last' || id !== s.caller) && !player(s, id).away);
  if (backers.length === 0) caught(s, s.claim, now);
}

function caught(s: State, c: NonNullable<State['claim']>, now: number): void {
  c.backed = true;
  c.time = now;
  const by = player(s, c.by);
  by.wolfUntil = 0;
  by.catches++;
  by.tonight++;
  player(s, c.on).caught++;
  if (s.phase !== 'last') s.strikes++;
  else {
    s.turns[s.turn]!.slipped = nearer(s);
    s.said = true;
    s.deadline = now + MS.notes;
  }
}

/** One step nearer the door, and what she says from there. */
function nearer(s: State): string {
  s.closer++;
  return pick(s, PLACES[s.steps[Math.min(s.closer, s.steps.length) - 1]!].says);
}

function judge(s: State, now: number): void {
  const all = voters(s);
  const yes = all.filter((id) => s.votes[id] === true);
  const no = all.filter((id) => s.votes[id] === false);
  const bought = yes.length >= no.length + s.strikes;
  const caller = player(s, s.caller!);
  caller.tonight += yes.length;
  caller.believed += yes.length;
  caller.doubted += no.length + s.strikes;
  for (const id of bought ? yes : no) player(s, id).tonight++;
  if (bought) for (const b of s.beats) if (b.t === 'hand') player(s, b.to).tonight++;
  s.verdict = { bought, line: deal(s, bought ? 'bought' : 'doubted')[0]!, place: bought ? null : nearer(s), yes, no, strikes: s.strikes };
  s.barry = s.closer >= s.steps.length ? null : deal(s, bought ? 'cheers' : 'winces')[0]!;
  s.phase = 'verdict';
  go(s, now, MS.verdict);
}

// ---- closing time

/** The whole story again, in order, a bit each: never the bit you told her yourself. Every bit they get wrong is one
    step closer, and however well tonight's gone, she's never more than two away. */
function lastOrders(s: State, now: number): void {
  const n = Math.min(s.told.length, Math.max(s.seats.length, 6));
  const rest = shuffle(s, known(s)).slice(0, n - 1);
  const order = [0, ...rest.sort((a, b) => a - b)];
  s.turns = goes(s, order, (t, i) => (i === 0 ? deal(s, 'tops')[0]! : `And ${t.told}?`));
  s.turn = 0;
  s.claim = null;
  s.hello = '';
  while (s.closer < s.steps.length - 2) s.hello = nearer(s);
  s.phase = 'last';
  go(s, now, MS.last);
}

/** Round the table, a lie each, and nobody gets his own, or one about himself, if there's anybody else. */
function goes(s: State, lies: readonly number[], line: (t: Told, i: number) => string): Turn[] {
  const queue = shuffle(s, awake(s));
  return lies.map((of, i) => {
    const t = s.told[of]!;
    const who = least(queue, (id) => daft(t, id));
    queue.push(who);
    return { who, of, line: line(t, i), slipped: null };
  });
}

/** She's here. */
function door(s: State, now: number): void {
  s.phase = 'door';
  s.claim = null;
  s.barry = HANDBRAKE;
  go(s, now, MS.door);
}

/** Everyone's Barry, and she's got a question for each of them. */
function lineup(s: State, now: number): void {
  const lines = shuffle(s, LINE_UP);
  let left: number[] = [];
  s.turns = shuffle(s, awake(s)).map((who, i) => {
    if (left.length === 0) left = shuffle(s, known(s));
    const of = least(left, (x) => daft(s.told[x]!, who));
    return { who, of, line: lines[i % lines.length]!.replaceAll('{told}', s.told[of]!.told), slipped: null };
  });
  s.turn = 0;
  s.barry = null;
  s.phase = 'lineup';
  go(s, now, MS.lineup);
}

function mostBarry(s: State): PlayerId {
  const votes = s.seats.map((id) => Object.values(s.picks).filter((on) => on === id).length);
  const most = Math.max(...votes);
  return pick(s, s.seats.filter((_, i) => votes[i] === most));
}

// ---- the end

/** "Once", "twice", "3 times". */
export const times = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
export const yearLine = (years: number): string => YEARS[Math.min(Math.max(0, years - FIRST_YEAR), YEARS.length - 1)]!;

function finish(s: State, now: number, taken: PlayerId | null): void {
  const stayed = taken === null;
  const picks = Object.entries(s.picks).map(([who, on]) => ({ who, on }));
  for (const p of picks) player(s, p.on).tonight++;
  if (s.grass && !stayed) player(s, s.grass).tonight += GRASS_PAY;
  if (stayed) s.years++;
  s.nights++;
  s.notes = notesFrom(s);
  const score = s.seats.map((id) => {
    const p = player(s, id);
    p.total += p.tonight;
    return { who: id, now: p.tonight, total: p.total };
  });
  score.sort((a, b) => b.now - a.now || b.total - a.total);
  for (const row of score) if (row.now > 0 && row.now === score[0]!.now) regular(s, row.who).bags++;
  const times = taken ? ++regular(s, taken).home : 0;
  // When the wall's full, whoever's done least comes off it.
  s.wall = [...s.wall].sort((a, b) => b.home + b.bags - a.home - a.bags).slice(0, WALL);
  s.ending = { stayed, taken, times, picks, grass: s.grass, year: yearLine(s.years), score, paper: paper(s, taken, times) };
  s.barry = stayed ? ONE_MORE_YEAR : HAS_SHE_GONE;
  s.phase = 'end';
  go(s, now, null);
}

/** His name on the wall. If it isn't up there, it is now. */
function regular(s: State, id: PlayerId): Regular {
  const name = nameOf(s, id);
  const up = s.wall.find((r) => same(r.name, name));
  if (up) return up;
  const r: Regular = { name, home: 0, bags: 0 };
  s.wall.push(r);
  return r;
}

/** What she keeps from tonight, on top of what she's kept already. */
function notesFrom(s: State): Note[] {
  const [where, ...rest] = s.told;
  const tonight = shuffle(s, rest.filter((t) => LASTING.has(t.label))).slice(0, TAKES - 1);
  const fresh = [{ label: LAST_TIME.label, who: nameOf(s, where!.by) }, ...tonight.filter((t) => t.label !== LAST_TIME.label).map((t): Note => ({ label: t.label, who: nameOf(s, t.by) }))];
  return [...fresh, ...s.notes.filter((n) => !fresh.some((f) => f.label === n.label))].slice(0, KEEPS);
}

/** The Herald, a piece each to read out. */
function paper(s: State, taken: PlayerId | null, home: number): PaperPiece[] {
  const at = coverOf(s).at.charAt(0).toLowerCase() + coverOf(s).at.slice(1);
  const fill = (x: string, who = taken) => x.replaceAll('{years}', String(s.years)).replaceAll('{at}', at).replaceAll('{who}', who ? nameOf(s, who) : '');
  const pieces: Omit<PaperPiece, 'reader'>[] = [];

  const lead = deal(s, taken ? 'taken' : 'stayed')[0]!;
  pieces.push({ title: fill(lead.headline), text: [fill(lead.text)] });
  if (home > 1) pieces[0]!.text.push(TAKEN_AGAIN[Math.min(home, TAKEN_AGAIN.length + 1) - 2]!.replaceAll('{times}', times(home)));

  const things = [...new Set(s.told.flatMap((t) => (t.thing ? [t.thing] : [])))].slice(-4);
  const story = [`According to the Leavers Arms, Barry was ${at} the whole night${things.length > 0 ? `. There was also ${list(things)}` : ''}.`];
  // Who was who. Some of them were two people.
  const was = new Map<PlayerId, Set<string>>();
  for (const { by, as } of s.told) if (as) was.set(by, (was.get(by) ?? new Set()).add(as));
  const roles = [...was].slice(-3).map(([id, parts]) => `${nameOf(s, id)} was ${list([...parts])}`);
  const listed = roles.map((r, i) => (i === 0 ? r : i === roles.length - 1 ? `, and ${r}` : `, ${r}`)).join('');
  if (listed) story.push(`At various points ${listed}. ${deal(s, 'shrugs')[0]}`);
  story.push(deal(s, 'written')[0]!);
  pieces.push({ title: 'What Susan was told', text: story });

  const liars = s.seats.map((id) => player(s, id)).filter((p) => p.calls > 0);
  const trust = (p: Player) => (p.believed + 1) / (p.believed + p.doubted + 2);
  const by = shuffle(s, liars).sort((a, b) => trust(b) - trust(a));
  const best = by[0];
  const worst = by.at(-1);
  if (best) {
    const text = [fill(deal(s, 'bests')[0]!, best.id)];
    if (worst && worst !== best && trust(worst) < trust(best)) text.push(fill(deal(s, 'worsts')[0]!, worst.id));
    pieces.push({ title: 'Liar of the year', text });
  }

  const most = Math.max(...s.seats.map((id) => player(s, id).catches));
  const grasses = s.seats.filter((id) => player(s, id).catches === most);
  const order = most === 0 ? [deal(s, 'loyal')[0]!] : [fill(deal(s, 'grassed')[0]!, pick(s, grasses)).replaceAll('{times}', times(most))];
  if (s.grass) {
    const paid = !taken
      ? 'He isn’t. She’d like her money back.'
      : taken === s.grass
        ? `She gave him ${GRASS_PAY} pork scratchings for it. Then she took him home as well.`
        : `He was paid ${GRASS_PAY} pork scratchings for it, and he’s eaten them.`;
    order.push(`And ${nameOf(s, s.grass)} had promised Susan that Barry’d be home tonight. ${paid}`);
  }
  pieces.push({ title: 'Grass of the night', text: order });

  const last = deal(s, 'finally')[0]!;
  pieces.push({ title: last.title, text: [fill(last.text)] });

  return pieces.map((p, i) => ({ ...p, reader: s.seats[(i + s.game) % s.seats.length]! }));
}

// ---- what one phone may see

export interface SeatView {
  id: PlayerId;
  name: string;
  orc: string;
  away: boolean;
  playing: boolean;
  tonight: number;
  total: number;
}

export type BeatView =
  /** The three to choose from are only on the phone that's got to choose. */
  | { t: 'where'; covers: { id: string; at: string; orcs: string }[] | null }
  | { t: 'there' }
  | { t: 'ask'; line: string; mouth: Mouth | null; old: boolean }
  /** `by` is whoever told her the first time. */
  | { t: 'check'; line: string; label: string; by: PlayerId; mouth: Mouth | null }
  /** Only ever your own. */
  | { t: 'noise'; line: string; card: string | null }
  | { t: 'barry'; clip: string; line: string; by: PlayerId }
  | { t: 'all'; line: string }
  | { t: 'hand'; line: string; to: PlayerId; as: string }
  | { t: 'hush'; line: string }
  | { t: 'gaffe'; by: PlayerId; clip: string; spelt: string }
  | { t: 'photo'; line: string }
  | { t: 'roar'; by: PlayerId };

export interface View {
  code: string;
  phase: Phase;
  at: number;
  movedAt: number;
  deadline: number | null;
  game: number;
  long: boolean;
  me: PlayerId;
  host: PlayerId | null;
  /** Whose phone does Barry and the bangs; null if every phone's silent. */
  speaker: PlayerId | null;
  players: SeatView[];
  seats: PlayerId[];
  waiting: PlayerId[];
  years: number;
  nights: number;
  /** What another year's done to him, so far. */
  year: string;
  twist: { title: string; text: string; house?: string } | null;
  reader: PlayerId | null;
  /** What the reader reads out. Only for a room's first game. */
  brief: string[] | null;
  /** You're the grass. */
  grass: boolean;
  call: number;
  calls: number;
  steps: PlaceId[];
  closer: number;
  cover: { at: string; orcs: string } | null;
  /** Whose phone it is. While it's only ringing, nobody's told but him. */
  caller: PlayerId | null;
  /** Yours has rung long enough that the others can give up on you. */
  tip: { says: string; rule: string } | null;
  hello: string | null;
  beat: BeatView | null;
  /** Who's answering her, and who he's pretending to be. */
  talker: PlayerId | null;
  as: string | null;
  strikes: number;
  claim: { no: number; by: PlayerId; on: PlayerId; time: number; backed: boolean } | null;
  /** You could shout his name. */
  canRoar: boolean;
  /** You get a say in whether she bought it, and what you've said. */
  voter: boolean;
  vote: boolean | null;
  verdict: Verdict | null;
  barry: BarryLine | null;
  turn: { no: number; of: number; who: PlayerId; line: string; label: string; by: PlayerId; said: boolean; slipped: string | null } | null;
  pick: PlayerId | null;
  ending: Ending | null;
  /** For this phone to keep until next time. */
  memory: Memory | null;
}

function beatView(s: State, me: PlayerId): BeatView | null {
  const b = beatOf(s);
  if (!b) return null;
  switch (b.t) {
    case 'where':
      return { t: 'where', covers: me === s.caller ? b.covers.map((id) => COVERS.find((c) => c.id === id)!).map(({ id, at, orcs }) => ({ id, at, orcs })) : null };
    case 'ask':
      return { t: 'ask', line: b.line, mouth: b.mouth, old: b.old === true };
    case 'check':
      return { t: 'check', line: b.line, label: s.told[b.of]!.label, by: s.told[b.of]!.by, mouth: b.mouth };
    case 'noise':
      return { t: 'noise', line: b.line, card: b.cards[me] ?? null };
    default:
      return b;
  }
}

export function view(s: State, me: PlayerId): View {
  player(s, me);
  const seat = s.seats.includes(me);
  const beat = beatOf(s);
  const calling = s.phase === 'call' || s.phase === 'vote' || s.phase === 'verdict';
  const turn = s.phase === 'last' || s.phase === 'lineup' ? s.turns[s.turn] : undefined;
  const { house, ...twist } = s.twist ? TWISTS[s.twist] : { title: '', text: '', house: undefined };
  const cover = s.cover ? coverOf(s) : null;
  const quiet = s.phase === 'lobby' || s.phase === 'end' || s.phase === 'paper';
  return {
    code: s.code,
    phase: s.phase,
    at: s.at,
    movedAt: s.movedAt,
    // Nobody's told how long the silence lasts.
    deadline: beat?.t === 'hush' ? null : s.deadline,
    game: s.game,
    long: s.long,
    me,
    host: host(s),
    speaker: speaker(s),
    players: s.players.map(({ id, name, orc, away, playing, tonight, total }) => ({ id, name, orc, away, playing, tonight, total })),
    seats: s.seats,
    waiting: waitingFor(s),
    years: s.years,
    nights: s.nights,
    year: yearLine(s.years),
    twist: s.twist ? { ...twist, ...(house ? { house } : {}) } : null,
    reader: s.reader,
    // There might be somebody new in, but the rest of them know they're orcs.
    brief: s.phase === 'brief' && s.game === 1 ? BRIEF.slice(0, s.nights > 0 ? -1 : undefined).map((l) => l.replaceAll('{years}', String(s.years))) : null,
    grass: s.grass === me,
    call: s.call,
    calls: s.calls,
    steps: s.steps,
    closer: s.closer,
    cover: cover && { at: cover.at, orcs: cover.orcs },
    caller: calling || (s.phase === 'ring' && s.caller === me) ? s.caller : null,
    tip: s.tip && (calling || (s.phase === 'ring' && s.caller === me)) ? { says: s.tip.says, rule: s.tip.rule } : null,
    hello: (s.phase === 'call' && s.beat === 0) || (s.phase === 'last' && s.turn === 0) ? s.hello || null : null,
    beat: beatView(s, me),
    talker: talker(s),
    as: beat && 'as' in beat ? beat.as : null,
    strikes: s.strikes,
    claim: s.claim,
    canRoar: seat && (beat?.t === 'ask' || beat?.t === 'check') && me !== beat.to && me !== s.caller && !s.roared && !player(s, me).roared,
    voter: s.phase === 'vote' && voters(s).includes(me),
    vote: s.phase === 'vote' ? (s.votes[me] ?? null) : null,
    verdict: s.phase === 'verdict' ? s.verdict : null,
    barry: s.barry,
    turn: turn
      ? {
          no: s.turn + 1,
          of: s.turns.length,
          who: turn.who,
          line: turn.line,
          label: s.told[turn.of]!.label,
          by: s.told[turn.of]!.by,
          said: s.said,
          slipped: turn.slipped,
        }
      : null,
    pick: s.phase === 'pick' ? (s.picks[me] ?? null) : null,
    ending: s.phase === 'end' || s.phase === 'paper' ? s.ending : null,
    memory: quiet ? memory(s) : null,
  };
}
