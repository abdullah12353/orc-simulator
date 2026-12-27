import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { gap, ODDS_AND_ENDS, placeFor, shuffled } from '../src/goose/background.ts';

const clip = (phase: 'lobby' | 'turn' | 'bell' | 'told' | 'over', round: number) => placeFor({ phase, round }).clip;

test('every round’s somewhere else, and it’s the same place all the way through', () => {
  for (let round = 1; round < 12; round++) {
    assert.notEqual(clip('turn', round), clip('turn', round + 1));
    assert.deepEqual([clip('bell', round), clip('told', round)], [clip('turn', round), clip('turn', round)]);
  }
  assert.equal(new Set([1, 2, 3, 4].map((r) => clip('turn', r))).size, 4);
});

test('nothing in the background could be taken for a clue', () => {
  for (const odd of ODDS_AND_ENDS) assert.doesNotMatch(odd, /goose|burp|fart|horn|sink|rumble|bang/);
});

test('there’s a clip for all of it', () => {
  for (const c of [...ODDS_AND_ENDS, clip('lobby', 0), clip('over', 5), ...[1, 2, 3, 4].map((r) => clip('turn', r))]) assert.ok(existsSync(new URL(`../public/audio/party/${c}.mp3`, import.meta.url)), c);
});

test('they all get a turn, and never the same one twice running', () => {
  let last: string | undefined;
  for (let i = 0; i < 200; i++) {
    const bag = shuffled(Math.random, last);
    assert.deepEqual([...bag].sort(), [...ODDS_AND_ENDS].sort());
    assert.notEqual(bag[0], last);
    last = bag.at(-1);
  }
  assert.ok(gap(0, true) >= 5_000 && gap(1, true) < gap(1, false) && gap(1, false) <= 15_000);
});
