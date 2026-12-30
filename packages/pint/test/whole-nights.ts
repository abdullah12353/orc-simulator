// Whole nights in A Pint Too Farage, played by idiots: they finish, they're the right length, and the paper comes out.
// There's a file for two of them and a file for three, so they're played side by side.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playOn } from './bots.ts';
import { act, room, ROUNDS, T } from './kit.ts';

const NIGHTS = 14;

export function nights(players: number): void {
  test(`${NIGHTS} nights with ${players} of them: six different rounds, a paper, and 5 to 10 minutes`, () => {
    const lengths: number[] = [];
    const seen = new Set<string>();
    for (let seed = 1; seed <= NIGHTS; seed++) {
      let s = act(room(players, seed), 'p1', { t: 'start' }, T);
      const rounds: string[] = [];
      const done = playOn(s, T, seed, (x) => x.phase === 'paper', (x, v) => {
        if (x.phase === 'intro' && rounds.length === x.no) rounds.push(v.round!.mini);
        for (const h of v.happenings) seen.add(h.kind);
      });
      s = done.s;
      lengths.push((done.now - T) / 60_000);
      assert.equal(rounds.length, ROUNDS);
      assert.equal(new Set(rounds).size, ROUNDS, 'no game twice in a night');
      const given = s.players.reduce((n, p) => n + p.pints, 0);
      assert.ok(given >= ROUNDS && s.honours.length <= 2, `pints: ${given}`);
      const paper = s.paper!;
      const words = JSON.stringify(paper);
      assert.ok(!/\{\w+\}|undefined|NaN/.test(words), words);
      assert.ok(paper.stories.length >= 2 && paper.lead.head);
      for (const p of s.players) assert.ok(paper.yours[p.id]!.startsWith(p.name));
    }
    assert.ok(Math.max(...lengths) < 10.5, `longest was ${Math.max(...lengths)}`);
    const mean = lengths.reduce((a, b) => a + b) / lengths.length;
    assert.ok(mean > 5 && mean < 9, `mean was ${mean}`);
    assert.ok(seen.size >= 12, [...seen].join());
  });
}
