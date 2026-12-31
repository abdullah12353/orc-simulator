// Hide Barry! One of you's got him, and the rest are helping Susan look. The one who's got him moves him about, and
// shuts him up when he feels some wisdom coming on. The ones looking open things. Everybody gets a go at hiding him, and
// it's how long you kept him hidden that counts.
import { counted, each, isRival, type Dice, type Mini, type Note, type PlayerId } from './mini.ts';

/** Two across and four down. He can only be shoved into the next one along. */
export const PLACES = ['barrel', 'fridge', 'loo', 'piano', 'curtain', 'bear', 'fruity', 'table'] as const;
export type Place = (typeof PLACES)[number];
export const CALLED: Record<Place, string> = { barrel: 'the barrel', fridge: 'the fridge', loo: 'the gents', piano: 'the piano', curtain: 'the curtain', bear: 'the stuffed bear', fruity: 'the fruit machine', table: 'under the table' };
export function nextTo(a: Place, b: Place): boolean {
  const [i, j] = [PLACES.indexOf(a), PLACES.indexOf(b)];
  return Math.abs((i % 2) - (j % 2)) + Math.abs(Math.floor(i / 2) - Math.floor(j / 2)) === 1;
}

const PICK_MS = 5_000;
const REVEAL_MS = 3_600;
export const LOOK_MS = 950;
export const MOVE_MS = 800;
const PUFFED_MS = 1_100;
/** How long there is to shush him. */
export const WISDOM_MS = 1_500;
/** What you get for finding him, in seconds. */
export const FOUND = 4;

export interface Look {
  id: number;
  by: PlayerId;
  place: Place;
  from: number;
  to: number;
  found: boolean | null;
  /** He's only just gone. */
  warm?: true;
}
export interface Go {
  hider: PlayerId;
  /** Picking somewhere, then hiding from `from` to `to`, then it's all come out until `over`. */
  begins: number;
  from: number;
  to: number;
  over: number;
  place: Place;
  /** Where he's come from, until he's got there. */
  moving: { was: Place; until: number } | null;
  puffedUntil: number;
  /** The next bit of wisdom. `pints` is how many shushes it'll take. */
  wisdom: { from: number; left: number } | null;
  next: number;
  looks: Look[];
  /** What the ones looking have to go on. */
  clues: { id: number; at: number; kind: 'creak' | 'blurt' | 'grass'; places: Place[]; says?: string }[];
  pints: Record<PlayerId, number>;
  grass: { at: number; place: Place | null } | null;
  found: { by: PlayerId; at: number } | null;
  /** She's gone, and everybody's been shown where he was. */
  told: boolean;
  blurted: number;
}
export interface State {
  seats: PlayerId[];
  seekMs: number;
  goes: Go[];
  order: PlayerId[];
  nextId: number;
  finds: Record<PlayerId, number>;
  twist: string | null;
}
export interface View {
  hider: PlayerId;
  no: number;
  of: number;
  begins: number;
  from: number;
  to: number;
  over: number;
  twist: string | null;
  looks: Look[];
  clues: Go['clues'];
  /** Only for whoever's got him, until it's all come out. */
  place: Place | null;
  moving: Go['moving'];
  puffedUntil: number;
  wisdom: Go['wisdom'];
  pint: boolean;
  found: Go['found'];
  secs: Record<PlayerId, number>;
}
/** `nine`: he's had nine, and he can't stop talking. `dark`: Skagrot's got a theory, and he keeps having it. */
export const TWISTS = ['nine', 'grass'] as const;

const BLURTS: readonly string[] = ['I’M NOT IN {place}!', 'You’ll never find me in {place}, love!', 'Best country in the world, {place}!', 'It’s lovely in {place}! Very British!', 'Don’t look in {place}! Brussels rules!', 'Barry who? I’m just {place}!', 'Sixty-three years and nobody’s ever thought of {place}!'];
const gap = (s: State, dice: Dice) => (s.twist === 'nine' ? dice.between(1_500, 2_700) : dice.between(2_500, 4_600));

function go(s: State, no: number, begins: number, dice: Dice): Go {
  const from = begins + PICK_MS;
  const to = from + s.seekMs;
  return {
    hider: s.order[no]!,
    begins,
    from,
    to,
    over: to + REVEAL_MS,
    place: dice.pick(PLACES),
    moving: null,
    puffedUntil: 0,
    wisdom: null,
    next: from + dice.between(1_800, 3_400),
    looks: [],
    clues: [],
    pints: each(s.seats.filter((id) => id !== s.order[no]), () => 1),
    grass: s.twist === 'grass' || dice.chance(0.45) ? { at: from + dice.between(0.3, 0.7) * s.seekMs, place: null } : null,
    found: null,
    told: false,
    blurted: 0,
  };
}
const on = (s: State): Go => s.goes.at(-1)!;
const hidFor = (g: Go) => Math.max(0, Math.round(((g.found?.at ?? g.to) - g.from) / 100) / 10);
const secs = (s: State, now: number) => each(s.seats, (id) => Math.round((s.goes.reduce((n, g) => n + (g.hider === id && now >= g.from ? Math.min(hidFor(g), Math.max(0, Math.floor((now - g.from) / 100) / 10)) : 0), 0) + s.finds[id]! * FOUND) * 10) / 10);

function clue(s: State, g: Go, at: number, kind: 'creak' | 'blurt' | 'grass', places: Place[], says?: string): void {
  g.clues = [...g.clues.slice(-5), { id: s.nextId++, at, kind, places, ...(says === undefined ? {} : { says }) }];
}
function discovered(s: State, g: Go, by: PlayerId, at: number): void {
  g.found = { by, at };
  g.to = at;
  g.over = at + REVEAL_MS;
  g.wisdom = null;
  s.finds[by]!++;
}

