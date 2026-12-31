// Taking Back Control. Everybody's got a harbour, and the same boats turn up at all of them. Swipe one in, or swipe it
// back out to sea, going by the regulations on the wall. New ones keep going up, they contradict the old ones, and
// whichever's newest wins. If you can't face it, there's always the Rwanda scheme: it costs a fortune, the plane never
// takes off, and the boat's back in a minute with a lawyer.
//
// Barry's lost his boat, and it's in there somewhere. It's always let in, whatever it says on the wall.
import { counted, dice as roll, each, isRival, type Dice, type Mini, type PlayerId } from './mini.ts';

export const MS = 46_000;
export const CARGOES = ['cheese', 'sausages', 'wine', 'fish', 'flamingo', 'goose', 'pie'] as const;
export const HULLS = ['red', 'blue', 'green'] as const;
export type Cargo = (typeof CARGOES)[number];
export type Hull = (typeof HULLS)[number];

export interface Boat {
  id: number;
  cargo: Cargo;
  hull: Hull;
  /** It's got a Form 27B, or it hasn't. */
  form: boolean;
  /** `barry` is his. `bote` is Skagrot, who says he's Barry. */
  whose?: 'barry' | 'bote';
  /** It's been to the airport. */
  back?: true;
}
export interface Rule {
  id: number;
  at: number;
  key: 'all' | 'cargo' | 'hull' | 'form';
  value: string;
  in: boolean;
  text: string;
  /** Whoever passed it, if it wasn't the government. */
  by: PlayerId | null;
}
/** This many right on the trot and you can pass a law yourself. */
export const STREAK = 5;
export const BARRYS = 3;
const RWANDA_MILLIONS = 58;
/** The ink's still wet: either answer will do. */
const WET_MS = 900;

interface Stamped {
  id: number;
  to: 'in' | 'out' | 'rwanda';
  right: boolean | null;
  points: number;
  said: string;
}
export interface State {
  seats: PlayerId[];
  from: number;
  ends: number;
  /** The boats never run out, however fast he is, and the nth one's the same at every harbour. */
  seed: number;
  sent: Record<PlayerId, number>;
  queue: Record<PlayerId, Boat[]>;
  rules: Record<PlayerId, Rule[]>;
  arrivals: { at: number; whose: 'barry' | 'bote' }[];
  /** Which of Barry's boats have been let in, and who by. */
  home: Record<number, PlayerId>;
  score: Record<PlayerId, number>;
  streak: Record<PlayerId, number>;
  laws: Record<PlayerId, number>;
  last: Record<PlayerId, Stamped | null>;
  did: { wrong: Record<PlayerId, number>; millions: Record<PlayerId, number>; barry: Record<PlayerId, number>; bote: Record<PlayerId, number>; sank: Record<PlayerId, number> };
  nextId: number;
}
export interface View {
  from: number;
  ends: number;
  queue: Boat[];
  /** The ones up now and the ones that are coming, so the phone can put them up on time. */
  rules: Rule[];
  score: Record<PlayerId, number>;
  streak: number;
  laws: number;
  last: Stamped | null;
  home: Record<number, PlayerId>;
  millions: number;
}
/** `tide`: they change twice as often. `botes`: it's nearly all Skagrot. */
export const TWISTS = ['tide', 'botes'] as const;

const NAMED: Record<Cargo, string> = { cheese: 'cheese', sausages: 'sausages', wine: 'wine', fish: 'fish', flamingo: 'flamingos', goose: 'geese', pie: 'pies' };
const say = (key: Rule['key'], value: string, yes: boolean, turned: boolean, dice: Dice): string => {
  if (key === 'all') return yes ? 'Let everything in. It’s called freedom.' : 'Nothing gets in. That’s also called freedom.';
  const what = key === 'cargo' ? NAMED[value as Cargo] : key === 'hull' ? `${value} boats` : value === 'yes' ? 'boats with a form' : 'boats with no form';
  const What = what[0]!.toUpperCase() + what.slice(1);
  if (turned) return yes ? dice.pick([`${What} are fine. We never said they weren’t.`, `${What} are back in. It’s not a U-turn.`]) : dice.pick([`No ${what}. We’ve always said so.`, `${What} are banned again. Sovereignty.`]);
  return yes ? dice.pick([`${What} get in. Brussels hates it.`, `${What} are patriotic. Let them in.`]) : dice.pick([`No ${what}. Not on my watch.`, `${What} go back. They know why.`]);
};
/** What's in a boat's favour, and what isn't: "cheese" is one thing, so it reads right either way. */
const plural = (text: string): string => text.replace(/^(Cheese|Wine|Fish) are/, '$1 is').replace(/^(Cheese|Wine|Fish) get /, '$1 gets ').replace(/^(Cheese|Wine|Fish) go /, '$1 goes ').replace(/We never said they weren’t/, 'We never said otherwise');

