import { act, newRoom, type State } from '../src/index.ts';
export * from '../src/index.ts';
export { dice, type Dice } from '../src/mini.ts';

export const T = 1_000_000;
/** A room with this many in it. */
export function room(players: number, seed = 1): State {
  let s = newRoom('BCDF', seed);
  for (let i = 1; i <= players; i++) s = act(s, null, { t: 'join', key: `phone-key-number-${i}`, name: `Lad ${i}` }, T);
  return s;
}
