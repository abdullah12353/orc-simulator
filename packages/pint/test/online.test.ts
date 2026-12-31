// Playing it miles apart: whose phone does the voices, and what the orcs shout at each other.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FIRST_CAST } from '../../party/src/banks.ts';
import { act, room, T, view, words } from './kit.ts';

const ROOT = new URL('../../../', import.meta.url);

test('every phone does the voices until somebody says otherwise, and anybody can', () => {
  const s = room(2);
  assert.equal(view(s, 'p2', T).where, 'apart');
  assert.equal(view(act(s, 'p2', { t: 'where', is: 'here' }, T), 'p1', T).where, 'here');
  assert.equal(act(s, 'p1', { t: 'where', is: 'Hull' as never }, T), s);
  // A room from before anybody was asked.
  const { where: _, ...old } = s;
  assert.equal(view(old, 'p1', T).where, 'apart');
});

test('every orc can gloat, make excuses and answer back, out loud, and it says what he says', () => {
  const lines = JSON.parse(readFileSync(new URL('voices/party.json', ROOT), 'utf8')).lines as Record<string, string>;
  const bare = (x: string) => x.replace(/\[[^\]]*\]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  for (const orc of FIRST_CAST)
    for (const mood of ['gloat', 'excuse', 'back'] as const) {
      const bank = words.HECKLES[orc]![mood];
      assert.ok(bank.length >= 2, `${orc} ${mood}`);
      for (const [n, said] of bank.entries()) {
        assert.equal(words.heckleOf(orc, mood, n + bank.length), said);
        assert.equal(said.who, orc);
        assert.ok(existsSync(new URL(`apps/web/public/audio/${said.clip}.mp3`, ROOT)), said.clip);
        assert.equal(bare(JSON.stringify(lines[said.clip.replace('party/', '')])), bare(said.line), said.clip);
      }
    }
  assert.equal(words.heckleOf('nobody', 'gloat', 0), null);
});
