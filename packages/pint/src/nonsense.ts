// The things that go wrong with the pub, once everybody's had a few. They're only ever daft: whatever you were doing, you're
// still doing it, but it might be upside down. They're decided when a round starts, so every phone has one at the same
// moment.
import type { Dice, MiniId } from './mini.ts';

export type Kind =
  /** Skagrot didn't use the door, and now the pub's upside down. */
  | 'wall'
  /** He's headbutted the fruit machine, and the lights have gone. */
  | 'dark'
  /** He's got the microphone, he's Prime Minister, and you're all called Keith. */
  | 'pm'
  /** Boris is stuck in the revolving door, and it's taking the building with it. */
  | 'door'
  /** Three of them, on their way through. */
  | 'geese'
  /** Krúg's eaten the clock. */
  | 'clock';

export interface Happening {
  id: number;
  kind: Kind;
  at: number;
  ms: number;
  /** For whatever the phones have to agree about. */
  seed: number;
}

const LASTS: Record<Kind, number> = { wall: 7_000, dark: 7_000, pm: 9_000, door: 6_000, geese: 5_500, clock: 60_000 };
/** What would ruin it rather than liven it up. */
const GOES_WITH: Record<MiniId, readonly Kind[]> = {
  milk: ['wall', 'dark', 'pm', 'door', 'geese', 'clock'],
  drink: ['wall', 'pm', 'geese', 'clock'],
  find: ['wall', 'dark', 'pm', 'door', 'geese'],
  order: ['wall', 'pm', 'door', 'geese', 'clock'],
};

/** What's going to happen in a round that starts at `from`. `had` is what's happened already, so it's a while before there's one again. */
export function plan(mini: MiniId, from: number, had: string[], dice: Dice): Happening {
  const fresh = GOES_WITH[mini].filter((k) => !had.includes(`happening.${k}`));
  const kind = dice.pick(fresh.length > 0 ? fresh : GOES_WITH[mini]);
  had.push(`happening.${kind}`);
  return { id: 1, kind, at: Math.round(from + dice.between(4_000, 8_000)), ms: LASTS[kind], seed: dice.below(1_000_000) };
}
