// Who's Got the Goose? (#95): the whole game as one plain, serialisable state and one function that moves it,
// the same way as Moat Means Moat. The room's Durable Object owns the state, runs every action through `act`
// and sends each phone its own `view`: nobody's card, and nobody's secret, ever leaves the server for a phone
// that shouldn't see it.
//
// Everybody holds one card, and one of them's the goose. On your turn you draw another, play one of the two
// face up and do what it says. At a moment only the server knows, the bell goes and everyone points. A right
// pick's a turnip, and the goose gets one for every mate he fooled.
import { content } from '@orc/content';
import { banks, cleanName, NOBODY, orcName } from '@orc/party';

/** With three, there's nowhere to hide it: simulated, nearly nine picks in ten were right. */
export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 8;

export type CardId = 'listen' | 'peek' | 'swap' | 'pass' | 'goose';
export type Playable = Exclude<CardId, 'goose'>;
/** How often each is drawn, out of 20. More to hear and it's solved too soon; more swaps and it's a guess. */
const DRAWN: Record<Playable, number> = { listen: 6, peek: 3, swap: 7, pass: 4 };
/** How many players each card's played on. */
export const TARGETS: Record<Playable, number> = { listen: 2, peek: 1, swap: 1, pass: 0 };
/** The bell goes after this many turns each, somewhere in between. */
export const BELL = { least: 2, most: 3 } as const;
/** Turnips to win: four rounds or so, whatever the table. A bigger one hands out more of them a round. */
export const turnipsToWin = (players: number): number => (players <= 5 ? 5 : 7);

export type PlayerId = string;

export type Phase =
  /** Joining, and sitting in the right order. */
  | 'lobby'
  /** Somebody's turn. */
  | 'turn'
  /** Everyone secretly points. */
  | 'bell'
  /** Who had it, and who knew. */
  | 'told'
  /** Somebody's won, and somebody's wet. */
  | 'over';

export interface Player {
  id: PlayerId;
  /** The phone's secret, so it can come back. Never in a view. */
  key: string;
  name: string;
  away: boolean;
  orc: string;
  turnips: number;
  /** An orc making up the numbers (./orcs.ts). He's got no phone, so he's never away. */
  standIn: boolean;
}

/** What's happened, with everything only the server knows about it. */
export type Move = { no: number; by: PlayerId; /** His time ran out, so it was played for him. */ late?: true } & (
  | { card: 'listen'; on: PlayerId[]; honk: boolean }
  | { card: 'peek'; on: PlayerId[]; saw: CardId }
  | { card: 'swap'; on: PlayerId[]; gave: CardId; got: CardId }
  /** Everybody's card from just before it. */
  | { card: 'pass'; on: PlayerId[]; held: Record<PlayerId, CardId> }
);

export interface State {
  v: 1;
  code: string;
  rng: number;
  phase: Phase;
  /** Goes up whenever the game moves on, so a late tap can't land on the next thing. */
  at: number;
  /** The round we're on, from 1. */
  round: number;
  /** In the order they're sat. Cards are passed down the list, and the last passes to the first. */
  players: Player[];
  nextId: number;
  /** Who's in this round, in the same order. */
  seats: PlayerId[];
  /** Whose turn it is, as a seat. */
  turn: number;
  hands: Record<PlayerId, CardId>;
  /** The other card, in the hand of whoever's turn it is. */
  drawn: Playable | null;
  moves: Move[];
  /** The bell goes after this many moves. Never in a view. */
  bellAfter: number;
  /** When whoever's go it is runs out of time, and which `at` that's for (./clock.ts). Null if nobody's being timed. */
  clock: { at: number; ends: number } | null;
  picks: Record<PlayerId, PlayerId>;
  /** Turnips won this round, once it's told. */
  won: Record<PlayerId, number>;
  /** Whose phone makes the noises: null is the host's, whoever that is; NOBODY is silence. */
  speaker: PlayerId | typeof NOBODY | null;
}

