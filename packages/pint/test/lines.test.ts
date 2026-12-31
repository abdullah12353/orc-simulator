// What gets said out loud: there's a recording behind every line, and the caption's up for as long as he's talking.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { words } from '../src/index.ts';

const AUDIO = new URL('../../../apps/web/public/audio/', import.meta.url);
const ALL = [
  ...Object.values(words.CALLS).flatMap((c) => [...c.first, ...c.again]),
  ...[words.ORDERS, words.NEARLY, words.HIDING, words.NOT_HIM, words.WON, words.DREW, words.DREADFUL, words.WISDOM].flat(),
  ...Object.values(words.REACT).flat(),
  ...Object.values(words.MISHAPS),
];

test('every line’s been recorded', () => {
  for (const { line, clip } of ALL) assert.ok(existsSync(new URL(`${clip}.mp3`, AUDIO)), `nobody’s recorded “${line}”`);
});

test('and everything that was recorded for it gets said', () => {
  const { takes } = JSON.parse(readFileSync(new URL('../../../voices/pint.json', import.meta.url), 'utf8')) as { takes: { lines: Record<string, string> }[] };
  const said = new Set(ALL.map((s) => s.clip));
  for (const { lines } of takes) for (const name of Object.keys(lines)) assert.ok(said.has(`pint/${name}`), name);
});

test('the caption’s up until he’s finished', () => {
  // These are all 80 kilobits a second, so how big one is says how long it is.
  for (const s of ALL.filter((x) => x.clip.startsWith('pint/'))) {
    const ms = statSync(new URL(`${s.clip}.mp3`, AUDIO)).size / 10;
    assert.ok(words.sayingIt(s) >= ms - 100, `${s.clip} is ${ms} ms, and it’s up for ${words.sayingIt(s)}`);
  }
});

test('what you’ve got to do goes in a line, and so does what you’ve got to mind', () => {
  for (const { does, but } of Object.values(words.GAMES)) for (const line of [does, but]) assert.ok(line.length <= 26, line);
});
