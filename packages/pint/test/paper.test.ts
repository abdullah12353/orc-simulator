// The Gutter Herald's got something to print about everything (../src/herald.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playOn } from './bots.ts';
import { act, herald, room, T, words } from './kit.ts';

test('there’s a story for everything worth noting, and it’s all fit to print', () => {
  const kinds = new Set<string>();
  for (let seed = 1; seed <= 10; seed++) playOn(act(room(2, seed), 'p1', { t: 'start' }, T), T, seed, (x) => (x.notes.forEach((n) => kinds.add(n.kind)), x.phase === 'paper'));
  for (const k of kinds) assert.ok(herald.KINDS.includes(k), k);
  assert.ok(kinds.size >= 20, `only ${kinds.size} kinds turned up`);
  for (const k of Object.keys(words.HONOURS)) assert.ok(k === 'last' || herald.KINDS.includes(k), `an honour for ${k}`);
});
