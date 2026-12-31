// Find Barry. He's hiding in something, and he can't shut up. First to tap it wins the go, and then he hides again. There's
// somebody daft in all the others, and Skagrot says he's Barry.
import { counted, each, type Mini, type Note, type PlayerId, type Pub } from './mini.ts';
import { HIDING, NOT_HIM, WISDOM, type Said } from './words.ts';

export const PLACES = ['barrel', 'fridge', 'loo', 'piano', 'curtain', 'bear', 'fruity', 'table'] as const;
export type Place = (typeof PLACES)[number];
const ORCS = ['krug', 'mudgut', 'grizzock', 'snarlbottom', 'vorgash'] as const;
export type Hidden = 'barry' | 'skagrot' | 'boris' | 'rishi' | 'nigel' | 'goose' | (typeof ORCS)[number];
/** They're in there every time, with a couple of the lads. */
const REGULARS: readonly Hidden[] = ['skagrot', 'boris', 'rishi', 'nigel', 'goose'];
/** What comes out of it. Barry and Skagrot say theirs out loud. */
export const MUTTERS: Readonly<Record<Exclude<Hidden, 'barry' | 'skagrot'>, string>> = { boris: 'Crikey!', rishi: 'This is a normal fridge.', nigel: 'I’ve resigned in here.', goose: 'HONK', krug: 'Mine.', mudgut: 'Shut the door!', grizzock: 'Who’s payin’ for this?', snarlbottom: 'Do you mind?', vorgash: 'I second that!' };

/** If nobody's found him in this long, he's got away with it. */
export const GO_MS = 7_500;
/** Have a look at him. */
export const TOLD_MS = 1_900;
/** What it costs to open the wrong one. */
export const WRONG_MS = 900;
const BUBBLE_MS = 1_900;

export interface Bubble {
  id: number;
  place: Place;
  from: number;
  to: number;
  /** Barry's is the one that sounds like Barry. */
  says: string;
}
export interface Go {
  from: number;
  to: number;
  inside: Record<Place, Hidden>;
  bubbles: Bubble[];
  found: { by: PlayerId; at: number } | null;
}
export interface Look {
  id: number;
  by: PlayerId;
  place: Place;
  at: number;
  who: Hidden;
}
export interface State {
  seats: PlayerId[];
  drunk: boolean;
  of: number;
  goes: Go[];
  over: boolean;
  /** Up to when everybody's been told about the bubbles. */
  told: number;
  looks: Look[];
  nextId: number;
  outUntil: Record<PlayerId, number>;
  score: Record<PlayerId, number>;
  wrong: Record<PlayerId, number>;
  skagrot: Record<PlayerId, number>;
}
export interface View {
  no: number;
  of: number;
  from: number;
  to: number;
  bubbles: Bubble[];
  /** Null until he's been found, or he's got away with it. */
  place: Place | null;
  found: Go['found'];
  over: boolean;
  looks: Look[];
  outUntil: Record<PlayerId, number>;
  score: Record<PlayerId, number>;
}

const placeOf = (go: Go, who: Hidden): Place => PLACES.find((p) => go.inside[p] === who)!;
const isOver = (go: Go, now: number): boolean => go.found !== null || now >= go.to;
/** When the next one starts. */
const nextAt = (go: Go): number => (go.found?.at ?? go.to) + TOLD_MS;

