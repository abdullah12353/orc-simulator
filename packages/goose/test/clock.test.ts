// The 30 seconds you get for a go (#95), which the room keeps and everybody can see.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, clockWait, GO_MS, GRACE_MS, holder, LASTS, newRoom, setAway, timeUp, view, wind, type State } from '../src/index.ts';

const NOW = 1_000_000;
function started(names: string[], orcs = 0, seed = 1): State {
  let s = newRoom('BCDF', seed);
  for (const name of names) s = act(s, null, { t: 'join', key: `key-${name}`, name });
  for (let i = 0; i < orcs; i++) s = act(s, 'p1', { t: 'stand-in' });
  return act(s, 'p1', { t: 'start' });
}
const LADS = ['Dave', 'Baz', 'Tom', 'Gaz'];

test('it starts once everybody’s seen the last thing, and nothing but the next go starts it again', () => {
  const s = wind(started(LADS), NOW);
  const ends = NOW + LASTS.deal + GO_MS;
  assert.deepEqual(LADS.map((_, i) => view(s, `p${i + 1}`).deadline), [ends, ends, ends, ends]);
  assert.equal(clockWait(s, NOW), LASTS.deal + GO_MS + GRACE_MS);
  assert.equal(clockWait(s, ends + 60_000), 0);
  // Dropping off, coming back, a new mate turning up and the noises moving don't buy anybody time.
  let later = wind(setAway(s, 'p1', true), NOW + 9_000);
  later = wind(setAway(later, 'p1', false), NOW + 10_000);
  later = wind(act(later, null, { t: 'join', key: 'key-Mo', name: 'Mo' }), NOW + 11_000);
  later = wind(act(later, 'p2', { t: 'speaker', on: true }), NOW + 12_000);
  assert.equal(view(later, 'p2').deadline, ends);
  const next = wind(timeUp(s), ends);
  assert.equal(view(next, 'p2').deadline, ends + LASTS[next.moves[0]!.card] + GO_MS);
});

test('when it runs out he plays the card he drew, everybody’s told, and what he was dealt stays a secret', () => {
  const played = new Set<string>();
  for (let seed = 1; seed <= 60; seed++) {
    let s = started(LADS, 0, seed);
    while (s.phase === 'turn') {
      const was = s;
      s = timeUp(s);
      const by = was.seats[was.turn]!;
      const move = s.moves.at(-1)!;
      played.add(move.card);
      assert.deepEqual([move.by, move.card, s.at, move.on.includes(by)], [by, was.drawn, was.at + 1, false]);
      assert.ok(s.seats.every((id) => view(s, id).moves.at(-1)!.late));
      assert.ok(holder(s));
    }
    assert.equal(s.phase, 'bell');
    assert.equal(timeUp(s), s, 'the bell isn’t anybody’s go');
  }
  assert.deepEqual([...played].sort(), ['listen', 'pass', 'peek', 'swap']);
});

test('a go you have yourself, or the host has for you, isn’t late', () => {
  const s = started(LADS);
  assert.equal(view(act(s, 'p1', { t: 'force', at: s.at }), 'p2').moves[0]!.late, false);
});

test('nobody’s timed in the lobby, at the bell, on an orc’s go, or when every phone’s asleep', () => {
  assert.equal(wind(newRoom('BCDF', 1), NOW).clock, null);
  const mine = wind(started(['Dave'], 3), NOW);
  assert.ok(mine.clock);
  const orcs = wind(timeUp(mine), NOW);
  assert.deepEqual([orcs.clock, clockWait(orcs, NOW), view(orcs, 'p1').deadline], [null, null, null]);
  const asleep = wind(setAway(mine, 'p1', true), NOW);
  assert.deepEqual([asleep.clock, clockWait(asleep, NOW)], [null, null]);
  assert.ok(clockWait(wind(setAway(asleep, 'p1', false), NOW + 99_000), NOW + 99_000)! >= GO_MS, 'he gets a fresh one when he’s back');
  let s = wind(started(LADS), NOW);
  while (s.phase === 'turn') s = wind(timeUp(s), NOW);
  assert.equal(s.clock, null);
});

test('a room from before there was a clock carries on, and gets one', () => {
  const { clock, ...old } = started(LADS);
  assert.equal(clock, null);
  assert.equal(view(old as State, 'p1').deadline, null);
  assert.ok(wind(old as State, NOW).clock);
});
