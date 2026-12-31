// #89, #104 Where's Barry?'s rules: lie to Susan before the beep.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { act, CALLS, END_MS, LEAST_MS, LIE_MS, newRoom, setAway, STRIKES, tick, view, VOTE_MS, words, type Action, type State } from '../src/index.ts';

const T = 1_000_000;
function room(n: number, seed = 1): State {
  let s = newRoom('BCDF', seed, T);
  for (let i = 1; i <= n; i++) s = act(s, null, { t: 'join', key: `phone-key-number-${i}`, name: `Lad ${i}` }, T);
  return s;
}
const start = (n: number, seed = 1) => act(room(n, seed), 'p1', { t: 'start' }, T);
const on = (s: State) => tick(s, s.deadline!);
const others = (s: State) => s.players.map((p) => p.id).filter((id) => id !== s.caller);
/** A whole call, and what they made of it. */
function call(s: State, believed: boolean): State {
  s = on(on(s));
  for (const who of others(s)) s = act(s, who, { t: 'vote', at: s.at, believed }, s.movedAt);
  return on(s);
}

test('his phone rings, he picks it up, he lies, and the rest of them say if they’d have had it', () => {
  let s = start(3);
  const [caller, a, b] = [s.caller!, ...others(s)] as [string, string, string];
  assert.equal(view(s, caller).ask, null, 'nobody knows what she wants yet');
  assert.equal(act(s, a, { t: 'answer', at: s.at }, T), s, 'it’s not his phone');
  s = act(s, caller, { t: 'answer', at: s.at }, T);
  assert.deepEqual([s.phase, s.deadline], ['lie', T + LIE_MS]);
  assert.ok(words.ASKS.includes(view(s, a).ask!));
  assert.equal(act(s, caller, { t: 'said', at: s.at }, T + LEAST_MS - 1), s);
  s = act(s, caller, { t: 'said', at: s.at }, T + LEAST_MS);
  assert.equal(s.deadline, T + LEAST_MS + VOTE_MS);
  assert.equal(act(s, caller, { t: 'vote', at: s.at, believed: true }, T + 2_000), s, 'he doesn’t get a say');
  s = act(s, a, { t: 'vote', at: s.at, believed: false }, T + 3_000);
  assert.deepEqual([view(s, b).voted, view(s, b).vote, view(s, a).vote], [[a], null, false]);
  s = on(act(s, b, { t: 'vote', at: s.at, believed: false }, T + 4_000));
  assert.deepEqual([s.verdict!.bought, [...s.verdict!.rubbish].sort(), s.strikes], [false, [a, b].sort(), 1]);
});

test('three they don’t believe and she’s in, and whoever was on the phone goes home with her', () => {
  let s = start(4);
  for (let i = 1; i <= STRIKES; i++) {
    s = call(s, false);
    assert.equal(s.strikes, i);
    const caller = s.caller;
    s = on(s);
    if (i === STRIKES) assert.deepEqual([s.phase, s.taken, s.players.find((p) => p.id === caller)!.taken, s.deadline], ['end', caller, 1, null]);
  }
  assert.equal(act(s, 'p2', { t: 'start' }, s.movedAt + END_MS - 1).phase, 'end', 'a late tap isn’t another game');
  s = act(s, 'p2', { t: 'start' }, s.movedAt + END_MS);
  assert.deepEqual([s.phase, s.strikes, s.call], ['ring', 0, 1]);
});

test('she gives up in the end, everybody gets a go before anybody gets two, and she never asks the same thing', () => {
  for (let seed = 1; seed <= 10; seed++) {
    let s = start(4, seed);
    const callers: string[] = [];
    const asked = new Set<string>();
    for (let i = 0; i < CALLS; i++) {
      callers.push(s.caller!);
      asked.add(s.ask!);
      s = on(call(s, true));
    }
    assert.deepEqual([s.phase, s.taken, view(s, 'p1').last], ['end', null, words.ONE_MORE_YEAR]);
    assert.deepEqual([new Set(callers.slice(0, 4)).size, new Set(callers.slice(4)).size, asked.size], [4, 4, CALLS]);
    assert.ok(callers.every((c, i) => c !== callers[i - 1]));
    assert.deepEqual(s.players.map((p) => p.lies), [2, 2, 2, 2]);
  }
});

test('a tie’s believed, and so’s a lie nobody bothered with', () => {
  let s = on(on(start(3)));
  const [a, b] = others(s) as [string, string];
  s = act(act(s, a, { t: 'vote', at: s.at, believed: true }, T), b, { t: 'vote', at: s.at, believed: false }, T);
  assert.equal(on(s).verdict!.bought, true);
  assert.equal(on(on(on(start(3)))).verdict!.bought, true);
});

test('it works with two, it doesn’t wait for a phone that’s gone, and it stops if there’s nobody to lie to', () => {
  let s = start(2);
  const first = s.caller;
  s = on(call(s, true));
  assert.deepEqual([s.phase, s.caller === first], ['ring', false]);
  s = on(on(s));
  s = on(on(setAway(s, others(s)[0]!, true, s.movedAt)));
  assert.equal(s.phase, 'end');
  let three = on(on(start(3)));
  const [a, b] = others(three) as [string, string];
  three = act(three, a, { t: 'vote', at: three.at, believed: true }, three.movedAt);
  three = setAway(three, b, true, three.movedAt);
  assert.ok(three.deadline! < three.movedAt + 1_000);
});

test('nonsense changes nothing, and nobody’s key goes anywhere', () => {
  assert.throws(() => act(room(1), 'p1', { t: 'start' }, T), /mate/);
  assert.throws(() => act(room(2), 'p2', { t: 'start' }, T), /host/);
  const s = start(3);
  for (const a of [{ t: 'vote', at: s.at, believed: true }, { t: 'said', at: s.at }, { t: 'answer', at: s.at - 1 }, { t: 'fly' }, { t: 'where', is: 'Hull' }] as unknown as Action[]) assert.equal(act(s, s.caller, a, T), s);
  assert.ok(!JSON.stringify(view(s, 'p1')).includes('phone-key'));
});

test('everything Barry says has been recorded', () => {
  for (const { clip } of [...words.RINGS, ...words.SHOUTS, ...words.CHEERS, ...words.WINCES, words.HANDBRAKE, words.ONE_MORE_YEAR]) assert.ok(existsSync(new URL(`../../../apps/web/public/audio/barry/${clip}.mp3`, import.meta.url)), clip);
  assert.equal(new Set(words.ASKS).size, words.ASKS.length);
});
