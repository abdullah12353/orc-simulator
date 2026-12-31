// Order! Order! Two orcs both say the bar stool's theirs, so it's gone to Parliament. Whoever shouts IT'S and MINE the
// most gets it. But when the Speaker bellows ORDER, anybody still shouting is thrown out of the House for a bit.
import { counted, each, isNumber, type Mini, type PlayerId } from './mini.ts';

export const MS = 32_000;
/** How long you've got to shut up. */
export const GRACE_MS = 480;
export const OUT_MS = 1_800;
/** What it costs you. */
export const THROWN_OUT = 6;
/** Nobody's got more thumbs than this. */
const FASTEST = 16;

export interface Spell {
  from: number;
  to: number;
  kind: 'order' | 'nearly';
  says: string;
  /** Somebody at the table asked for it, rather than the Speaker. */
  by?: PlayerId;
}
export const NEARLY: readonly string[] = ['ORDERRR… a pie, please.', 'ORDURE! Who trod it in?', 'ORDNANCE! Sorry. Dropped it.', 'ORDINARILY I’d say something.', 'BORDER! We need one. Round my chips.', 'HOARDER! Look at his shed.'];
const ORDERS: readonly string[] = ['ORDER!', 'ORDEEEER!', 'ORDER! ORDER!', 'OI! ORDER!'];

export interface State {
  seats: PlayerId[];
  from: number;
  ends: number;
  spells: Spell[];
  shouts: Record<PlayerId, number>;
  thrown: Record<PlayerId, number>;
  points: Record<PlayerId, number>;
  outUntil: Record<PlayerId, number>;
  lastAt: Record<PlayerId, number>;
}
export interface View extends Omit<State, 'seats' | 'lastAt'> {}

/** `points`: everybody's got three points of order, not one. `krug`: the Speaker can't stop. */
export const TWISTS = ['points', 'krug'] as const;

export const mini: Mini<State, View> = {
  begin({ seats, at, dice, twist }) {
    const spells: Spell[] = [];
    const calls = twist === 'krug' ? 0.55 : 1;
    let nearly = dice.shuffle(NEARLY);
    for (let t = at + dice.between(2_600, 4_000); t < at + MS - 2_400; ) {
      const kind = spells.length > 0 && dice.chance(0.34) && nearly.length > 0 ? 'nearly' : 'order';
      const ms = kind === 'order' ? dice.between(1_100, 2_300) : 1_300;
      spells.push({ from: Math.round(t), to: Math.round(t + ms), kind, says: kind === 'order' ? dice.pick(ORDERS) : nearly[0]! });
      if (kind === 'nearly') nearly = nearly.slice(1);
      t += ms + dice.between(1_500, 4_300) * calls;
    }
    const none = () => each(seats, () => 0);
    return { seats, from: at, ends: at + MS, spells, shouts: none(), thrown: none(), points: each(seats, () => (twist === 'points' ? 3 : 1)), outUntil: none(), lastAt: each(seats, () => at) };
  },
  act(s, who, a, when) {
    if (when < s.from || when > s.ends + 400) return;
    if (a.t === 'shout') {
      // Counted on the phone, a handful at a time.
      if (!isNumber(a.n) || a.n < 1 || when < s.outUntil[who]!) return;
      const most = Math.ceil(((when - s.lastAt[who]!) / 1000) * FASTEST) + 2;
      s.shouts[who]! += Math.min(Math.floor(a.n), most);
      s.lastAt[who] = when;
    } else if (a.t === 'caught') {
      // His own phone's told on him: he was still at it.
      if (when < s.outUntil[who]! || !s.spells.some((x) => x.kind === 'order' && x.by !== who && x.from <= when && when <= x.to + 700)) return;
      s.shouts[who] = Math.max(0, s.shouts[who]! - THROWN_OUT);
      s.thrown[who]!++;
      s.outUntil[who] = when + OUT_MS;
    } else if (a.t === 'point' && s.points[who]! > 0) {
      const from = when + 120;
      if (from > s.ends - 1_000 || s.spells.some((x) => x.from < from + 1_900 && from < x.to + 500)) return;
      s.points[who]!--;
      s.spells = [...s.spells, { from, to: from + 1_400, kind: 'order' as const, says: 'POINT OF ORDER!', by: who }].sort((x, y) => x.from - y.from);
    }
  },
  tick() {},
  next: () => null,
  ends: (s) => s.ends + 500,
  view: ({ from, ends, spells, shouts, thrown, points, outUntil }) => ({ from, ends, spells, shouts, thrown, points, outUntil }),
  tally: (s) => s.shouts,
  notes: (s) => [...counted('order-thrown', s.thrown), ...counted('order-shouts', s.shouts)],
  gift(s, who) {
    s.points[who]!++;
    return true;
  },
};
