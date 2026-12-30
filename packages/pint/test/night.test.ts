// A night in A Pint Too Farage: who can be in it, how it goes round, and what it makes of nonsense.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playOn } from './bots.ts';
import { act, champion, MINI_IDS, pintsFor, room, setAway, T, tick, view, wakeAt, type State } from './kit.ts';

test('the next night’s different: whatever was left out’s in, and it doesn’t open the same', () => {
  let s = act(room(2, 5), 'p1', { t: 'start' }, T);
  const first = [...s.running];
  const done = playOn(s, T, 5, (x) => x.phase === 'paper');
  s = act(done.s, 'p2', { t: 'start' }, done.now);
  assert.equal(s.phase, 'intro');
  const left = MINI_IDS.filter((id) => !first.includes(id));
  for (const id of left) assert.ok(s.running.includes(id));
  assert.notEqual(s.running[0], first[0]);
  assert.deepEqual([s.night, s.players[0]!.pints, s.paper], [2, 0, null]);
});

test('two’s enough, three’s a crowd, four’s a no, and one can turn up halfway', () => {
  assert.throws(() => act(room(1), 'p1', { t: 'start' }, T), /mate/);
  assert.throws(() => act(room(3), null, { t: 'join', key: 'phone-key-number-9', name: 'Nige' }, T), /three/);
  assert.throws(() => act(room(2), null, { t: 'join', key: 'phone-key-number-9', name: 'lad 1' }, T), /already/);
  assert.throws(() => act(room(2), 'p2', { t: 'start' }, T), /host/);
  const started = playOn(act(room(2), 'p1', { t: 'start' }, T), T, 1, (x) => x.phase === 'play');
  let s = act(started.s, null, { t: 'join', key: 'phone-key-number-3', name: 'Late' }, started.now);
  assert.deepEqual(s.round!.seats, ['p1', 'p2']);
  assert.ok(view(s, 'p3', started.now).round!.play, 'he can watch');
  // Nothing he does counts yet.
  assert.equal(act(s, 'p3', { t: 'mini', at: s.at, do: { t: 'throw', spot: 'bar' } }, started.now), s);
  s = playOn(s, started.now, 1, (x) => x.phase === 'intro' && x.no === 1).s;
  assert.deepEqual(s.round!.seats, ['p1', 'p2', 'p3']);
});

test('nobody waits for a phone that’s gone, and it all stops when they’ve all gone', () => {
  let s = act(room(2), 'p1', { t: 'start' }, T);
  s = setAway(s, 'p2', true, T);
  s = act(s, 'p1', { t: 'ready', at: s.at }, T + 100);
  assert.ok(wakeAt(s)! < T + 1_000);
  s = act(room(2), 'p1', { t: 'start' }, T);
  for (const id of ['p1', 'p2']) s = setAway(s, id, true, T);
  s = tick(s, wakeAt(s)!);
  assert.deepEqual([s.phase, wakeAt(s)], ['intro', null]);
  s = setAway(s, 'p1', false, T + 9e6);
  assert.ok(wakeAt(s)! > T + 9e6);
});

test('pints: two for a win, one each for a tie, and one for second if there’s three', () => {
  const p = (...scores: number[]) => Object.values(pintsFor(scores.map((score, i) => ({ who: `p${i + 1}`, score }))));
  assert.deepEqual([p(5, 3), p(4, 4), p(9, 5, 1), p(5, 5, 1), p(9, 4, 4), p(-1, -3)], [[2, 0], [1, 1], [2, 1, 0], [1, 1, 0], [2, 0, 0], [2, 0]]);
  assert.equal(champion({ players: [{ id: 'p1', pints: 3 }, { id: 'p2', pints: 3 }] } as State), null);
});

test('nonsense off a phone changes nothing and breaks nothing', () => {
  for (let seed = 1; seed <= 7; seed++) {
    const { s, now } = playOn(act(room(2, seed), 'p1', { t: 'start' }, T), T, seed, (x) => x.phase === 'play');
    const later = Math.max(now, s.round!.startsAt) + 1_000;
    const junk: unknown[] = [null, 7, 'x', [], {}, { t: 'throw' }, { t: 'throw', spot: '__proto__' }, { t: 'splat', on: 'p1' }, { t: 'serve', n: 0, beer: NaN, foam: 'x', spilled: -1 }, { t: 'trick', on: {} }, { t: 'say', q: 9, which: 4 }, { t: 'call', q: 0, on: 'toString', liar: true }, { t: 'stamp', id: -1, to: 'moon' }, { t: 'law', on: 'p9' }, { t: 'look', place: 'attic' }, { t: 'move', place: null }, { t: 'shout', n: 1e9 }, { t: 'shout', n: -5 }, { t: 'answer' }];
    let x = s;
    for (const j of junk) x = act(x, 'p2', { t: 'mini', at: x.at, do: j } as never, later, Number.NaN);
    const { shouts } = x.round!.state as { shouts?: Record<string, number> };
    if (shouts) assert.ok(shouts.p2! <= 20, 'nobody’s that fast');
    assert.ok(JSON.stringify(view(x, 'p1', later)));
    assert.equal(act(x, 'p1', { t: 'mini', at: x.at - 1, do: { t: 'sell' } }, later), x, 'a late tap');
  }
});