export type Action =
  | { t: 'join'; key: string; name: string }
  | { t: 'kick'; who: PlayerId }
  /** The host: he's sat one place nearer the top. */
  | { t: 'earlier'; who: PlayerId }
  /** The host: an orc sits down, because there aren't enough of you. */
  | { t: 'stand-in' }
  | { t: 'start' }
  | { t: 'play'; at: number; card: Playable; on: PlayerId[] }
  | { t: 'point'; at: number; who: PlayerId }
  /** The host: another round, or whoever's won. */
  | { t: 'next'; at: number }
  /** The host: carry on without whoever we're waiting for. */
  | { t: 'force'; at: number }
  /** This phone makes the noises from now on, or it stops and nobody's does. */
  | { t: 'speaker'; on: boolean };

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
const below = (s: State, n: number) => Math.floor(random(s) * n);
const pick = <T>(s: State, items: readonly T[]): T => items[below(s, items.length)]!;

/** A card, but never the one he's got: there's always a choice, unless he's got the goose. */
function draw(s: State, held: CardId | null): Playable {
  const pack = (Object.keys(DRAWN) as Playable[]).filter((c) => c !== held).flatMap((c) => Array<Playable>(DRAWN[c]).fill(c));
  return pick(s, pack);
}

// ---- who's who

const player = (s: State, id: PlayerId): Player => s.players.find((p) => p.id === id) ?? refuse('Nobody by that name here.');
export const playerByKey = (s: State, key: string): Player | undefined => s.players.find((p) => p.key === key && !p.standIn);
/** The first player whose phone is on: he can start, kick and move things on. Never an orc. */
export const host = (s: State): PlayerId | null => {
  const inOrder = s.players.filter((p) => !p.standIn).sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
  return (inOrder.find((p) => !p.away) ?? inOrder[0])?.id ?? null;
};
/** The one phone that makes the noises. The host's, if whoever took it on has gone to sleep. */
export function speaker(s: State): PlayerId | null {
  if (s.speaker === NOBODY) return null;
  return s.players.find((p) => p.id === s.speaker && !p.away && !p.standIn)?.id ?? host(s);
}
export const holder = (s: State): PlayerId | null => s.seats.find((id) => s.hands[id] === 'goose') ?? null;

/** Who the game is waiting for. */
export function waitingFor(s: State): PlayerId[] {
  if (s.phase === 'turn') return [s.seats[s.turn]!];
  if (s.phase === 'bell') return s.seats.filter((id) => !s.picks[id]);
  return [];
}

export function newRoom(code: string, seed: number): State {
  return {
    v: 1,
    code,
    rng: seed | 0,
    phase: 'lobby',
    at: 0,
    round: 0,
    players: [],
    nextId: 1,
    seats: [],
    turn: 0,
    hands: {},
    drawn: null,
    moves: [],
    bellAfter: 0,
    clock: null,
    picks: {},
    won: {},
    speaker: null,
  };
}

/** Whether the phone is there. It never moves the game on by itself. */
export function setAway(state: State, who: PlayerId, away: boolean): State {
  const s = structuredClone(state);
  const p = s.players.find((x) => x.id === who);
  if (p) p.away = away;
  return s;
}

/** A face nobody else has got. The six with portraits go first. */
function freeFace(s: State): string {
  const drawn = banks.FIRST_CAST;
  const free = (ids: readonly string[]) => ids.filter((id) => !s.players.some((p) => p.orc === id));
  const first = free(drawn);
  return pick(s, first.length > 0 ? first : free(content.cast.map((c) => c.id).filter((id) => !drawn.includes(id))));
}

function join(s: State, key: string, raw: string): void {
  if (playerByKey(s, key)) return;
  // An orc gives up his seat for a mate.
  const spare = s.phase === 'lobby' ? s.players.filter((p) => p.standIn).at(-1) : undefined;
  if (s.players.length >= MAX_PLAYERS && !spare) refuse('There’s eight of you already. That’s a riot, not a game.');
  const name = cleanName(String(raw ?? '')) || refuse('You need a name.');
  if (s.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) refuse(`There’s already a ${name}. Be someone else.`);
  if (s.players.length >= MAX_PLAYERS) s.players = s.players.filter((p) => p !== spare);
  s.players.push({ id: `p${s.nextId}`, key, name, away: false, orc: freeFace(s), turnips: 0, standIn: false });
  s.nextId++;
}

