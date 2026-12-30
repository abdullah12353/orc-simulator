// Milkshake Mayhem. Politicians turn up all over the pub, and it's the same ones on everybody's phone: first milkshake
// there gets the points. A milkshake takes a moment to arrive, so it's thrown at where he's going to be.
//
// - Nigel resigns, and then he's back somewhere else. He's always back.
// - Boris is in the revolving door or the fridge, so he's only there some of the time.
// - Rishi's got an umbrella. If it's up, it comes back at whoever threw it.
import { counted, each, isRival, type Mini, type Note, type PlayerId } from './mini.ts';

export const MS = 42_000;
export const FLIGHT_MS = 380;
/** One in the hand, and the next one's being poured. */
export const REFILL_MS = 430;
/** This many hits and you can throw one at a mate. */
export const FULL = 3;

export const SPOTS = ['window', 'dartboard', 'fridge', 'loo', 'bar', 'door', 'table'] as const;
export type Spot = (typeof SPOTS)[number];
export type Face = 'nigel' | 'boris' | 'rishi' | 'goose' | 'barry' | 'krug' | 'susan';
export const WORTH: Record<Face, number> = { nigel: 2, boris: 3, rishi: 3, goose: 4, barry: -3, krug: 0, susan: -5 };
const POLITICIANS: readonly Face[] = ['nigel', 'boris', 'rishi'];

export interface Pop {
  id: number;
  face: Face;
  spot: Spot;
  from: number;
  to: number;
  /** When he's behind the door, or the umbrella. */
  shut: [number, number][];
  hit: { by: PlayerId; at: number } | null;
}
export interface Throw {
  id: number;
  by: PlayerId;
  spot: Spot;
  at: number;
  lands: number;
  /** `late` is somebody else got him first. */
  what: 'hit' | 'miss' | 'blocked' | 'late';
  face: Face | null;
  points: number;
}
/** Milkshake on somebody's screen. `by` is null when it's his own, off the umbrella. */
export interface Splat {
  id: number;
  on: PlayerId;
  by: PlayerId | null;
  at: number;
}
export interface State {
  seats: PlayerId[];
  from: number;
  ends: number;
  flight: number;
  pops: Pop[];
  throws: Throw[];
  splats: Splat[];
  nextId: number;
  ready: Record<PlayerId, number>;
  score: Record<PlayerId, number>;
  charge: Record<PlayerId, number>;
  did: { barry: Record<PlayerId, number>; susan: Record<PlayerId, number>; umbrella: Record<PlayerId, number>; nigel: Record<PlayerId, number>; missed: Record<PlayerId, number>; krug: Record<PlayerId, number> };
}
export interface View extends Pick<State, 'from' | 'ends' | 'flight' | 'pops' | 'throws' | 'splats' | 'score' | 'charge'> {}

/** `thick`: the milkshakes are extra thick and take twice as long. `resigning`: it's nearly all Nigel. */
export const TWISTS = ['thick', 'resigning'] as const;

