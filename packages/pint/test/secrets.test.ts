// What a phone in A Pint Too Farage must never be told.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playOn } from './bots.ts';
import { act, room, T } from './kit.ts';

test('no phone’s ever told somebody’s key, or where Barry is before he’s let it slip', () => {
  for (let seed = 1; seed <= 6; seed++) {
    playOn(act(room(3, seed), 'p1', { t: 'start' }, T), T, seed, (x) => x.phase === 'paper', (_, v, now) => {
      const text = JSON.stringify(v);
      assert.ok(!text.includes('phone-key-number'));
      const r = v.round;
      if (r?.mini !== 'find' || !r.play) return;
      if (!r.play.over) assert.equal(r.play.place, null);
      assert.ok(r.play.bubbles.every((b) => b.from <= now));
      assert.ok(!text.includes('"inside"'));
    });
  }
});
