// Pull Yourself Together. Everybody gets the same orders in the same order, and pulls as many as he can. Pull hard and
// it's quick and all froth; pull soft and it's a proper pint and it takes a week. The pulling itself happens on the phone
// (./beer.ts, which is the same sums for everybody), and only the finished pint comes here to be judged.
import { counted, each, isNumber, isRival, type Mini, type PlayerId } from './mini.ts';

export const MS = 42_000;
/** Good enough to buy you a bit of sabotage. */
export const PROPER = 7;

export interface Order {
  /** Whose it is. */
  who: 'barry' | 'krug' | 'mudgut' | 'snarlbottom' | 'skagrot' | 'grizzock' | 'vorgash';
  says: string;
  /** How much of the glass, out of 1. */
  beer: number;
  foam: number;
}
export const ORDERS: readonly Order[] = [
  { who: 'barry', says: 'Proper pint. Proper head.', beer: 0.8, foam: 0.14 },
  { who: 'krug', says: 'Just the bubbles.', beer: 0.28, foam: 0.6 },
  { who: 'mudgut', says: 'Half beer, half cloud.', beer: 0.5, foam: 0.36 },
  { who: 'snarlbottom', says: 'A half. No froth. No fingers.', beer: 0.48, foam: 0.05 },
  { who: 'skagrot', says: 'Full. No, FULLER.', beer: 0.92, foam: 0.07 },
  { who: 'grizzock', says: 'Flat. Like me mam’s sofa.', beer: 0.82, foam: 0.03 },
  { who: 'vorgash', says: 'A big head. Like mine.', beer: 0.62, foam: 0.32 },
];

export type Trick = 'elbow' | 'barrel' | 'phone';
const TRICKS: readonly Trick[] = ['elbow', 'barrel', 'phone'];
/** How long each one lasts on the phone it lands on. */
export const TRICK_MS: Record<Trick, number> = { elbow: 900, barrel: 3_200, phone: 6_000 };

export interface Pint {
  n: number;
  points: number;
  beer: number;
  foam: number;
}
export interface State {
  seats: PlayerId[];
  from: number;
  ends: number;
  twist: string | null;
  orders: Order[];
  pints: Record<PlayerId, Pint[]>;
  lastAt: Record<PlayerId, number>;
  tricks: Record<PlayerId, Trick[]>;
  played: { id: number; by: PlayerId; on: PlayerId; trick: Trick; at: number }[];
  spilled: Record<PlayerId, number>;
  nextId: number;
}
export interface View extends Pick<State, 'from' | 'ends' | 'twist' | 'orders' | 'pints' | 'played'> {
  tricks: Trick[];
}
/** `krug`: it's his round. `leak`: there's a hole in every glass. */
export const TWISTS = ['krug', 'leak'] as const;

export function judge(order: Order, beer: number, foam: number, spilled: number): number {
  const out = Math.abs(beer - order.beer) + 0.8 * Math.abs(foam - order.foam);
  return Math.max(0, Math.min(10, Math.round(10.6 - out * 30)) - Math.min(4, Math.ceil(spilled * 12)));
}
/** They go round again, if he's that quick. */
export const nth = (orders: readonly Order[], n: number): Order => orders[n % orders.length]!;
export const total = (pints: readonly Pint[]): number => pints.reduce((n, p) => n + p.points, 0);

export const mini: Mini<State, View> = {
  begin({ seats, at, dice, twist }) {
    const orders: Order[] = [];
    // Barry's first. It's his pub.
    while (orders.length < 14) orders.push(...(orders.length === 0 ? [ORDERS[0]!, ...dice.shuffle(ORDERS.slice(1))] : dice.shuffle(ORDERS)));
    return {
      seats,
      from: at,
      ends: at + MS,
      twist,
      orders: twist === 'krug' ? orders.map(() => ORDERS[1]!) : orders,
      pints: each(seats, () => []),
      lastAt: each(seats, () => at),
      tricks: each(seats, () => []),
      played: [],
      spilled: each(seats, () => 0),
      nextId: 1,
    };
  },
  act(s, who, a, when, _now, dice) {
    if (when < s.from || when > s.ends + 300) return;
    if (a.t === 'serve') {
      const mine = s.pints[who]!;
      if (a.n !== mine.length || !isNumber(a.beer) || !isNumber(a.foam) || !isNumber(a.spilled) || when - s.lastAt[who]! < 700) return;
      const order = nth(s.orders, mine.length);
      const [beer, foam, spilled] = [a.beer, a.foam, a.spilled].map((x) => Math.max(0, Math.min(1.1, x))) as [number, number, number];
      const points = judge(order, beer, foam, spilled);
      mine.push({ n: mine.length, points, beer, foam });
      s.lastAt[who] = when;
      s.spilled[who]! += spilled;
      if (points >= PROPER && s.tricks[who]!.length < 3) s.tricks[who]!.push(dice.pick(TRICKS));
    } else if (a.t === 'trick') {
      if (!isRival(s.seats, who, a.on)) return;
      const trick = s.tricks[who]!.shift();
      if (trick) s.played = [...s.played.slice(-7), { id: s.nextId++, by: who, on: a.on, trick, at: when }];
    }
  },
  tick() {},
  next: () => null,
  // The last one's still being handed over when the bell goes.
  ends: (s) => s.ends + 500,
  view: ({ from, ends, twist, orders, pints, played, tricks }, who) => ({ from, ends, twist, orders, pints, played, tricks: tricks[who] ?? [] }),
  tally: (s) => each(s.seats, (id) => total(s.pints[id]!)),
  notes: (s) => [
    ...counted('pour-spilled', each(s.seats, (id) => Math.round(s.spilled[id]! * 10) / 10)),
    ...counted('pour-pints', each(s.seats, (id) => s.pints[id]!.length)),
    ...counted('pour-perfect', each(s.seats, (id) => s.pints[id]!.filter((p) => p.points === 10).length)),
    ...counted('pour-awful', each(s.seats, (id) => s.pints[id]!.filter((p) => p.points <= 1).length)),
  ],
  gift(s, who) {
    if (s.tricks[who]!.length >= 3) return false;
    s.tricks[who]!.push('barrel');
    return true;
  },
};