/** An orc sits down, under his own name. He's no key, so no phone can ever be him. */
function sitDown(s: State): void {
  if (s.players.length >= MAX_PLAYERS) refuse('There’s nowhere left to sit.');
  const orc = freeFace(s);
  // No titles: there isn't room on a card table.
  const name = orcName(orc).split(' ').at(-1)!;
  const taken = s.players.some((p) => p.name.toLowerCase() === name.toLowerCase());
  s.players.push({ id: `p${s.nextId}`, key: '', name: taken ? `Real ${name}` : name, away: false, orc, turnips: 0, standIn: true });
  s.nextId++;
}

/** Everybody whose phone's on gets a card, and one of them gets the goose. */
function deal(s: State): void {
  const seats = s.players.filter((p) => !p.away).map((p) => p.id);
  if (seats.length < MIN_PLAYERS) refuse(`It takes ${MIN_PLAYERS} of you, with your phones awake.`);
  s.round++;
  s.phase = 'turn';
  s.seats = seats;
  s.turn = (s.round - 1) % seats.length;
  s.hands = Object.fromEntries(seats.map((id) => [id, draw(s, null)]));
  s.hands[pick(s, seats)] = 'goose';
  s.moves = [];
  s.picks = {};
  s.won = {};
  s.bellAfter = seats.length * BELL.least + below(s, seats.length * (BELL.most - BELL.least) + 1);
  s.drawn = draw(s, s.hands[seats[s.turn]!]!);
}

/** Whoever's turn it is plays one of his two cards. */
function play(s: State, card: Playable, on: PlayerId[]): void {
  const by = s.seats[s.turn]!;
  const held = s.hands[by]!;
  if (card !== held && card !== s.drawn) refuse('You haven’t got one of those.');
  if (new Set(on).size !== TARGETS[card] || on.length !== TARGETS[card] || !on.every((id) => s.seats.includes(id))) refuse(TARGETS[card] === 2 ? 'Pick two of them.' : 'Pick one of them.');
  if (card !== 'listen' && on.includes(by)) refuse('Not yourself, you muppet.');
  // He keeps the one he didn't play.
  if (card === held) s.hands[by] = s.drawn!;
  s.drawn = null;

  const move = { no: s.moves.length + 1, by, on };
  if (card === 'listen') s.moves.push({ ...move, card, honk: on.some((id) => s.hands[id] === 'goose') });
  else if (card === 'peek') s.moves.push({ ...move, card, saw: s.hands[on[0]!]! });
  else if (card === 'swap') {
    const gave = s.hands[by]!;
    const got = s.hands[on[0]!]!;
    s.hands[by] = got;
    s.hands[on[0]!] = gave;
    s.moves.push({ ...move, card, gave, got });
  } else {
    const was = s.hands;
    s.moves.push({ ...move, card, held: was });
    s.hands = Object.fromEntries(s.seats.map((id, i) => [id, was[before(s, i)]!]));
  }

  if (s.moves.length >= s.bellAfter) s.phase = 'bell';
  else {
    s.turn = (s.turn + 1) % s.seats.length;
    s.drawn = draw(s, s.hands[s.seats[s.turn]!]!);
  }
}
/** Whoever's go it is has the card he's just drawn played for him, on anybody. The one he was dealt stays his secret. */
function playForHim(s: State): void {
  const others = s.seats.filter((id) => id !== s.seats[s.turn]);
  const on: PlayerId[] = [];
  while (on.length < TARGETS[s.drawn!]) on.push(pick(s, others.filter((id) => !on.includes(id))));
  play(s, s.drawn!, on);
}
/** His time's up. Everybody's told that's what happened. */
export function timeUp(state: State): State {
  if (state.phase !== 'turn') return state;
  const s = structuredClone(state);
  playForHim(s);
  s.moves.at(-1)!.late = true;
  s.at++;
  return s;
}
/** Whoever passes to this seat. */
const before = (s: State, seat: number): PlayerId => s.seats[(seat - 1 + s.seats.length) % s.seats.length]!;