export const mini: Mini<State, View> = {
  begin({ seats, at, dice, twist }) {
    const pops: Pop[] = [];
    const busy = Object.fromEntries(SPOTS.map((spot) => [spot, 0])) as Record<Spot, number>;
    const ends = at + MS;
    const last = ends - 1_100;
    const free = (from: number, among: readonly Spot[] = SPOTS) => among.filter((spot) => busy[spot] + 300 <= from);
    const put = (face: Face, from: number, ms: number, among?: readonly Spot[], shut: (from: number, to: number) => [number, number][] = () => []): Pop | null => {
      const spots = free(from, among);
      if (spots.length === 0 || from + ms > last + 1_000) return null;
      const spot = dice.pick(spots);
      const pop: Pop = { id: pops.length, face, spot, from, to: from + ms, shut: shut(from, from + ms), hit: null };
      busy[spot] = pop.to;
      pops.push(pop);
      return pop;
    };
    /** In and out, in and out. */
    const onAndOff = (off: number, on: number, starts: 'off' | 'on') => (from: number, to: number) => {
      const out: [number, number][] = [];
      for (let t = starts === 'off' ? from : from + on; t < to; t += off + on) out.push([Math.round(t), Math.round(Math.min(to, t + off))]);
      return out;
    };
    const nigel = (from: number, ms: number) => {
      const first = put('nigel', from, ms);
      // He's stepping down. This time he means it.
      if (first && dice.chance(twist === 'resigning' ? 0.85 : 0.4)) put('nigel', first.to + 260, ms * 0.85, SPOTS.filter((s) => s !== first.spot));
    };
    const susanAt = at + dice.between(0.35, 0.7) * MS;
    let seen = false;
    for (let t = at + 500; t < last; ) {
      const hurry = (t - at) / MS;
      const ms = 1_650 - 550 * hurry;
      if (!seen && t >= susanAt) {
        seen = put('susan', t, 2_200, ['window']) !== null;
      } else {
        const roll = dice.next();
        if (twist === 'resigning' ? roll < 0.62 : roll < 0.36) nigel(t, ms);
        else if (roll < 0.56) put('boris', t, 3_100, ['door', 'fridge'], onAndOff(520, 560, 'off'));
        else if (roll < 0.74) put('rishi', t, 2_700, ['dartboard', 'bar', 'table', 'loo'], onAndOff(850, 620, 'off'));
        else if (roll < 0.86) put('barry', t, ms + 200);
        else if (roll < 0.94) put('krug', t, ms + 200, ['bar', 'table', 'loo', 'dartboard']);
        else put('goose', t, 850, ['table', 'bar', 'loo']);
      }
      if (hurry > 0.4 && dice.chance(0.35)) nigel(t + 180, ms);
      t += 1_000 - 380 * hurry;
    }
    pops.sort((a, b) => a.from - b.from);
    const none = () => each(seats, () => 0);
    return {
      seats,
      from: at,
      ends,
      flight: twist === 'thick' ? FLIGHT_MS * 2 : FLIGHT_MS,
      pops,
      throws: [],
      splats: [],
      nextId: 1,
      ready: none(),
      score: none(),
      charge: none(),
      did: { barry: none(), susan: none(), umbrella: none(), nigel: none(), missed: none(), krug: none() },
    };
  },

  act(s, who, a, when) {
    if (when < s.from || when > s.ends) return;
    if (a.t === 'splat') {
      if (!isRival(s.seats, who, a.on) || s.charge[who]! < FULL) return;
      s.charge[who] = 0;
      s.splats = [...s.splats.slice(-5), { id: s.nextId++, on: a.on, by: who, at: when }];
      return;
    }
    if (a.t !== 'throw' || !SPOTS.includes(a.spot as Spot) || when < s.ready[who]!) return;
    s.ready[who] = when + REFILL_MS - 60;
    const spot = a.spot as Spot;
    const lands = when + s.flight;
    // A shade of luck at the end of him, because everybody's clock's a bit out.
    const pop = s.pops.find((p) => p.spot === spot && p.from <= lands && lands < p.to + 90) ?? null;
    const shot: Throw = { id: s.nextId++, by: who, spot, at: when, lands, what: 'miss', face: pop?.face ?? null, points: 0 };
    if (!pop) s.did.missed[who]!++;
    else if (pop.hit) shot.what = 'late';
    else if (pop.shut.some(([from, to]) => from <= lands && lands < to)) {
      shot.what = 'blocked';
      if (pop.face === 'rishi') {
        s.did.umbrella[who]!++;
        s.splats = [...s.splats.slice(-5), { id: s.nextId++, on: who, by: null, at: lands }];
      }
    } else {
      shot.what = 'hit';
      shot.points = WORTH[pop.face];
      pop.hit = { by: who, at: lands };
      pop.to = lands + 480;
      s.score[who]! += shot.points;
      if (POLITICIANS.includes(pop.face)) s.charge[who] = Math.min(FULL, s.charge[who]! + 1);
      if (pop.face === 'nigel') s.did.nigel[who]!++;
      if (pop.face === 'barry') s.did.barry[who]!++;
      if (pop.face === 'susan') s.did.susan[who]!++;
      if (pop.face === 'krug') {
        // He drinks it, and yours as well.
        s.charge[who] = 0;
        s.did.krug[who]!++;
      }
    }
    s.throws = [...s.throws.slice(-9), shot];
  },

  tick() {},
  next: () => null,
  ends: (s) => s.ends,
  view: ({ from, ends, flight, pops, throws, splats, score, charge }) => ({ from, ends, flight, pops, throws, splats, score, charge }),
  tally: (s) => s.score,
  notes: (s): Note[] => [
    ...counted('milk-susan', s.did.susan),
    ...counted('milk-barry', s.did.barry),
    ...counted('milk-umbrella', s.did.umbrella),
    ...counted('milk-nigel', s.did.nigel),
    ...counted('milk-missed', s.did.missed),
    ...counted('milk-krug', s.did.krug),
  ],
  gift(s, who) {
    if (s.charge[who]! >= FULL) return false;
    s.charge[who] = FULL;
    return true;
  },
};
