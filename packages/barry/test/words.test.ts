// Where's Barry?'s words (#89): enough of them, none twice, and nothing the tone bible wouldn't have.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content, allText, forbiddenNameIn, swearIn } from '@orc/content';
import { MAX_PLAYERS, words, type Lie } from '../src/index.ts';

const lies: [string, readonly Lie[]][] = [
  ['asks', words.ASKS],
  ['alls', words.ALL_ASKS],
  ['barrys', words.BARRY_ASKS],
  ['bosses', words.BOSS_ASKS],
  ['photos', words.PHOTO_ASKS],
  ['hushes', words.HUSHES],
  ['roars', words.ROAR_ASKS],
  ['shouts', words.SHOUTS],
  ['noises', words.WRONG],
];
const everything = allText(words, 'words').filter(([where]) => !/\.(id|clip|fits|t)(\[\d+\])?$| key$/.test(where));

test('there’s enough of everything for a lot of nights', () => {
  const least = { COVERS: 28, ASKS: 60, WRONG: 40, TIPS: 60, MOUTHS: 60, SHOUTS: 20, ALL_ASKS: 16, BARRY_ASKS: 20, BOSS_ASKS: 12, HUSHES: 10, ROAR_ASKS: MAX_PLAYERS, OPENERS: 11, STAYED: 5, TAKEN: 5 } as const;
  for (const [bank, n] of Object.entries(least)) assert.ok((words[bank as keyof typeof least] as readonly unknown[]).length >= n, `${bank} has too few`);
  assert.ok(Object.keys(words.TWISTS).length >= 10);
});

test('nothing’s in there twice', () => {
  const once = (what: string, items: readonly string[]) => assert.deepEqual(items.filter((x, i) => items.indexOf(x) !== i), [], `${what} twice`);
  once('a cover', words.COVERS.map((c) => c.id));
  once('a cover', words.COVERS.map((c) => c.at));
  once('a joke about a cover', words.COVERS.map((c) => c.orcs));
  once('a tip', words.TIPS.map((t) => t.id));
  once('a tip', words.TIPS.map((t) => t.rule));
  once('a noise', words.WRONG.map((w) => w.id));
  once('a shout', words.SHOUTS.map((x) => x.clip));
  once('a noise', [...words.WRONG.map((w) => w.card), ...words.COVERS.flatMap((c) => c.noises)]);
  once('something mouthed', words.MOUTHS.map((m) => m[0]));
  once('a line', [...words.OPENERS, ...words.BOUGHT, ...words.DOUBTED, ...words.CHECKS]);
  // Two lies with one name would be two different things in Susan's notes.
  const general = lies.flatMap(([, bank]) => bank.map((l) => l.label));
  once('a label', general);
  for (const c of words.COVERS) once(`a label at ${c.id}`, [...general, ...c.asks.map((a) => a.label)]);
});

test('every lie fits every way she has of asking about it', () => {
  for (const [bank, items] of [...lies, ...words.COVERS.map((c): [string, readonly Lie[]] => [c.id, c.asks])]) {
    for (const l of items) {
      const where = `${bank}: ${l.label}`;
      assert.match(l.told, /^(what|which|who|whose|where|why|how|whether)\b/, where);
      assert.ok(!/[.?!]$/.test(l.told), `${where} ends with a stop`);
      assert.match(l.ask, /[.?]$/, where);
      // It goes up in huge letters on a small phone.
      assert.ok(l.ask.length <= 78, `${where}: “${l.ask}” is ${l.ask.length} long`);
      assert.ok(l.label.length <= 32, `${where} is too long for the notebook`);
      assert.ok(!('thing' in l) || !/[.?!]$/.test(l.thing!), where);
    }
  }
});

test('the wrong noises are wrong wherever they turn up', () => {
  const ids = words.COVERS.map((c) => c.id);
  for (const w of words.WRONG) for (const f of w.fits ?? []) assert.ok(ids.includes(f), `${w.id} fits ${f}, which isn’t anywhere`);
  for (const c of words.COVERS) {
    assert.equal(c.noises.length, 6, c.id);
    assert.ok(words.WRONG.filter((w) => !w.fits?.includes(c.id)).length >= 20, c.id);
    assert.ok(c.at.length <= 34, `“${c.at}” won’t fit on the stamp`);
    assert.ok(c.orcs.length <= 90, `${c.id}: ${c.orcs.length}`);
    assert.match(c.boss, /^(the|whoever(’s)?) /, c.id);
  }
  for (const card of [...words.WRONG.map((w) => w.card), ...words.COVERS.flatMap((c) => c.noises)]) {
    assert.match(card, /^You’re /, card);
    assert.ok(card.length <= 62, `“${card}” is ${card.length} long`);
  }
});

test('Barry’s advice is short enough to read while it’s ringing', () => {
  for (const t of words.TIPS) {
    assert.ok(t.says.length <= 82, `${t.id}: ${t.says.length}`);
    assert.ok(t.rule.length <= 62, `${t.id}: ${t.rule.length}`);
    assert.ok(!/\{(?!mate\})/.test(t.says + t.rule), t.id);
  }
  assert.ok(words.TIPS.filter((t) => !t.says.includes('{mate}') && !t.rule.includes('{mate}')).length > 45);
});

test('a line for every place she stops and every year he’s out', () => {
  assert.equal(words.YEARS.length, 18);
  for (const l of [...words.YEARS, ...words.OPENERS]) assert.ok(l.length <= 70, l);
  for (const { house, text } of Object.values(words.TWISTS)) assert.ok(text.length <= 160 && (house ?? '').length <= 45, text);
});

test('the tone: rude, never vulgar, nobody real, and no straight quotes', () => {
  assert.ok(everything.length > 900, `${everything.length} strings`);
  for (const [where, text] of everything) {
    assert.equal(swearIn(text), null, `${where}: ${text}`);
    assert.equal(forbiddenNameIn(text), null, `${where}: ${text}`);
    assert.ok(!/['"]/.test(text), `${where} has a straight quote: ${text}`);
    assert.ok(!/ {2}| $|^ |—/.test(text), `${where}: “${text}”`);
  }
  // An orc from the cast in the words would be somebody at the table.
  assert.ok(content.cast.length > 0);
});