/** Everyone's pointed: who had it, and what it's worth. */
function tell(s: State): void {
  const goose = holder(s)!;
  s.won = Object.fromEntries(s.seats.map((id) => [id, 0]));
  for (const id of s.seats) {
    if (id === goose || !s.picks[id]) continue;
    s.won[s.picks[id] === goose ? id : goose]!++;
  }
  for (const id of s.seats) player(s, id).turnips += s.won[id]!;
  s.phase = 'told';
}

export function act(state: State, who: PlayerId | null, action: Action): State {
  const s = structuredClone(state);
  if (action.t === 'join') {
    join(s, action.key, action.name);
    return s;
  }
  const me = player(s, who ?? '');
  const hostOnly = () => void (host(s) === me.id || refuse('Only the host can do that.'));
  const during = (...phases: Phase[]) => void (phases.includes(s.phase) || refuse('Too late, that’s gone.'));
  // The second tap of two, or one that got stuck in the post: the game's already moved on, so it's nothing.
  if ('at' in action && action.at !== s.at) return state;

  switch (action.t) {
    case 'kick':
      during('lobby');
      hostOnly();
      if (action.who === me.id) refuse('You can’t throw yourself out.');
      s.players = s.players.filter((p) => p.id !== action.who);
      break;
    case 'earlier': {
      during('lobby');
      hostOnly();
      const i = s.players.indexOf(player(s, action.who));
      if (i > 0) [s.players[i - 1], s.players[i]] = [s.players[i]!, s.players[i - 1]!];
      break;
    }
    case 'stand-in':
      during('lobby');
      hostOnly();
      sitDown(s);
      break;
    case 'start':
      during('lobby');
      hostOnly();
      deal(s);
      s.at++;
      break;
    case 'play':
      during('turn');
      if (waitingFor(s)[0] !== me.id) refuse('It isn’t your turn.');
      if (!(action.card in TARGETS) || !Array.isArray(action.on)) refuse('You can’t play that.');
      play(s, action.card, action.on);
      s.at++;
      break;
    case 'point':
      during('bell');
      if (!s.seats.includes(me.id)) refuse('You’re in from the next round.');
      if (action.who === me.id) refuse('Not yourself, you muppet.');
      if (!s.seats.includes(action.who)) refuse('He’s not playing.');
      s.picks[me.id] = action.who;
      if (waitingFor(s).length > 0) break;
      tell(s);
      s.at++;
      break;
    case 'next':
      hostOnly();
      if (s.phase === 'told') {
        const most = Math.max(...s.players.map((p) => p.turnips));
        if (most >= turnipsToWin(s.seats.length)) s.phase = 'over';
        else deal(s);
      } else {
        during('over');
        for (const p of s.players) p.turnips = 0;
        Object.assign(s, { phase: 'lobby', round: 0, seats: [], hands: {}, moves: [], picks: {}, won: {} });
      }
      s.at++;
      break;
    case 'force':
      during('turn', 'bell');
      hostOnly();
      if (s.phase === 'turn') playForHim(s);
      else tell(s);
      s.at++;
      break;
    case 'speaker':
      if (action.on) s.speaker = me.id;
      else if (speaker(s) === me.id) s.speaker = NOBODY;
      break;
  }
  return s;
}

// ---- what one phone gets to see

export interface ViewMove {
  no: number;
  by: PlayerId;
  card: Playable;
  /** Who it was played on. Empty for a swap you weren't in, because that's a secret until everybody's pointed. */
  on: PlayerId[];
  honk: boolean | null;
  /** His time ran out, so it was played for him. */
  late: boolean;
  /** What only this phone knows about it. */
  mine: { saw: CardId } | { gave: CardId; to: PlayerId; got: CardId; from: PlayerId } | null;
}