const matches = (r: Rule, b: Boat): boolean => r.key === 'all' || (r.key === 'cargo' ? b.cargo === r.value : r.key === 'hull' ? b.hull === r.value : (b.form ? 'yes' : 'no') === r.value);
/** What's on the wall at `at`, newest first. A rule about everything covers up whatever was there before, and there's only room for three on top of it. */
export function wall(rules: readonly Rule[], at: number): Rule[] {
  const up = rules.filter((r) => r.at <= at).sort((a, b) => b.at - a.at || b.id - a.id);
  const all = up.findIndex((r) => r.key === 'all');
  const newer = (all < 0 ? up : up.slice(0, all)).slice(0, 3);
  return all < 0 ? newer : [...newer, up[all]!];
}
/** Whether it gets in, and which rule says so. */
export function verdict(rules: readonly Rule[], b: Boat, at: number): { in: boolean; rule: Rule | null } {
  if (b.whose) return { in: b.whose === 'barry', rule: null };
  const rule = wall(rules, at).find((r) => matches(r, b)) ?? null;
  return { in: rule?.in ?? true, rule };
}

/** How many are waiting at each harbour. */
const WAITING = 8;
/** Their numbers start well clear of Barry's. */
function nth(seed: number, n: number): Boat {
  const d = roll({ rng: seed + n * 7919 });
  return { id: 1_000 + n, cargo: d.pick(CARGOES), hull: d.pick(HULLS), form: d.chance(0.5) };
}

