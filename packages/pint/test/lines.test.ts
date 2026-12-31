// What gets said out loud: there's a recording behind every line, and the caption's up for as long as he's talking.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dice } from './kit.ts';
import { words } from '../src/index.ts';
import { plan } from '../src/nonsense.ts';

const AUDIO = new URL('../../../apps/web/public/audio/', import.meta.url);
const ALL = [...Object.values(words.BEFORE).flat(), ...words.WON, ...words.DREW, ...words.DREADFUL, ...words.WISDOM, ...words.PANIC, ...words.GONE];

test('every line’s been recorded', () => {
  for (const { line, clip } of ALL) assert.ok(clip && existsSync(new URL(`${clip}.mp3`, AUDIO)), `nobody’s recorded “${line}”`);
});

test('and everything that was recorded for it gets said', () => {
  const { takes } = JSON.parse(readFileSync(new URL('../../../voices/pint.json', import.meta.url), 'utf8')) as { takes: { lines: Record<string, string> }[] };
  const said = new Set(ALL.map((s) => s.clip));
  for (const { lines } of takes) for (const name of Object.keys(lines)) assert.ok(said.has(`pint/${name}`), name);
});

test('the caption’s up until he’s finished', () => {
  // These are all 80 kilobits a second, so how big one is says how long it is.
  for (const s of ALL.filter((x) => x.clip!.startsWith('pint/'))) {
    const ms = statSync(new URL(`${s.clip}.mp3`, AUDIO)).size / 10;
    assert.ok(words.sayingIt(s) >= ms - 100, `${s.clip} is ${ms} ms, and it’s up for ${words.sayingIt(s)}`);
  }
});

test('nobody’s cut off by the next thing, or by the bell', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const all = plan(seed % 2 ? 'milk' : 'harbour', 0, 45_000, seed % 6, [], dice({ rng: seed }));
    for (const [i, h] of all.entries()) {
      if (h.kind !== 'wisdom') continue;
      assert.ok(h.at + h.ms <= 45_000 - 3_000);
      const next = all[i + 1];
      if (next) assert.ok(h.at + h.ms <= next.at, `${seed}: ${h.at} + ${h.ms} runs into ${next.kind} at ${next.at}`);
    }
  }
});
