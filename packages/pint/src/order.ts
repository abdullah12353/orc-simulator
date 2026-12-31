// Order! Order! Everybody says the bar stool's his, so it's gone to Parliament. Tap like mad, and stop when the Speaker
// shouts ORDER. The Speaker's Barry. Nobody voted for it.
import { counted, each, isNumber, type Mini, type PlayerId } from './mini.ts';
import { NEARLY, ORDERS } from './words.ts';

export const MS = 22_000;
/** How long you've got to shut up. */
export const GRACE_MS = 480;
export const OUT_MS = 1_500;
/** What it costs you. */
export const THROWN_OUT = 10;
/** Nobody's got more thumbs than this. */
const FASTEST = 16;

export interface Spell {
  from: number;
  to: number;
  /** `nearly` only sounds like it. */
  kind: 'order' | 'nearly';
  says: string;
}
export interface State {
  seats: PlayerId[];
  from: number;
  ends: number;
  spells: Spell[];
  shouts: Record<PlayerId, number>;
  thrown: Record<PlayerId, number>;
  outUntil: Record<PlayerId, number>;
  lastAt: Record<PlayerId, number>;
}
export interface View extends Omit<State, 'seats' | 'lastAt'> {}

export const mini: Mini<State, View> = {
  begin({ seats, at, drunk }, { dice, pick, say }) {
    const spells: Spell[] = [];
    for (let t = at + dice.between(2_400, 3_600); t < at + MS - 2_200; ) {
      // The first one's always real, so everybody knows what it sounds like.
      const kind = spells.length > 0 && spells.at(-1)!.kind === 'order' && dice.chance(drunk ? 0.55 : 0.4) ? 'nearly' : 'order';
      const ms = kind === 'order' ? dice.between(1_300, 2_300) : 1_700;
      const said = pick(kind === 'order' ? ORDERS : NEARLY);
      spells.push({ from: Math.round(t), to: Math.round(t + ms), kind, says: said.line });
      say(said, Math.round(t), { now: true, shown: true });
      t += ms + (drunk ? dice.between(1_150, 2_200) : dice.between(1_300, 2_700));
    }
    const none = () => each(seats, () => 0);
    return { seats, from: at, ends: at + MS, spells, shouts: none(), thrown: none(), outUntil: none(), lastAt: each(seats, () => at) };
  },
  act(s, who, a, when, _now, pub) {
    if (when < s.from || when > s.ends + 400) return;
    if (a.t === 'shout') {
      // Counted on the phone, a handful at a time.
      if (!isNumber(a.n) || a.n < 1 || when < s.outUntil[who]!) return;
      const most = Math.ceil(((when - s.lastAt[who]!) / 1000) * FASTEST) + 2;
      s.shouts[who]! += Math.min(Math.floor(a.n), most);
      s.lastAt[who] = when;
    } else if (a.t === 'caught') {
      // His own phone's told on him: he was still at it.
      const spell = s.spells.find((x) => x.kind === 'order' && x.from <= when && when <= x.to + 700);
      if (when < s.outUntil[who]! || !spell) return;
      s.shouts[who] = Math.max(0, s.shouts[who]! - THROWN_OUT);
      s.thrown[who]!++;
      s.outUntil[who] = when + OUT_MS;
      pub.say('thrown', Math.max(when, spell.from + 1_100), { now: true });
    }
  },
  tick() {},
  next: () => null,
  ends: (s) => s.ends + 500,
  view: ({ from, ends, spells, shouts, thrown, outUntil }) => ({ from, ends, spells, shouts, thrown, outUntil }),
  tally: (s) => s.shouts,
  notes: (s) => [...counted('order-thrown', s.thrown), ...counted('order-shouts', s.shouts)],
};