export const mini: Mini<State, View> = {
  begin({ seats, at, dice, twist }) {
    let id = 1;
    const rules: Rule[] = [{ id: id++, at: at - 2, key: 'all', value: '', in: dice.chance(0.5), text: '', by: null }];
    rules[0]!.text = say('all', '', rules[0]!.in, false, dice);
    const add = (when: number) => {
      const up = wall(rules, when);
      const old = up.find((r) => r.key !== 'all');
      if (rules.length > 3 && dice.chance(0.2)) {
        const yes = !up.at(-1)!.in;
        rules.push({ id: id++, at: when, key: 'all', value: '', in: yes, text: say('all', '', yes, false, dice), by: null });
      } else if (old && dice.chance(0.3)) {
        rules.push({ ...old, id: id++, at: when, in: !old.in, text: plural(say(old.key, old.value, !old.in, true, dice)) });
      } else {
        const key = dice.pick(['cargo', 'cargo', 'hull', 'form'] as const);
        const taken = up.filter((r) => r.key === key).map((r) => r.value);
        const value = dice.pick((key === 'cargo' ? CARGOES : key === 'hull' ? HULLS : ['yes', 'no']).filter((v) => !taken.includes(v)));
        // Something that changes nothing isn't worth putting up.
        const yes = dice.chance(0.8) ? !up.at(-1)!.in : dice.chance(0.5);
        rules.push({ id: id++, at: when, key, value, in: yes, text: plural(say(key, value, yes, false, dice)), by: null });
      }
    };
    add(at - 1);
    const every = twist === 'tide' ? 4_300 : 7_300;
    for (let t = at + every; t < at + MS - 3_000; t += every) add(Math.round(t));
    const seed = dice.below(1_000_000);
    const none = () => each(seats, () => 0);
    const extra = twist === 'botes' ? [0.12, 0.3, 0.45, 0.62, 0.85] : [0.45];
    return {
      seats,
      from: at,
      ends: at + MS,
      seed,
      sent: each(seats, () => WAITING),
      queue: each(seats, () => Array.from({ length: WAITING }, (_, n) => nth(seed, n))),
      rules: each(seats, () => rules.map((r) => ({ ...r }))),
      arrivals: [...[dice.between(0.2, 0.3), dice.between(0.68, 0.78)].map((x) => ({ at: Math.round(at + x * MS), whose: 'barry' as const })), ...extra.map((x) => ({ at: Math.round(at + x * MS), whose: 'bote' as const }))].sort((a, b) => a.at - b.at),
      home: {},
      score: none(),
      streak: none(),
      laws: none(),
      last: each(seats, () => null),
      did: { wrong: none(), millions: none(), barry: none(), bote: none(), sank: none() },
      nextId: id,
    };
  },

  act(s, who, a, when, _now, dice) {
    if (when < s.from || when > s.ends) return;
    const queue = s.queue[who]!;
    if (a.t === 'law') {
      if (!isRival(s.seats, who, a.on) || s.laws[who]! < 1) return;
      s.laws[who]!--;
      const his = s.rules[a.on]!;
      const at = when + 250;
      // It's about something he's got coming, and it's the opposite of whatever he thought.
      const b = s.queue[a.on]!.slice(1, 5).find((x) => !x.whose) ?? s.queue[a.on]![0]!;
      const key = dice.pick(['cargo', 'hull'] as const);
      const yes = !verdict(his, b, at).in;
      his.push({ id: s.nextId++, at, key, value: b[key], in: yes, text: plural(say(key, b[key], yes, true, dice)), by: who });
      return;
    }
    const b = queue[0];
    if (a.t !== 'stamp' || !b || a.id !== b.id || (a.to !== 'in' && a.to !== 'out' && a.to !== 'rwanda')) return;
    queue.shift();
    queue.push(nth(s.seed, s.sent[who]!++));
    const done = (right: boolean | null, points: number, said: string) => {
      s.score[who]! += points;
      s.last[who] = { id: b.id, to: a.to as Stamped['to'], right, points, said };
      if (right === null) return;
      if (!right) s.did.wrong[who]!++;
      s.streak[who] = right ? s.streak[who]! + 1 : 0;
      if (s.streak[who]! >= STREAK) {
        s.streak[who] = 0;
        s.laws[who] = Math.min(2, s.laws[who]! + 1);
      }
    };
    if (a.to === 'rwanda') {
      s.did.millions[who]! += RWANDA_MILLIONS;
      if (!b.back) queue.splice(4, 0, { ...b, back: true });
      return done(null, 0, b.back ? `Another £${RWANDA_MILLIONS} million. It’s in a hotel now.` : `£${RWANDA_MILLIONS} million. Flight cancelled.`);
    }
    if (b.whose === 'barry') {
      if (a.to === 'out') {
        s.did.sank[who]!++;
        return done(false, -2, 'THAT WAS ME BOAT!');
      }
      if (s.home[b.id]) return done(null, 0, 'He’s already got one.');
      s.home[b.id] = who;
      s.did.barry[who]!++;
      return done(true, BARRYS, 'ME BOAT! ME LOVELY BOAT!');
    }
    if (b.whose === 'bote') {
      if (a.to === 'out') return done(true, 1, 'It’s Skagrot. He’s furious.');
      s.did.bote[who]!++;
      return done(false, -2, 'That was Skagrot. He’s in the country now.');
    }
    const yes = a.to === 'in';
    const now = verdict(s.rules[who]!, b, when);
    if (yes === now.in || yes === verdict(s.rules[who]!, b, when - WET_MS).in) return done(true, 1, '');
    return done(false, -1, now.rule?.text ?? '');
  },

  tick(s, now) {
    while (s.arrivals[0] && s.arrivals[0].at <= now) {
      const { whose } = s.arrivals.shift()!;
      const boat: Boat = { id: s.nextId++, cargo: 'fish', hull: 'blue', form: false, whose };
      // Behind whatever he's got his thumb on, and the same number for everybody.
      for (const id of s.seats) s.queue[id]!.splice(1, 0, { ...boat });
    }
  },
  next: (s) => s.arrivals[0]?.at ?? null,
  ends: (s) => s.ends + 300,
  view: (s, who) => ({
    from: s.from,
    ends: s.ends,
    queue: (s.queue[who] ?? []).slice(0, 6),
    rules: s.rules[who] ?? [],
    score: s.score,
    streak: s.streak[who] ?? 0,
    laws: s.laws[who] ?? 0,
    last: s.last[who] ?? null,
    home: s.home,
    millions: s.did.millions[who] ?? 0,
  }),
  tally: (s) => s.score,
  notes: (s) => [
    ...counted('harbour-wrong', s.did.wrong),
    ...counted('harbour-rwanda', s.did.millions),
    ...counted('harbour-barry', s.did.barry),
    ...counted('harbour-bote', s.did.bote),
    ...counted('harbour-sank', s.did.sank),
  ],
  gift(s, who) {
    s.laws[who]!++;
    return true;
  },
};
