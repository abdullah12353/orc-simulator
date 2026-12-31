import { act, newRoom, type Pub, type State } from '../src/index.ts';
import { dice } from '../src/mini.ts';
export * from '../src/index.ts';
export { dice, type Dice } from '../src/mini.ts';

export const T = 1_000_000;
/** A room with this many in it. */
export function room(players: number, seed = 1): State {
  let s = newRoom('BCDF', seed);
  for (let i = 1; i <= players; i++) s = act(s, null, { t: 'join', key: `phone-key-number-${i}`, name: `Lad ${i}` }, T);
  return s;
}
/** A pub with nobody in it, for one round by itself. It remembers what it was asked to say. */
export function quietPub(seed: number): Pub & { said: string[] } {
  const d = dice({ rng: seed });
  const said: string[] = [];
  return { dice: d, pick: (bank) => d.pick(bank), say: (what) => void said.push(typeof what === 'string' ? what : what.line), hush() {}, said };
}
