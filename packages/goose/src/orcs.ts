// The orcs who make up the numbers (#95), so you can learn it on your own and three of you can play. Everything one of
// them does comes out of `choose`, which gets a phone's view and nothing else: he can't cheat, because he's never told.
// The same sums tell somebody who's learning who it could be.
import { act, BELL, view, type Action, type Playable, type PlayerId, type State, type View, type ViewMove } from './game.ts';

// ---- how long things take on the phones, because nobody's to move before everyone's seen the last thing

/** How long after "Baz listens to Tom and Gaz…" the honk or the burp comes. */
export const HEAR_MS = 1_600;
/** How long each thing's shown for, over the top of everything. */
export const LASTS = { deal: 3_600, listen: HEAR_MS + 2_800, peek: 3_000, swap: 3_600, pass: 3_400, bell: 2_800 } as const;
/** An orc has a think. */
const THINKS_MS = 2_400;
/** Long enough to look as if he's weighing it up. */
const POINTS_MS = 4_000;

/** How many more goes there'll be at the very least before the bell. Everybody's allowed to know that much. */
export const goesLeft = (v: Pick<View, 'seats' | 'moves'>): number => Math.max(0, v.seats.length * BELL.least - v.moves.length);

// ---- working out who's got it

/** The chances of it being each of them, going by everything this phone's been told. `missed` is what he wasn't listening to. */
export function odds(v: View, missed: (m: ViewMove) => boolean = () => false): Record<PlayerId, number> {
  const { seats, moves, me, you } = v;
  const n = seats.length;
  const others = (id: PlayerId) => (id === me ? 0 : 1);
  // What he was dealt: he gave it away the first time his card moved, or he's still got the same one.
  const first = moves.find((m) => m.mine && 'gave' in m.mine)?.mine;
  let mine = first && 'gave' in first ? first.gave === 'goose' : you?.card === 'goose';
  let p: number[] = seats.map((id) => (mine ? Number(id === me) : others(id)));
  const only = (where: (id: PlayerId) => boolean) => {
    const left = p.map((x, i) => (where(seats[i]!) ? x : 0));
    const sum = left.reduce((a, x) => a + x, 0);
    // It can only come to nothing if he missed something. He's back to square one.
    p = sum > 1e-12 ? left.map((x) => x / sum) : seats.map((id) => others(id) / (n - 1));
  };
  only(() => true);
  for (const m of moves) {
    const know = m.mine;
    if (m.card === 'listen') {
      if (m.by === me || !missed(m)) only((id) => m.on.includes(id) === m.honk);
    } else if (m.card === 'peek') {
      if (know && 'saw' in know) only((id) => (id === m.on[0]) === (know.saw === 'goose'));
    } else if (know && 'gave' in know) {
      mine = know.got === 'goose';
      if (m.card === 'pass') p = p.map((_, i) => p[(i - 1 + n) % n]!);
      if (mine || know.gave === 'goose') p = seats.map((id) => Number(id === (mine ? me : know.to)));
      // Neither of the cards that crossed was it.
      else only((id) => id !== me && (m.card === 'pass' || id !== know.to));
    } else if (m.card === 'swap') {
      // It wasn't with him, so it was with one of the rest, and he doesn't know which.
      const by = seats.indexOf(m.by);
      const rest = n - 2;
      const was = p[by]!;
      const away = p.reduce((a, x, i) => a + (i === by || seats[i] === me ? 0 : x), 0);
      p = p.map((x, i) => (i === by ? away / rest : seats[i] === me ? x : x * (1 - 1 / rest) + was / rest));
    }
    only((id) => (id === me) === Boolean(mine));
  }
  return Object.fromEntries(seats.map((id, i) => [id, p[i]!]));
}

/** Everybody it could still be. */
export function couldHave(v: View): PlayerId[] {
  const p = odds(v);
  return v.seats.filter((id) => p[id]! > 1e-9);
}

// ---- an orc's go

/** Somewhere from 0 to 1, the same every time for the same things. */
function chance(...of: (string | number)[]): number {
  let h = 2166136261;
  for (const c of of.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** He misses one in four, about the same as a lad with a pint. */
const MISSES = 0.25;
const LIKES: Record<Playable, number> = { listen: 3, peek: 3.2, swap: 1.5, pass: 1.5 };

/** What he does about it, from what's on his phone, if he had one. */
export function choose(v: View, roll: () => number): Action {
  const { me, seats, at } = v;
  const { card: held, drawn } = v.you!;
  const goose = held === 'goose';
  const p = odds(v, (m) => chance(v.code, v.round, m.no, me) < MISSES);
  const others = seats.filter((id) => id !== me);
  const anyone = () => others[Math.floor(roll() * others.length)]!;
  const likely = others.map((id) => ({ id, p: p[id]! + roll() * 1e-3 })).sort((a, b) => b.p - a.p)[0]!;
  if (v.phase === 'bell') return { t: 'point', at, who: goose ? anyone() : likely.id };

  const late = v.moves.length >= 1.4 * seats.length;
  // He thinks he knows who's got it, and it's worth having now.
  const grab = late && likely.p > 0.4;
  const keen = (c: Playable) => (c === 'swap' && grab ? 4 : LIKES[c]) + (roll() - 0.5) * 1.5;
  const card = goose ? drawn! : ([held, drawn!] as Playable[]).map((c) => ({ c, k: keen(c) })).sort((a, b) => b.k - a.k)[0]!.c;
  if (card === 'pass') return { t: 'play', at, card, on: [] };
  if (card !== 'listen') return { t: 'play', at, card, on: [goose || (card === 'swap' && !grab) ? anyone() : likely.id] };
  // The two that split it down the middle. If it's him, any two will do.
  const pairs = seats.flatMap((a, i) => seats.slice(i + 1).map((b) => ({ on: [a, b], off: goose ? roll() : Math.abs(p[a]! + p[b]! - 0.5) + roll() * 0.02 })));
  return { t: 'play', at, card, on: pairs.sort((a, b) => a.off - b.off)[0]!.on };
}

/** The orcs everybody's waiting for. None, if every phone's asleep: they don't play on without you. */
function dawdling(s: State): PlayerId[] {
  if (!s.players.some((p) => !p.standIn && !p.away)) return [];
  const orcs = new Set(s.players.filter((p) => p.standIn).map((p) => p.id));
  if (s.phase === 'turn') return [s.seats[s.turn]!].filter((id) => orcs.has(id));
  if (s.phase === 'bell') return s.seats.filter((id) => orcs.has(id) && !s.picks[id]);
  return [];
}

/** How long the phones are busy showing the last thing that happened. */
export function showing(s: State): number {
  const last = s.moves.at(-1);
  return last ? LASTS[last.card] : LASTS.deal;
}

/** How long to leave it before the orcs go, from now. Null if it isn't up to them. */
export function orcsWait(s: State): number | null {
  if (dawdling(s).length === 0) return null;
  return s.phase === 'bell' ? showing(s) + LASTS.bell + POINTS_MS : showing(s) + THINKS_MS;
}

/** Every orc who's up has his go. */
export function orcsGo(s: State): State {
  for (const id of dawdling(s)) {
    let n = 0;
    s = act(s, id, choose(view(s, id), () => chance(s.rng, s.at, id, n++)));
  }
  return s;
}