export const mini: Mini<State, View> = {
  begin({ seats, at, dice, twist }) {
    const s: State = { seats, seekMs: seats.length > 2 ? 12_000 : 16_000, goes: [], order: dice.shuffle(seats), nextId: 1, finds: each(seats, () => 0), twist };
    s.goes.push(go(s, 0, at, dice));
    return s;
  },
  act(s, who, a, when, now) {
    const g = on(s);
    if (g.found || now > g.to) return;
    if (who === g.hider) {
      if (a.t === 'shush' && g.wisdom) {
        if (--g.wisdom.left <= 0) g.wisdom = null;
        return;
      }
      if (a.t !== 'move' || !PLACES.includes(a.place as Place) || a.place === g.place) return;
      const place = a.place as Place;
      // Until she's at the door he can go anywhere.
      if (when < g.from) {
        g.place = place;
        return;
      }
      if (g.moving || when < g.puffedUntil || !nextTo(g.place, place)) return;
      g.moving = { was: g.place, until: when + MOVE_MS };
      g.puffedUntil = when + MOVE_MS + PUFFED_MS;
      g.place = place;
      // It's a big man and an old floor. There's no telling which way he went.
      clue(s, g, when, 'creak', PLACES.filter((p) => p === place || p === g.moving!.was));
      return;
    }
    if (when < g.from) return;
    if (a.t === 'look' && PLACES.includes(a.place as Place)) {
      if (g.looks.some((l) => l.by === who && l.found === null)) return;
      g.looks = [...g.looks.slice(-7), { id: s.nextId++, by: who, place: a.place as Place, from: when, to: when + LOOK_MS, found: null }];
    } else if (a.t === 'pint' && g.pints[who]! > 0 && !g.wisdom) {
      g.pints[who]!--;
      g.wisdom = { from: now, left: 4 };
    }
  },
  tick(s, now, dice) {
    for (let guard = 0; guard < 60; guard++) {
      const g = on(s);
      const at = mini.next(s);
      if (at === null || at > now) return;
      if (at >= g.over) {
        if (s.goes.length < s.order.length) s.goes.push(go(s, s.goes.length, g.over, dice));
        else return;
        continue;
      }
      if (at >= g.to) {
        g.told = true;
        g.wisdom = null;
        continue;
      }
      if (g.moving && g.moving.until <= at) {
        g.moving = null;
        continue;
      }
      const look = g.looks.find((l) => l.found === null && l.to <= at);
      if (look) {
        // He's not found till he's sat still.
        look.found = !g.moving && g.place === look.place;
        if (look.found) discovered(s, g, look.by, at);
        else if (g.moving?.was === look.place) look.warm = true;
        continue;
      }
      if (g.grass && g.grass.place === null && g.grass.at <= at) {
        const right = dice.chance(0.5);
        g.grass.place = right ? g.place : dice.pick(PLACES.filter((p) => p !== g.place));
        clue(s, g, at, 'grass', [g.grass.place]);
        continue;
      }
      if (g.wisdom && g.wisdom.from + WISDOM_MS <= at) {
        g.wisdom = null;
        g.blurted++;
        g.next = at + gap(s, dice);
        clue(s, g, at, 'blurt', [g.place], dice.pick(BLURTS).replace('{place}', CALLED[g.place]));
        continue;
      }
      if (!g.wisdom && g.next <= at) {
        g.wisdom = { from: at, left: 1 };
        g.next = at + WISDOM_MS + gap(s, dice);
        continue;
      }
      return;
    }
  },
  next(s) {
    const g = on(s);
    if (g.found || g.told) return g.over;
    const times = [g.to];
    if (g.moving) times.push(g.moving.until);
    for (const l of g.looks) if (l.found === null) times.push(l.to);
    if (g.grass && g.grass.place === null) times.push(g.grass.at);
    times.push(g.wisdom ? g.wisdom.from + WISDOM_MS : g.next);
    return Math.min(...times);
  },
  ends(s) {
    const g = on(s);
    return g.over + (s.order.length - s.goes.length) * (PICK_MS + s.seekMs + REVEAL_MS);
  },
  view(s, who, now) {
    const g = on(s);
    const told = g.found !== null || g.told;
    const his = who === g.hider;
    return {
      hider: g.hider,
      no: s.goes.length,
      of: s.order.length,
      begins: g.begins,
      from: g.from,
      to: g.to,
      over: g.over,
      twist: s.twist,
      looks: g.looks,
      clues: g.clues,
      place: his || told ? g.place : null,
      moving: his ? g.moving : null,
      puffedUntil: his ? g.puffedUntil : 0,
      wisdom: his ? g.wisdom : null,
      pint: (g.pints[who] ?? 0) > 0,
      found: g.found,
      secs: secs(s, now),
    };
  },
  tally: (s) => secs(s, Infinity),
  notes(s): Note[] {
    return [
      ...s.goes.flatMap((g) => (g.found ? [{ kind: 'hide-found', who: g.hider, n: hidFor(g), what: CALLED[g.place] }] : [{ kind: 'hide-safe', who: g.hider, n: hidFor(g), what: CALLED[g.place] }])),
      ...counted('hide-blurted', each(s.seats, (id) => s.goes.reduce((n, g) => n + (g.hider === id ? g.blurted : 0), 0))),
    ];
  },
  gift(s, who) {
    const g = on(s);
    if (!isRival(s.seats, who, g.hider)) return false;
    g.pints[who]!++;
    return true;
  },
};
