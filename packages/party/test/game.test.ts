// #83, #104 Moat Means Moat's rules: don't be the odd one out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, CRISES, CRISIS_MS, END_MS, MOAT_MS, newRoom, ROUNDS, setAway, SWAP_MS, tick, view, type Action, type State } from '../src/index.ts';

const T = 1_000_000;
function room(n: number, seed = 1): State {
  let s = newRoom('BCDF', seed, T);
  for (let i = 1; i <= n; i++) s = act(s, null, { t: 'join', key: `phone-key-number-${i}`, name: `Lad ${i}` }, T);
  return s;
}
const start = (n: number, seed = 1) => act(room(n, seed), 'p1', { t: 'start' }, T);
const picks = (s: State, plans: (0 | 1 | null)[], now = T) => plans.reduce<State>((x, plan, i) => (plan === null ? x : act(x, `p${i + 1}`, { t: 'pick', at: x.at, plan }, now)), s);
const on = (s: State) => tick(s, s.deadline!);

test('most of them get a turnip, and whoever’s left goes in the moat', () => {
  const s = on(picks(start(4), [0, 0, 1, 0]));
  assert.deepEqual(s.result, { plan: 0, dry: ['p1', 'p2', 'p4'], wet: ['p3'], asleep: [] });
  assert.deepEqual(s.players.map((p) => [p.turnips, p.dips]), [[1, 0], [1, 0], [0, 1], [1, 0]]);
});

test('a tie puts everybody in, agreeing keeps everybody out, and falling asleep’s no excuse', () => {
  assert.equal(on(picks(start(4), [0, 1, 1, 0])).result!.wet.length, 4);
  assert.deepEqual(on(picks(start(3), [1, 1, 1])).result!.wet, []);
  const s = picks(start(4), [1, 1, null, null]);
  assert.equal(tick(s, T + CRISIS_MS - 1), s);
  assert.deepEqual(on(s).result, { plan: 1, dry: ['p1', 'p2'], wet: ['p3', 'p4'], asleep: ['p3', 'p4'] });
  assert.equal(on(start(3)).result!.wet.length, 3);
});

test('once everybody’s in there are five seconds to stitch somebody up, and swapping doesn’t buy any more', () => {
  let s = picks(start(3), [0, 0, 1], T + 9_000);
  assert.deepEqual([s.swapping, s.deadline], [true, T + 9_000 + SWAP_MS]);
  s = act(s, 'p1', { t: 'pick', at: s.at, plan: 1 }, T + 12_000);
  assert.equal(s.deadline, T + 9_000 + SWAP_MS);
  assert.deepEqual(on(s).result!.wet, ['p2']);
});

test('nobody’s told what anybody else has tapped, and nobody’s key goes anywhere', () => {
  const a = view(picks(start(4), [0, 1, 1]), 'p1');
  assert.deepEqual([a.picked, a.done], [0, ['p1', 'p2', 'p3']]);
  assert.deepEqual(a, view(picks(start(4), [0, 0, 0]), 'p1'));
  assert.ok(!JSON.stringify(a).includes('phone-key'));
});

test('nobody waits for a phone that’s gone, and somebody who turns up late is in the next one', () => {
  let s = setAway(picks(start(4), [0, 0, 1]), 'p4', true, T);
  assert.equal(s.swapping, true);
  s = act(s, null, { t: 'join', key: 'phone-key-number-9', name: 'Late' }, T);
  assert.equal(act(s, 'p5', { t: 'pick', at: s.at, plan: 0 }, T).picks['p5'], undefined);
  s = on(s);
  for (const who of ['p1', 'p2', 'p3']) s = act(s, who, { t: 'ready', at: s.at }, s.movedAt + 1_000);
  assert.ok(s.deadline! < s.movedAt + MOAT_MS);
  s = on(s);
  assert.deepEqual([s.phase, s.seats], ['crisis', ['p1', 'p2', 'p3', 'p5']]);
});

test('six crises, never the same one until they’ve all been had, and then somebody’s won', () => {
  let s = start(3);
  const had: string[] = [];
  for (let game = 1; game <= CRISES.length / ROUNDS; game++) {
    for (let i = 0; i < ROUNDS; i++) {
      had.push(s.crisis!);
      s = on(on(picks(s, [0, 0, 1], s.movedAt)));
    }
    assert.deepEqual([s.phase, s.deadline, view(s, 'p3').champions], ['end', null, ['p1', 'p2']]);
    assert.deepEqual(s.players.map((p) => [p.turnips, p.dips, p.wins]), [[6, 0, game], [6, 0, game], [0, 6, 0]]);
    assert.equal(act(s, 'p2', { t: 'start' }, s.movedAt + END_MS - 1).phase, 'end', 'a late tap isn’t another game');
    s = act(s, 'p2', { t: 'start' }, s.movedAt + END_MS);
  }
  assert.equal(new Set(had).size, CRISES.length);
});

test('two’s not enough, only the host starts it, and nonsense changes nothing', () => {
  assert.throws(() => act(room(2), 'p1', { t: 'start' }, T), /three/);
  assert.throws(() => act(room(3), 'p2', { t: 'start' }, T), /host/);
  assert.throws(() => act(room(8), null, { t: 'join', key: 'phone-key-number-9', name: 'Nine' }, T), /8/);
  assert.throws(() => act(room(3), null, { t: 'join', key: 'phone-key-number-9', name: 'lad 1' }, T), /already/);
  const s = start(3);
  for (const a of [{ t: 'pick', at: s.at, plan: 2 }, { t: 'pick', at: s.at - 1, plan: 0 }, { t: 'ready', at: s.at }, { t: 'fly' }, { t: 'where', is: 'Hull' }] as unknown as Action[]) assert.equal(act(s, 'p1', a, T), s);
});

test('every crisis fits on a phone', () => {
  for (const c of CRISES) {
    assert.ok(c.headline.length <= 48 && c.line.length <= 115, c.id);
    for (const p of c.plans) assert.ok(p.label.length <= 64 && p.so.length <= 180, c.id);
  }
});
