// The things that happen in the middle of a round, whichever round it is. They're decided when it starts, so every phone
// can have one at the same moment. What they do to the game is done by the phone (it's upside down, it's dark, there's a
// slide in the way), and it's the same for everybody. The room only needs telling who got there first.
import type { Dice, MiniId, PlayerId } from './mini.ts';
import { GONE, PANIC, sayingIt, WISDOM, type Said } from './words.ts';

export type Kind =
  /** Susan's at the window: nobody touch anything. */
  | 'susan'
  /** Everybody shout his name. First one there gets everybody else a faceful of Barry. */
  | 'barry'
  /** Skagrot didn't use the door, and now the pub's upside down. */
  | 'wall'
  /** He's headbutted the fruit machine, and the lights have gone. */
  | 'dark'
  /** He's got the microphone, he's Prime Minister, and you're all called Keith. */
  | 'pm'
  /** Boris is stuck in the revolving door, and it's taking the building with it. */
  | 'door'
  /** Rishi's got slides. */
  | 'slides'
  /** Nigel's declared the smoking area independent. There's a border now. */
  | 'border'
  | 'goose'
  /** Three of them. */
  | 'geese'
  /** Krúg's eaten the clock. */
  | 'clock'
  /** Barry's rung Brussels, and whoever's losing gets compensation. */
  | 'brussels'
  /** Somebody's got something to say. */
  | 'wisdom';

export interface Happening {
  id: number;
  kind: Kind;
  at: number;
  ms: number;
  /** For whatever the phones have to agree about. */
  seed: number;
  said: Said | null;
  after: Said | null;
  /** Who got the goose, or shouted first, or got the compensation. */
  won: PlayerId[];
  /** Who moved in front of Susan. */
  caught: PlayerId[];
  done?: true;
}

const LASTS: Record<Kind, number> = { susan: 3_000, barry: 3_200, wall: 6_500, dark: 6_500, pm: 9_000, door: 6_000, slides: 9_000, border: 9_000, goose: 3_600, geese: 4_600, clock: 60_000, brussels: 3_400, wisdom: 3_600 };
/** What would ruin it rather than liven it up. */
const GOES_WITH: Record<MiniId, readonly Kind[]> = {
  milk: ['susan', 'barry', 'wall', 'door', 'goose', 'pm', 'clock', 'dark', 'brussels', 'geese', 'border'],
  pour: ['susan', 'barry', 'wall', 'door', 'goose', 'pm', 'clock', 'slides', 'border', 'brussels', 'geese'],
  spin: ['goose', 'pm', 'slides', 'clock', 'barry', 'wall'],
  harbour: ['susan', 'barry', 'wall', 'goose', 'pm', 'clock', 'slides', 'border', 'brussels', 'geese', 'dark'],
  hide: ['goose', 'door', 'pm', 'clock'],
  roll: ['slides', 'barry', 'goose', 'border', 'door', 'pm', 'wall'],
  order: ['susan', 'goose', 'wall', 'door', 'barry', 'pm', 'border', 'geese'],
};
const RARE: readonly Kind[] = ['geese'];

/**
 * What's going to happen between `from` and `to`. It gets worse as the night goes on: `round` is from nought. `had` is
 * what's happened already, so there's nothing twice until there's been everything.
 */
export function plan(mini: MiniId, from: number, to: number, round: number, had: string[], dice: Dice): Happening[] {
  const long = to - from;
  const many = Math.min(Math.floor(long / 9_000), 1 + Math.ceil(round / 2) + (dice.chance(0.4) ? 1 : 0));
  const out: Happening[] = [];
  let bag = GOES_WITH[mini].filter((k) => !RARE.includes(k) || dice.chance(0.3));
  const slot = (long - 11_000) / Math.max(1, many);
  let id = 1;
  /** `room` is how long there is for it, if that matters: nobody gets cut off halfway through his wisdom. */
  const add = (kind: Kind, at: (ms: number) => number, room = Infinity) => {
    const said = kind === 'wisdom' ? WISDOM.filter((x) => sayingIt(x) <= room) : kind === 'susan' ? PANIC : null;
    const unsaid = said?.filter((x) => !had.includes(x.line)) ?? [];
    const line = said ? dice.pick(unsaid.length > 0 ? unsaid : said) : null;
    if (line) had.push(line.line);
    const ms = kind === 'wisdom' ? sayingIt(line!) : LASTS[kind];
    out.push({ id: id++, kind, at: Math.round(at(ms)), ms, seed: dice.below(1_000_000), said: line, after: kind === 'susan' ? dice.pick(GONE) : null, won: [], caught: [] });
  };
  for (let i = 0; i < many && bag.length > 0; i++) {
    const at = from + 5_500 + slot * (i + dice.between(0.05, 0.6));
    const fresh = bag.filter((k) => !had.includes(`happening.${k}`));
    const kind = dice.pick(fresh.length > 0 ? fresh : bag);
    bag = bag.filter((k) => k !== kind);
    had.push(`happening.${kind}`);
    add(kind, () => at);
  }
  // And he's always got something to say, somewhere there's a gap.
  const gaps = [...out.map((h) => ({ from: h.at + Math.min(h.ms, 9_000) + (h.after ? sayingIt(h.after) : 600), to: 0 })), { from: from + 1_500, to: 0 }]
    .map((g) => ({ from: g.from, to: Math.min(...out.map((h) => h.at).filter((t) => t > g.from), to - 3_000) - 400 }))
    .filter((g) => g.to - g.from > LASTS.wisdom);
  if (gaps.length > 0 && mini !== 'hide') {
    const g = dice.pick(gaps);
    add('wisdom', (ms) => dice.between(g.from, g.to - ms), g.to - g.from);
  }
  return out.sort((a, b) => a.at - b.at);
}