export interface View {
  code: string;
  me: PlayerId;
  host: PlayerId | null;
  speaker: PlayerId | null;
  phase: Phase;
  at: number;
  round: number;
  /** Turnips to win. */
  target: number;
  players: { id: PlayerId; name: string; orc: string; away: boolean; turnips: number; standIn: boolean }[];
  seats: PlayerId[];
  turn: PlayerId | null;
  waiting: PlayerId[];
  /** When whoever's go it is runs out of time, by the room's clock. */
  deadline: number | null;
  /** Your card, and the one you've just drawn if it's your turn. Null if you're not in this round. */
  you: { card: CardId; drawn: Playable | null; pick: PlayerId | null } | null;
  moves: ViewMove[];
  /** Once everybody's pointed. */
  told: { goose: PlayerId; picks: Record<PlayerId, PlayerId>; won: Record<PlayerId, number>; trail: Hop[] } | null;
}

/** Where the goose was, and the move that got it there: 0 is the deal. */
export interface Hop {
  no: number;
  who: PlayerId;
}
/** Everywhere it's been this round, worked back from who's got it now. */
export function trail(s: State): Hop[] {
  let who = holder(s)!;
  const hops: Hop[] = [];
  for (const m of [...s.moves].reverse()) {
    const was =
      m.card === 'pass' ? before(s, s.seats.indexOf(who)) : m.card !== 'swap' ? who : m.got === 'goose' && m.by === who ? m.on[0]! : m.gave === 'goose' && m.on[0] === who ? m.by : who;
    if (was !== who) hops.push({ no: m.no, who });
    who = was;
  }
  return [...hops, { no: 0, who }].reverse();
}

function viewMove(s: State, m: Move, me: PlayerId, told: boolean): ViewMove {
  const seen = { no: m.no, by: m.by, card: m.card, on: m.on, honk: m.card === 'listen' ? m.honk : null, late: m.late === true, mine: null };
  const seat = s.seats.indexOf(me);
  if (m.card === 'peek' && m.by === me) return { ...seen, mine: { saw: m.saw } };
  if (m.card === 'swap') {
    if (m.by === me) return { ...seen, mine: { gave: m.gave, to: m.on[0]!, got: m.got, from: m.on[0]! } };
    if (m.on.includes(me)) return { ...seen, mine: { gave: m.got, to: m.by, got: m.gave, from: m.by } };
    // It all comes out in the end.
    return told ? seen : { ...seen, on: [] };
  }
  if (m.card === 'pass' && seat >= 0) {
    const from = before(s, seat);
    return { ...seen, mine: { gave: m.held[me]!, to: s.seats[(seat + 1) % s.seats.length]!, got: m.held[from]!, from } };
  }
  return seen;
}

export function view(s: State, me: PlayerId): View {
  const playing = s.phase !== 'lobby' && s.phase !== 'over';
  const told = s.phase === 'told' || s.phase === 'over';
  const turn = s.phase === 'turn' ? s.seats[s.turn]! : null;
  return {
    code: s.code,
    me,
    host: host(s),
    speaker: speaker(s),
    phase: s.phase,
    at: s.at,
    round: s.round,
    target: turnipsToWin(s.seats.length || s.players.length),
    players: s.players.map(({ id, name, orc, away, turnips, standIn }) => ({ id, name, orc, away, turnips, standIn })),
    seats: s.seats,
    turn,
    waiting: waitingFor(s),
    // A room from before there was a clock hasn't got one.
    deadline: s.phase === 'turn' && s.clock?.at === s.at ? s.clock.ends : null,
    you: playing && s.seats.includes(me) ? { card: s.hands[me]!, drawn: turn === me ? s.drawn : null, pick: s.picks[me] ?? null } : null,
    moves: s.moves.map((m) => viewMove(s, m, me, told)),
    told: told ? { goose: holder(s)!, picks: s.picks, won: s.won, trail: trail(s) } : null,
  };
}