function hide(s: State, from: number, { dice, pick, say }: Pub): void {
  const last = s.goes.at(-1);
  const was = last && placeOf(last, 'barry');
  const place = dice.pick(PLACES.filter((p) => p !== was));
  const others = [...REGULARS, ...dice.shuffle(ORCS).slice(0, 2)];
  const rest = dice.shuffle(others);
  const inside = Object.fromEntries(PLACES.map((p) => [p, p === place ? 'barry' : rest.pop()!])) as Record<Place, Hidden>;
  const go: Go = { from, to: from + GO_MS, inside, bubbles: [], found: null };
  const bubble = (who: Hidden, at: number, says: string) => go.bubbles.push({ id: s.nextId++, place: placeOf(go, who), from: Math.round(at), to: Math.round(at + BUBBLE_MS), says });
  const aloud = (who: Hidden, at: number, said: Said) => {
    bubble(who, at, said.line);
    say(said, Math.round(at), { now: true, shown: true });
  };
  // Somebody else goes first, or it'd only be a race. Not the first time, though: that's so you can see how it goes.
  let t = from + dice.between(700, 1_500);
  const helping = s.goes.length > 0 && dice.chance(s.drunk ? 0.6 : 0.4);
  if (helping) {
    aloud('skagrot', t, pick(NOT_HIM));
    t += dice.between(1_500, 2_200);
  }
  // Anything he'd say in the pub, he'd say in a barrel.
  const his = [...HIDING, ...HIDING, ...WISDOM.filter((x) => x.who === 'barry' && x.line.length < 48)];
  const mutterers = dice.shuffle(others.filter((x) => x !== 'skagrot')) as (keyof typeof MUTTERS)[];
  const quiet = s.goes.length === 0 ? 0 : s.drunk ? 3 : 2;
  for (let i = 0; i < quiet; i++) bubble(mutterers[i]!, from + dice.between(500, 3_600), MUTTERS[mutterers[i]!]);
  for (; t < go.to - 1_200; t += 2_600) aloud('barry', t, pick(his));
  go.bubbles.sort((a, b) => a.from - b.from);
  s.goes.push(go);
}

export const mini: Mini<State, View> = {
  begin({ seats, at, drunk }, pub) {
    const none = () => each(seats, () => 0);
    const s: State = { seats, drunk, of: drunk ? 5 : 4, goes: [], over: false, told: at, looks: [], nextId: 1, outUntil: none(), score: none(), wrong: none(), skagrot: none() };
    hide(s, at, pub);
    return s;
  },
  act(s, who, a, when, _now, pub) {
    const go = s.goes.at(-1)!;
    if (a.t !== 'look' || !PLACES.includes(a.place as Place) || when < go.from || isOver(go, when) || when < s.outUntil[who]!) return;
    const place = a.place as Place;
    const inside = go.inside[place];
    s.looks = [...s.looks.slice(-7), { id: s.nextId++, by: who, place, at: when, who: inside }];
    if (inside === 'barry') {
      go.found = { by: who, at: when };
      s.score[who]!++;
      pub.hush(when);
      pub.say('found', when + 150, { now: true });
      return;
    }
    s.outUntil[who] = when + WRONG_MS;
    s.wrong[who]!++;
    if (inside === 'skagrot') s.skagrot[who]!++;
    // He can't help telling you. It's him that's shouting, so it's another clue.
    if (inside === 'skagrot') pub.say('occupied', when + 100, { now: true });
    // Any of the others will tell you he's Barry, himself (the phone's got that).
    else if (!ORCS.some((x) => x === inside) && pub.dice.chance(0.7)) pub.say('cold', when + 100, { now: true });
  },
  tick(s, now, pub) {
    s.told = now;
    const go = s.goes.at(-1)!;
    if (now < nextAt(go)) return;
    if (s.goes.length < s.of) hide(s, now, pub);
    else s.over = true;
  },
  next(s) {
    const go = s.goes.at(-1)!;
    if (s.over) return null;
    const bubble = go.found ? undefined : go.bubbles.find((b) => b.from > s.told);
    return Math.min(nextAt(go), ...(bubble ? [bubble.from] : []), ...(go.found === null && s.told < go.to ? [go.to] : []));
  },
  /** Nobody knows, so it's as long as it could be. */
  ends(s) {
    const go = s.goes.at(-1)!;
    return s.over ? 0 : nextAt(go) + (s.of - s.goes.length) * (GO_MS + TOLD_MS) + 1;
  },
  view(s, _who, now) {
    const go = s.goes.at(-1)!;
    const over = isOver(go, now);
    return { no: s.goes.length, of: s.of, from: go.from, to: go.to, bubbles: go.bubbles.filter((b) => b.from <= now), place: over ? placeOf(go, 'barry') : null, found: go.found, over, looks: s.looks.filter((l) => l.at >= go.from), outUntil: s.outUntil, score: s.score };
  },
  tally: (s) => s.score,
  notes: (s): Note[] => [...counted('find-found', s.score), ...counted('find-wrong', s.wrong), ...counted('find-skagrot', s.skagrot)],
};
