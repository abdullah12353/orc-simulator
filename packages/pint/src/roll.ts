// The Sausage Roll Index. Rishi's put a sausage roll on the market. It goes up and up, and then there's a mini-budget and
// it's worth nothing. Sell before that. Whoever's already sold can panic the market, which brings it on sooner.
// The lettuce knows. It droops a second or two before, though it's been wrong.
import { each, type Dice, type Mini, type Note, type PlayerId } from './mini.ts';

export const LOTS = 4;
const GAP_MS = 3_200;
const LONGEST_MS = 11_500;
/** Each shove from somebody who's sold, and as far as it'll go. */
const PANIC_MS = 130;
const MOST_PANIC = 20;
/** A sale that was made in time still has to get here. */
const LATE_MS = 450;

export interface Lot {
  from: number;
  /** When it goes. Never in a view until it's gone. */
  crash: number;
  gone: boolean;
  /** When the lettuce wilts. The last one's usually right. */
  droops: number[];
  sold: Record<PlayerId, { at: number; pence: number }>;
  panics: number;
  /** When it was all over, one way or the other. */
  over: number | null;
}
export interface State {
  seats: PlayerId[];
  from: number;
  lots: Lot[];
  /** Everything up to here's been shown to the phones. */
  seen: number;
  panicked: Record<PlayerId, number>;
  twist: string | null;
}
export interface View {
  from: number;
  twist: string | null;
  lot: number;
  /** The one that's on, or the last one until the next. */
  now: { from: number; gone: boolean; over: number | null; crash: number | null; droops: number[]; sold: Lot['sold']; panics: number } | null;
  purse: Record<PlayerId, number>;
  nextFrom: number | null;
}
/** `lettuce`: it droops for no reason at all. `boom`: it goes up twice as fast, and it doesn't last. */
export const TWISTS = ['lettuce', 'boom'] as const;

/** What it's worth, in pence, `ms` after it opened. */
export const price = (ms: number, twist: string | null): number => Math.round(100 * Math.exp((Math.max(0, ms) / 1000) * (twist === 'boom' ? 0.42 : 0.24)));

function open(from: number, dice: Dice, twist: string | null): Lot {
  const longest = twist === 'boom' ? 7_500 : LONGEST_MS;
  // Usually somewhere in the middle, and now and then before you've picked it up.
  const crash = from + (dice.chance(0.12) ? dice.between(1_300, 2_600) : dice.between(3_000, longest));
  const droops: number[] = [];
  const wolf = twist === 'lettuce' ? 3 : dice.pick([0, 0, 1, 1, 2]);
  for (let i = 0; i < wolf; i++) droops.push(from + dice.between(900, longest - 1_500));
  if (dice.chance(twist === 'lettuce' ? 0.4 : 0.8)) droops.push(crash - dice.between(700, 1_900));
  return { from, crash, gone: false, droops: droops.filter((d) => d > from + 500 && d < crash - 300).sort((a, b) => a - b), sold: {}, panics: 0, over: null };
}

const last = (s: State): Lot => s.lots.at(-1)!;
const purse = (s: State): Record<PlayerId, number> => each(s.seats, (id) => s.lots.reduce((n, lot) => n + (lot.sold[id]?.pence ?? 0), 0));

export const mini: Mini<State, View> = {
  begin: ({ seats, at, dice, twist }) => ({ seats, from: at, lots: [open(at, dice, twist)], seen: 0, panicked: each(seats, () => 0), twist }),
  act(s, who, a, when, now) {
    const lot = last(s);
    if (a.t === 'sell') {
      if (lot.sold[who] || when < lot.from + 250 || when >= lot.crash || (lot.over !== null && now > lot.over + LATE_MS)) return;
      lot.sold[who] = { at: when, pence: price(when - lot.from, s.twist) };
      if (lot.over === null && s.seats.every((id) => lot.sold[id])) lot.over = now;
    } else if (a.t === 'panic') {
      if (!lot.sold[who] || lot.over !== null || lot.panics >= MOST_PANIC) return;
      lot.panics++;
      s.panicked[who]!++;
      // There's always a moment to see it coming.
      lot.crash = Math.min(lot.crash, Math.max(now + 650, lot.crash - PANIC_MS));
    }
  },
  tick(s, now, dice) {
    s.seen = Math.max(s.seen, now);
    const lot = last(s);
    if (lot.over === null && now >= lot.crash) {
      lot.gone = true;
      lot.over = lot.crash;
    }
    if (lot.over !== null && s.lots.length < LOTS && now >= lot.over + GAP_MS) s.lots.push(open(Math.max(now, lot.over + GAP_MS) + 300, dice, s.twist));
  },
  next(s) {
    const lot = last(s);
    if (lot.over !== null) return s.lots.length < LOTS ? lot.over + GAP_MS : null;
    const droop = lot.droops.find((d) => d > s.seen);
    return droop === undefined ? lot.crash : Math.min(droop, lot.crash);
  },
  ends(s) {
    const lot = last(s);
    return s.lots.length === LOTS && lot.over !== null ? lot.over + 2_600 : s.from + LOTS * (LONGEST_MS + GAP_MS + 1_500);
  },
  view(s, _who, now) {
    const lot = last(s);
    return {
      from: s.from,
      twist: s.twist,
      lot: s.lots.length,
      now: { from: lot.from, gone: lot.gone, over: lot.over, crash: lot.over === null ? null : lot.crash, droops: lot.droops.filter((d) => d <= now + 30), sold: lot.sold, panics: lot.panics },
      purse: purse(s),
      nextFrom: lot.over !== null && s.lots.length < LOTS ? lot.over + GAP_MS : null,
    };
  },
  tally: purse,
  notes(s): Note[] {
    const best = s.lots.flatMap((lot) => Object.entries(lot.sold).map(([who, x]) => ({ kind: 'roll-best', who, n: x.pence }))).sort((a, b) => b.n - a.n)[0];
    const held = each(s.seats, (id) => s.lots.filter((lot) => lot.gone && !lot.sold[id]).length);
    return [
      ...(best ? [best] : []),
      ...Object.entries(held).flatMap(([who, n]) => (n > 0 ? [{ kind: 'roll-held', who, n }] : [])),
      ...Object.entries(s.panicked).flatMap(([who, n]) => (n > 0 ? [{ kind: 'roll-panic', who, n }] : [])),
    ];
  },
};
