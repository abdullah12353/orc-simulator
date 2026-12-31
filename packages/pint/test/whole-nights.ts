// Whole nights in A Pint Too Farage, played by idiots: they finish, they're the right length, and the paper comes out.
// There's a file for two of them and a file for three, so they're played side by side.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playOn } from './bots.ts';
import { act, MINI_IDS, room, ROUNDS, T } from './kit.ts';

const NIGHTS = 14;

export function nights(players: number): void {
  test(`${NIGHTS} nights with ${players} of them: everything once, then the same again but drunk, a paper, and about five minutes`, () => {
    const lengths: number[] = [];
    const seen = new Set<string>();
    for (let seed = 1; seed <= NIGHTS; seed++) {
      let s = act(room(players, seed), 'p1', { t: 'start' }, T);
      const rounds: { mini: string; drunk: boolean }[] = [];
      const done = playOn(s, T, seed, (x) => x.phase === 'paper', (x, v) => {
        if (x.phase === 'intro' && rounds.length === x.no) rounds.push(v.round!);
        // Nothing goes wrong with the pub until everybody knows what they're doing.
        if (v.happenings.length > 0) assert.ok(v.round!.drunk);
        for (const h of v.happenings) seen.add(h.kind);
      });
      s = done.s;
      lengths.push((done.now - T) / 60_000);
      assert.equal(rounds.length, ROUNDS);
      for (const half of [rounds.slice(0, 4), rounds.slice(4)]) assert.deepEqual(half.map((r) => r.mini).sort(), [...MINI_IDS].sort());
      assert.deepEqual(rounds.map((r) => r.drunk), [false, false, false, false, true, true, true, true]);
      for (let i = 1; i < rounds.length; i++) assert.notEqual(rounds[i]!.mini, rounds[i - 1]!.mini);
      const given = s.players.reduce((n, p) => n + p.pints, 0);
      assert.ok(given >= ROUNDS && s.honours.length <= 2, `pints: ${given}`);
      const paper = s.paper!;
      const words = JSON.stringify(paper);
      assert.ok(!/\{\w+\}|undefined|NaN/.test(words), words);
      assert.ok(paper.stories.length >= 2 && paper.lead.head);
      for (const p of s.players) assert.ok(paper.yours[p.id]!.startsWith(p.name));
    }
    assert.ok(Math.max(...lengths) < 6.5, `longest was ${Math.max(...lengths)}`);
    const mean = lengths.reduce((a, b) => a + b) / lengths.length;
    assert.ok(mean > 3.8 && mean < 5.8, `mean was ${mean}`);
    assert.equal(seen.size, 6, [...seen].join());
  });
}
