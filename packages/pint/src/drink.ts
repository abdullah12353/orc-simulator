// Down in One. Hold to drink, and let go when Susan looks. First to the bottom wins. Other things come to the window as
// well, and nobody has to stop for a goose.
import { counted, each, type Mini, type Note, type PlayerId } from './mini.ts';

/** If nobody's finished by now, it's whoever's nearest. */
export const MS = 26_000;
/** How much comes back up if she sees you. */
export const SPAT = 0.16;
export const OUT_MS = 1_300;
/** How long a phone's got to say he let go, before it's taken that he didn't. */
const LAG_MS = 350;
/** Long enough to enjoy it. */
const BELCH_MS = 2_000;

export type AtTheWindow = 'susan' | 'goose' | 'skagrot' | 'boris';
const HARMLESS: readonly AtTheWindow[] = ['goose', 'skagrot', 'boris'];
export interface Look {
  id: number;
  who: AtTheWindow;
  from: number;
  to: number;
}
export interface State {
  seats: PlayerId[];
  from: number;
  ends: number;
  looks: Look[];
  /** How long you've got to put it down. */
  grace: number;
  /** How much of a pint goes down in a millisecond. */
  rate: number;
  /** How much he's had, up to when he last picked it up. A whole pint's 1. */
  had: Record<PlayerId, number>;
  /** When he picked it up, if he's still drinking. */
  since: Record<PlayerId, number | null>;
  outUntil: Record<PlayerId, number>;
  caught: Record<PlayerId, number>;
  doneAt: Record<PlayerId, number | null>;
}
export interface View extends Omit<State, 'seats'> {}

type Holding = Pick<State, 'looks' | 'grace' | 'rate' | 'had' | 'since'>;
/** When she'll have him, if he doesn't put it down, or null. */
export function seenAt(s: Holding, who: PlayerId): number | null {
  const since = s.since[who];
  if (since == null) return null;
  // She's as good as gone for the last bit of it, because everybody's clock's a bit out.
  const look = s.looks.find((l) => l.who === 'susan' && l.to - 150 > since);
  return look ? Math.max(since, look.from + s.grace) : null;
}
const emptyAt = (s: Holding, who: PlayerId): number | null => (s.since[who] == null ? null : Math.ceil(s.since[who]! + (1 - s.had[who]!) / s.rate));
/** How much he's had by now. */
export const drunk = (s: Holding, who: PlayerId, now: number): number => Math.max(0, Math.min(1, s.had[who]! + (s.since[who] == null ? 0 : Math.max(0, now - s.since[who]!) * s.rate)));

/** Whatever happened to him by `by`. */
function settle(s: State, who: PlayerId, by: number): 'done' | 'caught' | null {
  const [seen, empty] = [seenAt(s, who) ?? Infinity, emptyAt(s, who) ?? Infinity];
  if (Math.min(seen, empty) > by) return null;
  if (empty <= seen) {
    [s.had[who], s.since[who], s.doneAt[who]] = [1, null, empty];
    s.ends = Math.min(s.ends, empty + BELCH_MS);
    return 'done';
  }
  s.had[who] = Math.max(0, drunk(s, who, seen) - SPAT);
  s.since[who] = null;
  s.outUntil[who] = seen + OUT_MS;
  s.caught[who]!++;
  return 'caught';
}
const firstDone = (s: State): number => Math.min(...s.seats.map((id) => s.doneAt[id] ?? Infinity));

export const mini: Mini<State, View> = {
  begin({ seats, at, drunk }, { dice, say }) {
    const looks: Look[] = [];
    let harmless = dice.shuffle(HARMLESS);
    for (let t = at + dice.between(2_000, 3_200); t < at + MS - 1_500; ) {
      // The first one's always her, so everybody knows what it looks like.
      const who = looks.length > 0 && looks.at(-1)!.who === 'susan' && dice.chance(0.45) ? harmless[0]! : 'susan';
      if (who !== 'susan') harmless = [...harmless.slice(1), who];
      const ms = who === 'susan' ? dice.between(1_300, 2_500) : 1_100;
      looks.push({ id: looks.length, who, from: Math.round(t), to: Math.round(t + ms) });
      if (who === 'susan') say('looking', Math.round(t) + 100);
      else if (dice.chance(0.6)) say('fake', Math.round(t) + 250);
      t += ms + (drunk ? dice.between(900, 2_300) : dice.between(1_400, 3_200));
    }
    const none = () => each(seats, () => 0);
    return { seats, from: at, ends: at + MS, looks, grace: drunk ? 550 : 700, rate: 1 / (drunk ? 8_000 : 9_500), had: none(), since: each(seats, () => null), outUntil: none(), caught: none(), doneAt: each(seats, () => null) };
  },
  act(s, who, a, when, _now, pub) {
    if (when < s.from || when > s.ends || s.doneAt[who] !== null) return;
    const tell = (what: ReturnType<typeof settle>) => what && pub.say(what, when + 100, { now: true });
    if (a.t === 'down') {
      if (s.since[who] !== null || when < s.outUntil[who]!) return;
      s.since[who] = when;
      tell(settle(s, who, when));
    } else if (a.t === 'up' && s.since[who] !== null) {
      tell(settle(s, who, when));
      if (s.since[who] === null) return;
      s.had[who] = drunk(s, who, when);
      s.since[who] = null;
    }
  },
  tick(s, now, pub) {
    for (const who of s.seats) {
      const what = settle(s, who, now - LAG_MS);
      if (what) pub.say(what, now, { now: true });
    }
  },
  next(s) {
    const due = s.seats.flatMap((id) => [seenAt(s, id), emptyAt(s, id)]).filter((t) => t !== null);
    return due.length > 0 ? Math.min(...due) + LAG_MS : null;
  },
  ends: (s) => s.ends,
  view: ({ seats: _, ...s }) => s,
  /** Out of a hundred. If two of them got there, it's whoever was first. */
  tally: (s) => each(s.seats, (id) => (s.doneAt[id] !== null && s.doneAt[id] === firstDone(s) ? 100 : Math.min(99, Math.floor(drunk(s, id, s.ends) * 100)))),
  notes(s): Note[] {
    const slow = s.seats.filter((id) => s.had[id]! < 0.5).map((who) => ({ kind: 'drink-slow', who, n: Math.round((1 - s.had[who]!) * 100) }));
    const won = s.seats.filter((id) => s.doneAt[id] !== null && s.doneAt[id] === firstDone(s)).map((who) => ({ kind: 'drink-done', who, n: Math.round((s.doneAt[who]! - s.from) / 1000) }));
    return [...counted('drink-caught', s.caught), ...won, ...slow];
  },
};
