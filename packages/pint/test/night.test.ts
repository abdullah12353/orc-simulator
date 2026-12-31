// A night in A Pint Too Farage: who can be in it, how it goes round, and what it makes of nonsense.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAPER_MS } from '../src/game.ts';
import { playOn } from './bots.ts';
import { act, champion, pintsFor, room, setAway, T, tick, view, wakeAt, words, type State } from './kit.ts';

test('the next night’s different, and it doesn’t open the same', () => {
  for (let seed = 1; seed <= 12; seed++) {
    let s = act(room(2, seed), 'p1', { t: 'start' }, T);
    const first = [...s.running];
    s = { ...s, phase: 'paper', at: T, players: s.players.map((p) => ({ ...p, pints: 3 })) };
    // A late tap on “Get the paper” lands on “Same again”, and it doesn't count.
    assert.equal(act(s, 'p2', { t: 'start' }, T + PAPER_MS - 1).phase, 'paper');
    s = act(s, 'p2', { t: 'start' }, T + PAPER_MS);
    assert.equal(s.phase, 'intro');
    assert.notEqual(s.running[0], first[0]);
    assert.deepEqual([s.night, s.players[0]!.pints, s.paper], [2, 0, null]);
  }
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
  const over = playOn(act(room(2), 'p1', { t: 'start' }, T), T, 1, (x) => x.phase === 'result');
  let s = setAway(over.s, 'p2', true, over.now);
  s = act(s, 'p1', { t: 'ready', at: s.at }, over.now + 100);
  assert.ok(wakeAt(s)! < over.now + 1_000);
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
    const junk: unknown[] = [null, 7, 'x', [], {}, { t: 'throw' }, { t: 'throw', spot: '__proto__' }, { t: 'up' }, { t: 'down', n: 4 }, { t: 'down' }, { t: 'look', place: 'attic' }, { t: 'look', place: null }, { t: 'shout', n: 1e9 }, { t: 'shout', n: -5 }, { t: 'caught' }];
    let x = s;
    for (const j of junk) x = act(x, 'p2', { t: 'mini', at: x.at, do: j } as never, later, Number.NaN);
    const { shouts } = x.round!.state as { shouts?: Record<string, number> };
    if (shouts) assert.ok(shouts.p2! <= 20, 'nobody’s that fast');
    assert.ok(JSON.stringify(view(x, 'p1', later)));
    assert.equal(act(x, 'p1', { t: 'mini', at: x.at - 1, do: { t: 'up' } }, later), x, 'a late tap');
  }
});

test('nobody talks over anybody, and what he’s told to shout about gets shouted', () => {
  const cues = new Set<string>();
  const about = new Map(Object.entries(words.REACT).flatMap(([cue, bank]) => bank.map((x) => [x.clip, cue])));
  for (let seed = 1; seed <= 6; seed++) {
    playOn(act(room(2, seed), 'p1', { t: 'start' }, T), T, seed, (x) => x.phase === 'paper', (_, v) => {
      for (const [i, t] of v.talk.entries()) {
        const next = v.talk[i + 1];
        if (next) assert.ok(t.at + t.ms <= next.at, `${v.round!.mini}: “${t.said.line}” runs into “${next.said.line}”`);
        if (about.has(t.said.clip)) cues.add(about.get(t.said.clip)!);
      }
    });
  }
  assert.deepEqual([...cues].sort(), Object.keys(words.REACT).sort());
});

test('every ORDER and everything out of a barrel is out loud, the moment it goes up', () => {
  for (let seed = 1; seed <= 8; seed++) {
    playOn(act(room(2, seed), 'p1', { t: 'start' }, T), T, seed, (x) => x.phase === 'paper', (_, v, now) => {
      const r = v.round;
      if (r?.mini === 'order' && r.play) for (const x of r.play.spells) assert.ok(v.talk.some((t) => t.at === x.from && t.said.line === x.says), `${seed}: nobody hears “${x.says}”`);
      if (r?.mini === 'find' && r.play && !r.play.over) {
        const recorded = new Set([...words.HIDING, ...words.NOT_HIM, ...words.WISDOM].map((x) => x.line));
        for (const b of r.play.bubbles) if (recorded.has(b.says) && now - b.from < 100) assert.ok(v.talk.some((t) => t.at === b.from), `${seed}: “${b.says}”`);
      }
    });
  }
});
