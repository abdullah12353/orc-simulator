// The orcs who make up the numbers (#95): they work it out from what a phone's shown, and so does the help for learners.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, choose, couldHave, holder, newRoom, odds, orcsGo, orcsWait, setAway, view, type CardId, type Playable, type PlayerId, type State } from '../src/index.ts';

function table(orcs: number, seed: number): State {
  let s = newRoom('BCDF', seed);
  s = act(s, null, { t: 'join', key: 'key-Dave', name: 'Dave' });
  for (let i = 0; i < orcs; i++) s = act(s, 'p1', { t: 'stand-in' });
  return act(s, 'p1', { t: 'start' });
}
/** Dave plays the way an orc would, so there's a whole table of them. */
function go(s: State): State {
  if (s.phase === 'told') return act(s, 'p1', { t: 'next', at: s.at });
  const dave = view(s, 'p1');
  if (!dave.waiting.includes('p1')) return orcsGo(s);
  let n = s.at * 7 + s.rng;
  return act(s, 'p1', choose(dave, () => (n = Math.abs(Math.imul(n, 48271)) % 2147483647) / 2147483647));
}

test('a table of orcs gets to the end of a game, and points at the goose more than luck would', () => {
  let right = 0;
  let asked = 0;
  for (const orcs of [3, 4, 5, 7]) {
    for (let seed = 1; seed <= 40; seed++) {
      let s = table(orcs, seed);
      for (let goes = 0; s.phase !== 'over'; goes++) {
        assert.ok(goes < 2_000, 'it never ended');
        if (s.phase === 'told' && orcs === 4) {
          asked += orcs;
          right += Object.values(s.picks).filter((id) => id === holder(s)).length;
        }
        s = go(s);
      }
    }
  }
  assert.ok(right / asked > 0.35, `luck’s 0.25, and they got ${(right / asked).toFixed(2)}`);
});

test('whoever’s got the goose is never ruled out, on anybody’s phone', () => {
  let narrowed = 0;
  for (const orcs of [3, 5, 7]) {
    for (let seed = 1; seed <= 60; seed++) {
      let s = table(orcs, seed);
      while (s.phase !== 'told') {
        for (const me of s.seats) {
          const v = view(s, me);
          const could = couldHave(v);
          assert.ok(could.includes(holder(s)!), `${me} after ${JSON.stringify(v.moves)}`);
          assert.equal(could.includes(me), v.you!.card === 'goose');
          assert.ok(Math.abs(Object.values(odds(v)).reduce((a, x) => a + x, 0) - 1) < 1e-9);
          if (could.length < s.seats.length - 1) narrowed++;
        }
        s = go(s);
      }
    }
  }
  assert.ok(narrowed > 1_000);
});

/** The same hand every time: whose go it is plays `card`, and everybody else holds what they're told to. */
function after(s: State, hands: Record<PlayerId, CardId>, card: Playable, ...on: PlayerId[]): State {
  const by = s.seats[s.turn]!;
  const drawn = card === 'peek' ? 'pass' : 'peek';
  return act({ ...s, hands: { ...s.hands, ...hands, [by]: hands[by] === 'goose' ? 'goose' : drawn }, drawn: card }, by, { t: 'play', at: s.at, card, on });
}
const who = (s: State, me: PlayerId) => couldHave(view(s, me)).join();

test('the sums, a card at a time', () => {
  const none: Record<PlayerId, CardId> = { p1: 'pass', p2: 'pass', p3: 'pass', p4: 'pass' };
  const s = { ...table(3, 5), hands: { ...none, p3: 'goose' as const } };
  assert.equal(s.seats[s.turn], 'p1');
  assert.equal(who(s, 'p1'), 'p2,p3,p4');
  assert.equal(who(s, 'p3'), 'p3');
  // A honk for two of them, then one of those two swaps with somebody.
  const honk = after(s, s.hands, 'listen', 'p2', 'p3');
  assert.equal(who(honk, 'p4'), 'p2,p3');
  const burp = after(s, s.hands, 'listen', 'p1', 'p2');
  assert.deepEqual([who(burp, 'p1'), who(burp, 'p2'), who(burp, 'p4')], ['p3,p4', 'p3,p4', 'p3']);
  const swapped = after(honk, { ...none, p3: 'goose' }, 'swap', 'p3');
  assert.equal(holder(swapped), 'p2');
  assert.equal(who(swapped, 'p1'), 'p2,p3,p4', 'he’s no idea who with');
  assert.equal(who(swapped, 'p3'), 'p2', 'he gave it to him');
  // Peek, and then it goes round.
  const peeked = after(s, s.hands, 'peek', 'p3');
  assert.deepEqual([who(peeked, 'p1'), who(peeked, 'p4')], ['p3', 'p1,p2,p3']);
  const passed = after(peeked, { ...none, p3: 'goose' }, 'pass');
  assert.equal(who(passed, 'p1'), 'p4');
});

test('they wait for everybody to have seen the last thing, and for somebody to be there', () => {
  let s = table(3, 2);
  assert.equal(orcsWait(s), null, 'it’s Dave’s go');
  assert.equal(orcsGo(s), s);
  s = go(s);
  assert.ok(orcsWait(s)! > 4_000);
  assert.equal(orcsWait(setAway(s, 'p1', true)), null);
  while (s.phase === 'turn') s = go(s);
  // All of them point at once, and none of them for himself.
  const done = orcsGo(s);
  assert.deepEqual(Object.keys(done.picks).sort(), ['p2', 'p3', 'p4']);
  assert.ok(Object.entries(done.picks).every(([a, b]) => a !== b));
});
