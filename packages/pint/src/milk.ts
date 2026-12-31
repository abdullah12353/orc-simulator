// Milkshake Mayhem. Tap the politicians, and don't hit Susan. They pop up all over the pub, and it's the same ones on
// everybody's phone, so the first milkshake gets him. Barry's in the way now and then. It doesn't cost anything, he just
// tells everybody about it.
import { counted, each, type Mini, type Note, type PlayerId } from './mini.ts';

export const MS = 22_000;
/** Only for show. He's hit if he was there when you tapped. */
export const FLIGHT_MS = 200;
/** Nobody's got more arms than this. */
export const REFILL_MS = 170;
/** What Susan costs you. */
export const SUSAN = -3;

export const SPOTS = ['window', 'dartboard', 'fridge', 'loo', 'bar', 'door', 'table'] as const;
export type Spot = (typeof SPOTS)[number];
export type Face = 'nigel' | 'boris' | 'rishi' | 'barry' | 'susan';
export const WORTH: Record<Face, number> = { nigel: 1, boris: 1, rishi: 1, barry: 0, susan: SUSAN };
/** Where there's room for a shadow. */
const HERS: readonly Spot[] = ['window', 'door', 'loo'];

export interface Pop {
  id: number;
  face: Face;
  spot: Spot;
  from: number;
  to: number;
  hit: { by: PlayerId; at: number } | null;
}
export interface Throw {
  id: number;
  by: PlayerId;
  spot: Spot;
  lands: number;
  /** `late` is somebody else got him first. */
  what: 'hit' | 'miss' | 'late';
  face: Face | null;
}
export interface State {
  seats: PlayerId[];
  from: number;
  ends: number;
  pops: Pop[];
  throws: Throw[];
  nextId: number;
  ready: Record<PlayerId, number>;
  score: Record<PlayerId, number>;
  did: { barry: Record<PlayerId, number>; susan: Record<PlayerId, number>; hits: Record<PlayerId, number>; missed: Record<PlayerId, number> };
}
export interface View extends Pick<State, 'from' | 'ends' | 'pops' | 'throws' | 'score'> {}

export const mini: Mini<State, View> = {
  begin({ seats, at, drunk }, { dice }) {
    const pops: Pop[] = [];
    const busy = Object.fromEntries(SPOTS.map((spot) => [spot, 0])) as Record<Spot, number>;
    const ends = at + MS;
    const put = (face: Face, from: number, ms: number, among: readonly Spot[] = SPOTS): Pop | null => {
      const spots = among.filter((spot) => busy[spot] + 250 <= from);
      if (spots.length === 0 || from + ms > ends) return null;
      const pop: Pop = { id: pops.length, face, spot: dice.pick(spots), from: Math.round(from), to: Math.round(from + ms), hit: null };
      busy[pop.spot] = pop.to;
      pops.push(pop);
      return pop;
    };
    // Everybody's had a go at one of them before she turns up.
    const extras = [...(drunk ? [0.2, 0.42, 0.62, 0.82] : [0.3, 0.55, 0.8]).map((n) => ({ face: 'susan' as const, n })), ...(drunk ? [0.3, 0.72] : [0.45]).map((n) => ({ face: 'barry' as const, n }))].map((x) => ({ ...x, t: at + (x.n + dice.between(-0.06, 0.06)) * MS }));
    let bag: Face[] = [];
    for (let t = at + 300; t < ends - 900; ) {
      const gone = (t - at) / MS;
      const up = (drunk ? 1_350 : 1_750) - 450 * gone;
      const extra = extras.findIndex((x) => x.t <= t);
      if (extra >= 0) {
        const [{ face }] = extras.splice(extra, 1) as [(typeof extras)[number]];
        put(face, t, face === 'susan' ? 1_700 : up, face === 'susan' ? HERS : SPOTS);
        t += 250;
        continue;
      }
      if (bag.length === 0) bag = dice.shuffle(['nigel', 'boris', 'rishi']);
      const face = bag.pop()!;
      const pop = put(face, t, up);
      // He's resigned. He's back.
      if (pop && face === 'nigel' && dice.chance(0.5)) put('nigel', pop.to + 200, up * 0.85, SPOTS.filter((s) => s !== pop.spot));
      t += (drunk ? 640 : 880) - 260 * gone;
    }
    pops.sort((a, b) => a.from - b.from);
    const none = () => each(seats, () => 0);
    return { seats, from: at, ends, pops, throws: [], nextId: 1, ready: none(), score: none(), did: { barry: none(), susan: none(), hits: none(), missed: none() } };
  },

  act(s, who, a, when, _now, pub) {
    if (when < s.from || when > s.ends) return;
    if (a.t !== 'throw' || !SPOTS.includes(a.spot as Spot) || when < s.ready[who]!) return;
    s.ready[who] = when + REFILL_MS - 40;
    const spot = a.spot as Spot;
    // A shade of luck either end of him, because everybody's clock's a bit out.
    const pop = s.pops.find((p) => p.spot === spot && p.from - 60 <= when && when < p.to + 120) ?? null;
    const shot: Throw = { id: s.nextId++, by: who, spot, lands: when + FLIGHT_MS, what: !pop ? 'miss' : pop.hit ? 'late' : 'hit', face: pop?.face ?? null };
    s.throws = [...s.throws.slice(-9), shot];
    if (shot.what === 'miss') s.did.missed[who]!++;
    if (!pop || shot.what !== 'hit') return;
    pop.hit = { by: who, at: shot.lands };
    pop.to = shot.lands + 480;
    s.score[who]! += WORTH[pop.face];
    if (pop.face === 'susan') {
      s.did.susan[who]!++;
      pub.say('susan', shot.lands, { now: true });
    } else if (pop.face === 'barry') {
      s.did.barry[who]!++;
      pub.say('shirt', shot.lands, { now: true });
    } else {
      s.did.hits[who]!++;
      if (pub.dice.chance(0.5)) pub.say('hit', shot.lands + 100);
    }
  },

  tick() {},
  next: () => null,
  ends: (s) => s.ends,
  view: ({ from, ends, pops, throws, score }) => ({ from, ends, pops, throws, score }),
  tally: (s) => s.score,
  notes: (s): Note[] => [...counted('milk-susan', s.did.susan), ...counted('milk-barry', s.did.barry), ...counted('milk-hits', s.did.hits), ...counted('milk-missed', s.did.missed)],
};
