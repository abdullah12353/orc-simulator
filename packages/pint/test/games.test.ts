// The four rounds of A Pint Too Farage, one at a time. There's one thing to do in each, and one thing to mind.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drink, find, milk, order, quietPub, T } from './kit.ts';

const start = (drunk = false, seats = ['a', 'b']) => ({ seats, at: T, drunk });

test('milkshakes: first tap gets him, Susan costs you three, and Barry’s only surprised', () => {
  const pub = quietPub(3);
  const s = milk.mini.begin(start(), pub);
  const tap = (who: string, p: milk.Pop, at = p.from + 300) => milk.mini.act(s, who, { t: 'throw', spot: p.spot }, at, at, pub);
  const him = s.pops.find((p) => milk.WORTH[p.face] === 1)!;
  tap('a', him);
  tap('b', him, him.from + 350);
  assert.deepEqual([s.score.a, s.score.b, s.throws.map((t) => t.what)], [1, 0, ['hit', 'late']]);
  tap('b', s.pops.find((p) => p.face === 'barry')!);
  assert.deepEqual([s.score.b, s.did.barry.b], [0, 1]);
  s.ready.b = 0;
  tap('b', s.pops.find((p) => p.face === 'susan')!);
  assert.equal(s.score.b, milk.SUSAN);
  assert.ok(pub.said.includes('susan') && pub.said.includes('shirt'));
});

test('milkshakes: there’s plenty to hit, she’s about but not everywhere, and nobody’s stood in anybody', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const drunk = seed % 2 === 0;
    const { pops, ends } = milk.mini.begin(start(drunk), quietPub(seed));
    const politicians = pops.filter((p) => milk.WORTH[p.face] === 1);
    assert.ok(politicians.length >= (drunk ? 26 : 19), `${politicians.length} in ${seed}`);
    const susans = pops.filter((p) => p.face === 'susan');
    assert.ok(susans.length >= 2 && susans.length <= 4, `${susans.length} Susans in ${seed}`);
    assert.ok(susans.every((p) => p.from > T + 3_000), 'not before they’ve got the hang of it');
    assert.ok(pops.every((p) => p.to <= ends && p.to - p.from >= 700));
    for (const spot of milk.SPOTS) {
      const here = pops.filter((p) => p.spot === spot);
      for (let i = 1; i < here.length; i++) assert.ok(here[i]!.from > here[i - 1]!.to);
    }
  }
});

test('down in one: it goes down while you’re holding, she sends some of it back, and the first to the bottom wins', () => {
  const pub = quietPub(5);
  const s = drink.mini.begin(start(), pub);
  const go = (who: string, t: 'up' | 'down', at: number) => drink.mini.act(s, who, { t }, at, at, pub);
  const her = s.looks[0]!;
  assert.equal(her.who, 'susan');
  go('a', 'down', T);
  go('b', 'down', T);
  go('a', 'up', her.from + s.grace - 50);
  // Whoever hasn't put it down gets the benefit of a slow phone, and then he doesn't.
  assert.equal(drink.mini.next(s), her.from + s.grace + 350);
  drink.mini.tick(s, drink.mini.next(s)!, pub);
  assert.deepEqual([s.caught.a, s.caught.b, s.since.b], [0, 1, null]);
  assert.ok(Math.abs(s.had.a! - s.had.b! - drink.SPAT) < 0.02);
  go('b', 'down', her.from + s.grace + 400);
  assert.equal(s.since.b, null, 'he’s still coughing');
  // Picking it up under her nose is no good either.
  go('a', 'down', her.to - 200);
  assert.deepEqual([s.caught.a, s.since.a], [1, null]);
});

