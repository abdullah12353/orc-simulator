// What a phone in A Pint Too Farage must never be told.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playOn } from './bots.ts';
import { act, room, T } from './kit.ts';

test('no phone’s ever told somebody’s key, where Barry is, when it’ll crash, or what’s true', () => {
  for (let seed = 1; seed <= 6; seed++) {
    playOn(act(room(3, seed), 'p1', { t: 'start' }, T), T, seed, (x) => x.phase === 'paper', (s, v) => {
      const text = JSON.stringify(v);
      assert.ok(!text.includes('phone-key-number'));
      const r = v.round;
      if (r?.mini === 'hide' && r.play && r.play.hider !== v.me && !r.play.found) {
        const go = (s.round!.state as { goes: { told: boolean }[] }).goes.at(-1)!;
        if (!go.told) assert.deepEqual([r.play.place, r.play.moving, r.play.wisdom], [null, null, null]);
      }
      if (r?.mini === 'roll' && r.play?.now?.over === null) assert.equal(r.play.now.crash, null);
      if (r?.mini === 'spin' && r.play && r.play.kind === 'judge') for (const t of r.play.told) assert.deepEqual([t.was, t.truth, t.calls], [null, null, null]);
    });
  }
});
