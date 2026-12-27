import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { bits, LINES, skagrotSays } from '../src/goose/skagrot-lines.ts';

const gloat = (clip: string) => clip === 'skagrot-smug-1' || clip === 'skagrot-smug-4';
const GLOATS = 2;
const said = (code: string, phase: string) => Array.from({ length: 400 }, (_, at) => skagrotSays(code, at, phase));

test('Skagrot pipes up now and then, and never the same line twice running', () => {
  for (const code of ['BCDF', 'KRZX', 'LJHX'])
    for (const phase of ['lobby', 'turn'] as const) {
      const all = said(code, phase);
      const lines = all.filter((x) => x !== null);
      assert.ok(lines.length > 60 && lines.length < 300, `${lines.length} of 400 in ${phase}`);
      assert.ok(lines.every((x) => x.after >= 8_000));
      assert.ok(lines.every((x, i) => i === 0 || x.clip !== lines[i - 1]!.clip));
      assert.equal(new Set(lines.map((x) => x.clip)).size, LINES.length - GLOATS - (phase === 'lobby' ? 1 : 2));
      assert.ok(lines.every((x) => !gloat(x.clip)));
    }
});

test('what he says in the lobby isn’t the first thing he says in the game', () => {
  for (const code of ['BCDF', 'KRZX', 'LJHX', 'HXZC']) {
    const first = said(code, 'turn').find((x) => x !== null)!;
    assert.ok(said(code, 'lobby').every((x) => x?.clip !== first.clip));
  }
});

test('he only gloats once it’s all come out, and does each of them once', () => {
  for (const code of ['BCDF', 'KRZX', 'LJHX']) {
    const at = said(code, 'told').findIndex((x) => x !== null);
    const lines = Array.from({ length: 8 }, (_, i) => skagrotSays(code, at, 'told', i + 1)!.clip);
    assert.deepEqual(lines.map(gloat), [true, true, false, false, false, false, false, false]);
    assert.equal(new Set(lines).size, 8);
  }
});

test('he keeps quiet at the bell, when everybody’s listening', () => {
  assert.ok([...said('BCDF', 'bell'), ...said('BCDF', 'over')].every((x) => x === null));
});

test('a long one’s cut into bits short enough to read', () => {
  for (const { words } of LINES) {
    const all = bits(words);
    assert.equal(all[0]!.from, 0);
    assert.ok(all.every((x, i) => x.text.length <= 62 && x.from < 1 && (i === 0 || x.from > all[i - 1]!.from)), words);
  }
});

test('there’s a clip for everything he says', () => {
  for (const { clip } of LINES) assert.ok(existsSync(new URL(`../public/audio/party/${clip}.mp3`, import.meta.url)), clip);
});