test('down in one: whoever lets go when she looks gets to the bottom, sober or drunk, and nobody has to stop for a goose', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const pub = quietPub(seed);
    const s = drink.mini.begin(start(seed % 2 === 0), pub);
    const hers = s.looks.filter((l) => l.who === 'susan');
    const act = (who: string, t: string, at: number) => drink.mini.act(s, who, { t }, at, at, pub);
    for (let now = T; now < drink.mini.ends(s); now += 50) {
      const due = drink.mini.next(s);
      if (due !== null && due <= now) drink.mini.tick(s, now, pub);
      const her = hers.some((l) => l.from + 300 <= now && now < l.to);
      act('a', her ? 'up' : 'down', now);
      // He puts it down for everybody.
      act('b', s.looks.some((l) => l.from + 300 <= now && now < l.to) ? 'up' : 'down', now);
    }
    const tally = drink.mini.tally(s);
    assert.equal(tally.a, 100, `${seed}: ${tally.a}`);
    assert.deepEqual([s.caught.a, s.caught.b], [0, 0]);
    assert.ok(s.ends - T > 9_000 && s.ends - T <= drink.MS, `${s.ends - T}`);
    if (s.looks.some((l) => l.who !== 'susan' && l.to < s.doneAt.a!)) assert.ok(tally.b! < 100, `${seed}: ${tally.b}`);
  }
});

test('find Barry: he always lets it slip, the first tap’s got him, and the wrong one’s got somebody in it', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const pub = quietPub(seed);
    const s = find.mini.begin(start(seed % 2 === 0), pub);
    let goes = 0;
    for (let now = T; now < find.mini.ends(s); now += 50) {
      const due = find.mini.next(s);
      if (due === null || due > now) continue;
      find.mini.tick(s, now, pub);
      if (s.over || s.goes.length === goes) continue;
      goes = s.goes.length;
      const go = s.goes.at(-1)!;
      const place = find.PLACES.find((p) => go.inside[p] === 'barry')!;
      assert.ok(go.bubbles.some((b) => b.place === place && b.from < go.from + 4_500), 'he can’t shut up');
      assert.equal(new Set(Object.values(go.inside)).size, 8);
      if (goes === 1) assert.ok(go.bubbles.every((b) => b.place === place), 'the first one’s easy');
      const before = s.goes.at(-2);
      if (before) assert.notEqual(before.inside[place], 'barry');
    }
    assert.ok(s.over && s.goes.length === s.of);
  }
});

test('find Barry: open the wrong one and you’re stuck saying sorry, and nobody finds him twice', () => {
  const pub = quietPub(2);
  const s = find.mini.begin(start(), pub);
  const go = s.goes[0]!;
  const look = (who: string, at: number, inside: find.Hidden) => find.mini.act(s, who, { t: 'look', place: find.PLACES.find((p) => go.inside[p] === inside) }, at, at, pub);
  look('a', T + 1_000, 'skagrot');
  look('a', T + 1_200, 'barry');
  assert.deepEqual([s.score.a, s.wrong.a, s.skagrot.a], [0, 1, 1], 'he’s still saying sorry');
  look('b', T + 1_300, 'barry');
  look('a', T + 2_500, 'barry');
  assert.deepEqual([s.score.a, s.score.b, go.found!.by], [0, 1, 'b']);
  assert.equal(find.mini.next(s), T + 1_300 + find.TOLD_MS);
});

test('order: the first one’s real, tapping through it gets you thrown out, and tapping through a border’s fine', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const pub = quietPub(seed);
    const s = order.mini.begin(start(seed % 2 === 0), pub);
    assert.equal(s.spells[0]!.kind, 'order');
    assert.ok(s.spells.filter((x) => x.kind === 'order').length >= 3);
    for (let i = 1; i < s.spells.length; i++) assert.ok(s.spells[i]!.from - s.spells[i - 1]!.to >= 1_100);
    order.mini.act(s, 'a', { t: 'shout', n: 20 }, T + 2_000, T + 2_000, pub);
    const real = s.spells[0]!;
    order.mini.act(s, 'a', { t: 'caught' }, real.from + 600, real.from + 600, pub);
    assert.deepEqual([s.shouts.a, s.thrown.a], [20 - order.THROWN_OUT, 1]);
    order.mini.act(s, 'a', { t: 'shout', n: 3 }, real.from + 700, real.from + 700, pub);
    assert.equal(s.shouts.a, 20 - order.THROWN_OUT, 'he’s outside');
    const nearly = s.spells.find((x) => x.kind === 'nearly');
    if (nearly) {
      order.mini.act(s, 'b', { t: 'caught' }, nearly.from + 900, nearly.from + 900, pub);
      assert.equal(s.thrown.b, 0);
    }
  }
});
