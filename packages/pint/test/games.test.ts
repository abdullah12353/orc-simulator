// The seven rounds of A Pint Too Farage, one at a time, by the rules that make them worth playing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beer, dice, harbour, hide, milk, order, pour, roll, spin, T } from './kit.ts';
import { TOPICS } from '../src/topics.ts';

const TWO = ['a', 'b'];
const start = (seed: number, twist: string | null = null, seats = TWO) => ({ seats, at: T, dice: dice({ rng: seed }), twist, had: [] as string[] });
const d = dice({ rng: 9 });

test('milkshakes: first one there gets him, the umbrella sends it back, and three hits is one for a mate', () => {
  const s = milk.mini.begin(start(3));
  const throwAt = (who: string, p: milk.Pop, lands: number) => milk.mini.act(s, who, { t: 'throw', spot: p.spot }, lands - s.flight, lands - s.flight, d);
  const nigel = s.pops.find((p) => p.face === 'nigel')!;
  throwAt('a', nigel, nigel.from + 200);
  throwAt('b', nigel, nigel.from + 250);
  assert.deepEqual([s.score.a, s.score.b, s.throws.map((t) => t.what)], [2, 0, ['hit', 'late']]);
  const rishi = s.pops.find((p) => p.face === 'rishi' && p.from > nigel.to)!;
  throwAt('b', rishi, rishi.shut[0]![0] + 100);
  assert.deepEqual([s.splats.at(-1)!.on, s.splats.at(-1)!.by, s.did.umbrella.b], ['b', null, 1]);
  throwAt('b', rishi, rishi.shut[0]![1] + 100);
  assert.equal(s.score.b, 3);
  milk.mini.act(s, 'a', { t: 'splat', on: 'b' }, T + 1, T + 1, d);
  assert.equal(s.splats.length, 1, 'he hasn’t earned it');
  milk.mini.gift!(s, 'a');
  milk.mini.act(s, 'a', { t: 'splat', on: 'b' }, T + 1, T + 1, d);
  assert.deepEqual([s.splats.at(-1)!.on, s.charge.a], ['b', 0]);
});

test('milkshakes: every night’s got plenty to throw at, Susan once at most, and nobody’s stood in anybody', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const { pops, ends } = milk.mini.begin(start(seed));
    const politicians = pops.filter((p) => milk.WORTH[p.face] > 0 && p.face !== 'goose');
    assert.ok(politicians.length >= 18, `${politicians.length} in ${seed}`);
    assert.ok(pops.filter((p) => p.face === 'susan').length <= 1);
    assert.ok(pops.every((p) => p.to <= ends && (p.face !== 'susan' || p.spot === 'window')));
    for (const spot of milk.SPOTS) {
      const here = pops.filter((p) => p.spot === spot);
      for (let i = 1; i < here.length; i++) assert.ok(here[i]!.from > here[i - 1]!.to);
    }
    // Anybody with an umbrella or a door’s out from behind it for a bit.
    for (const p of politicians) {
      const open = p.to - p.from - p.shut.reduce((n, [a, b]) => n + b - a, 0);
      assert.ok(open >= 400, `${p.face} ${open}`);
    }
  }
});

/** Pulls at `pull` until there’s that much in it. */
function pulled(pull: number, level: number) {
  let g = beer.EMPTY;
  let ms = 0;
  while (g.beer + g.foam < level && ms < 30_000) {
    g = beer.pour(g, pull, 1 / 60);
    ms += 1000 / 60;
  }
  return { ...g, ms };
}
test('pints: hard’s quick and frothy, soft’s slow and proper, and every order can be got right', () => {
  const [soft, hard] = [pulled(0.35, 0.94), pulled(1, 0.94)];
  assert.ok(hard.ms < soft.ms / 1.8, `${hard.ms} ${soft.ms}`);
  assert.ok(hard.foam > soft.foam * 3 && soft.foam < 0.15, `${hard.foam} ${soft.foam}`);
  assert.ok(soft.ms < 8_500, `a proper pint’s not to take all night: ${soft.ms}`);
  for (const o of pour.ORDERS) {
    // Beer first and froth after, whatever mix of the two comes out nearest.
    let best = 0;
    for (let first = 0.1; first <= 1; first += 0.05)
      for (let stop = 0; stop <= 1; stop += 0.04) {
        let g = beer.EMPTY;
        for (let i = 0; i < 1_800 && g.beer < o.beer * stop; i++) g = beer.pour(g, first, 1 / 60);
        for (let i = 0; i < 1_800 && g.beer + g.foam < o.beer + o.foam; i++) g = beer.pour(g, 1, 1 / 60);
        best = Math.max(best, pour.judge(o, g.beer, g.foam, g.spilled));
      }
    assert.ok(best >= 9, `${o.who}: ${best}`);
  }
  assert.equal(pour.judge(pour.ORDERS[0]!, 0, 0, 0), 0);
  assert.ok(pour.judge(pour.ORDERS[0]!, 0.8, 0.14, 0.2) < pour.judge(pour.ORDERS[0]!, 0.8, 0.14, 0));
});
test('pints: they’re served in turn, a good one’s worth a trick, and nobody serves two at once', () => {
  const s = pour.mini.begin(start(1));
  const { beer: b, foam } = s.orders[0]!;
  const serve = (n: number, at: number) => pour.mini.act(s, 'a', { t: 'serve', n, beer: b, foam, spilled: 0 }, at, at, d);
  serve(1, T + 2_000);
  serve(0, T + 2_000);
  serve(1, T + 2_100);
  assert.deepEqual([s.pints.a!.length, s.pints.a![0]!.points, s.tricks.a!.length], [1, 10, 1]);
  pour.mini.act(s, 'a', { t: 'trick', on: 'a' }, T + 3_000, T + 3_000, d);
  pour.mini.act(s, 'a', { t: 'trick', on: 'b' }, T + 3_000, T + 3_000, d);
  pour.mini.act(s, 'a', { t: 'trick', on: 'b' }, T + 3_000, T + 3_000, d);
  assert.deepEqual([s.played.length, s.played[0]!.on], [1, 'b']);
});

test('spin: a whopper pays best and costs most, and forgetting what you said’s a U-turn', () => {
  const s = spin.mini.begin(start(4));
  let now = T + 1_000;
  const go = (who: string, a: Record<string, unknown>) => spin.mini.act(s, who, a, now, now, d);
  const on = () => (now = spin.mini.next(s)! + 1, spin.mini.tick(s, now, d));
  go('a', { t: 'say', q: 0, which: 2 });
  assert.deepEqual(spin.mini.view(s, 'b', now).told, []);
  go('b', { t: 'say', q: 0, which: 0 });
  assert.ok(spin.mini.next(s)! < now + 1_000, 'they’ve both said');
  on();
  const told = spin.mini.view(s, 'b', now).told;
  assert.deepEqual([told.length, told[0]!.who, told[0]!.was], [1, 'a', null]);
  go('b', { t: 'call', q: 0, on: 'a', liar: true });
  go('a', { t: 'call', q: 0, on: 'b', liar: true });
  on();
  // Caught with a whopper and called an honest man a liar: -3 -1. He gets 3 for each.
  assert.deepEqual([s.score.a, s.score.b], [-4, 6]);
  assert.equal(spin.mini.view(s, 'b', now).told.find((t) => t.who === 'a')!.was, 2);
  on(), on(), on(), on();
  assert.equal(spin.mini.view(s, 'a', now).kind, 'interview');
  const before = { ...s.score };
  go('a', { t: 'answer', which: 2 });
  go('b', { t: 'answer', which: 1 });
  on();
  assert.deepEqual([s.score.a! - before.a!, s.score.b! - before.b!], [2, -2]);
  assert.deepEqual(spin.mini.view(s, 'a', now).uturns.map((u) => u.same), [true, false]);
  on();
  assert.ok(now >= spin.mini.ends(s));
});
test('spin: three different answers to everything, short enough to read with a pint in your hand', () => {
  assert.equal(new Set(TOPICS.map((t) => t.id)).size, TOPICS.length);
  for (const t of TOPICS) {
    assert.equal(new Set(t.says).size, 3);
    for (const x of [...t.says, ...t.leaks]) assert.ok(x.length <= 88 && /[.!?]$/.test(x), `${t.id}: ${x}`);
  }
  // Two a head, so two nights with three before it's all been said.
  assert.ok(TOPICS.length >= 18);
});

test('harbour: the newest rule wins, one about everything covers the rest, and Barry’s always gets in', () => {
  const rule = (id: number, key: harbour.Rule['key'], value: string, yes: boolean): harbour.Rule => ({ id, at: T + id, key, value, in: yes, text: '', by: null });
  const cheese: harbour.Boat = { id: 1, cargo: 'cheese', hull: 'red', form: true };
  const rules = [rule(1, 'all', '', false), rule(2, 'cargo', 'cheese', true), rule(3, 'hull', 'red', false)];
  assert.equal(harbour.verdict(rules, cheese, T + 2).in, true);
  assert.equal(harbour.verdict(rules, cheese, T + 3).in, false);
  assert.equal(harbour.verdict([...rules, rule(4, 'all', '', true)], cheese, T + 4).in, true);
  assert.equal(harbour.verdict(rules, { ...cheese, whose: 'barry' }, T + 9).in, true);
  assert.equal(harbour.verdict(rules, { ...cheese, whose: 'bote' }, T + 9).in, false);
});
test('harbour: whatever goes to Rwanda comes back, five right’s a law, and only one of them gets the boat', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = harbour.mini.begin(start(seed));
    let now = T + 2_500;
    const first = s.queue.a![0]!;
    harbour.mini.act(s, 'a', { t: 'stamp', id: first.id, to: 'rwanda' }, now, now, d);
    assert.deepEqual([s.queue.a!.findIndex((b) => b.id === first.id), s.score.a, s.did.millions.a], [4, 0, 58]);
    for (let i = 0; i < harbour.STREAK; i++) {
      now += 300;
      const b = s.queue.a![0]!;
      harbour.mini.act(s, 'a', { t: 'stamp', id: b.id, to: harbour.verdict(s.rules.a!, b, now).in ? 'in' : 'out' }, now, now, d);
    }
    assert.deepEqual([s.score.a, s.laws.a, s.streak.a], [5, 1, 0]);
    const was = s.rules.b!.length;
    const next = s.queue.b!.slice(1, 5).map((b) => harbour.verdict(s.rules.b!, b, now + 300).in);
    harbour.mini.act(s, 'a', { t: 'law', on: 'b' }, now, now, d);
    assert.equal(s.rules.b!.length, was + 1);
    assert.notDeepEqual(s.queue.b!.slice(1, 5).map((b) => harbour.verdict(s.rules.b!, b, now + 300).in), next, 'it matters');
    now = harbour.mini.next(s)!;
    harbour.mini.tick(s, now, d);
    const boat = s.queue.a!.find((b) => b.whose)!;
    assert.equal(s.queue.b!.find((b) => b.whose)!.id, boat.id);
    if (boat.whose !== 'barry') continue;
    for (const who of ['b', 'a']) {
      while (s.queue[who]![0]!.id !== boat.id) s.queue[who]!.shift();
      const had = s.score[who]!;
      harbour.mini.act(s, who, { t: 'stamp', id: boat.id, to: 'in' }, now, now, d);
      assert.equal(s.score[who]! - had, who === 'b' ? harbour.BARRYS : 0);
    }
  }
});
test('harbour: every wall has something on it that matters, and reads right', () => {
  // One of everything there is.
  const boats = harbour.CARGOES.flatMap((cargo) => harbour.HULLS.flatMap((hull) => [true, false].map((form) => ({ id: 0, cargo, hull, form }))));
  for (let seed = 1; seed <= 60; seed++) {
    const s = harbour.mini.begin(start(seed));
    for (const r of s.rules.a!) assert.ok(r.text.length > 5 && r.text.length < 62 && !/^(Cheese|Wine|Fish) (are|get|go) /.test(r.text) && !/undefined/.test(r.text), r.text);
    let both = 0;
    for (let t = T; t < s.ends; t += 5_000) {
      const says = new Set(boats.map((b) => harbour.verdict(s.rules.a!, b, t).in));
      both += Number(says.size === 2);
    }
    assert.ok(both >= 4, `seed ${seed}: it’s nearly always the same answer`);
  }
});

test('hiding: he’s found where he is, not where he’s been, and he gives himself away if he’s not shushed', () => {
  const s = hide.mini.begin(start(2));
  const g = s.goes[0]!;
  const [hider, seeker] = [g.hider, g.hider === 'a' ? 'b' : 'a'];
  const act = (who: string, a: Record<string, unknown>, at: number) => hide.mini.act(s, who, a, at, at, d);
  g.next = Infinity;
  g.grass = null;
  act(seeker, { t: 'look', place: 'barrel' }, T + 100);
  assert.equal(g.looks.length, 0, 'she’s not here yet');
  act(hider, { t: 'move', place: 'table' }, T + 100);
  act(hider, { t: 'move', place: 'barrel' }, T + 200);
  assert.equal(g.place, 'barrel');
  // Looked for, and shoved next door just in time.
  act(seeker, { t: 'look', place: 'barrel' }, g.from + 100);
  act(hider, { t: 'move', place: 'table' }, g.from + 300);
  assert.equal(g.place, 'barrel', 'it’s too far');
  act(hider, { t: 'move', place: 'fridge' }, g.from + 300);
  assert.deepEqual(hide.mini.view(s, seeker, g.from + 400).clues.at(-1)!.places, ['barrel', 'fridge']);
  hide.mini.tick(s, g.from + 100 + hide.LOOK_MS, d);
  assert.deepEqual([g.looks[0]!.found, g.looks[0]!.warm, g.found], [false, true, null]);
  // Some wisdom, and nobody shushed him.
  hide.mini.tick(s, g.from + 2_000, d);
  g.next = g.from + 2_500;
  hide.mini.tick(s, g.from + 2_500, d);
  assert.ok(hide.mini.view(s, hider, 0).wisdom && !hide.mini.view(s, seeker, 0).wisdom);
  hide.mini.tick(s, g.from + 2_500 + hide.WISDOM_MS, d);
  assert.deepEqual([g.clues.at(-1)!.kind, g.clues.at(-1)!.places, g.blurted], ['blurt', ['fridge'], 1]);
  act(seeker, { t: 'look', place: 'fridge' }, g.from + 5_000);
  hide.mini.tick(s, g.from + 5_000 + hide.LOOK_MS, d);
  assert.equal(g.found!.by, seeker);
  const tally = hide.mini.tally(s);
  assert.deepEqual([tally[hider], tally[seeker]], [6, hide.FOUND]);
  hide.mini.tick(s, g.over, d);
  assert.deepEqual([s.goes.length, s.goes[1]!.hider], [2, seeker]);
});
test('hiding: if nobody finds him it all comes out anyway, and everybody gets a go', () => {
  for (const seats of [TWO, ['a', 'b', 'c']]) {
    const s = hide.mini.begin(start(6, 'nine', seats));
    let now = T;
    for (let i = 0; i < 400 && now < hide.mini.ends(s); i++) {
      now = Math.max(now + 1, hide.mini.next(s)!);
      hide.mini.tick(s, now, d);
    }
    assert.equal(new Set(s.goes.map((g) => g.hider)).size, seats.length);
    assert.ok(s.goes.every((g) => g.told && g.blurted > 1));
    assert.ok(now - T <= 65_000, `${now - T}`);
  }
});

test('sausage rolls: sold in time’s money, held too long’s nothing, and panicking brings it on', () => {
  const s = roll.mini.begin(start(8));
  const lot = s.lots[0]!;
  lot.crash = T + 8_000;
  roll.mini.act(s, 'a', { t: 'panic' }, T + 1_000, T + 1_000, d);
  assert.equal(lot.panics, 0, 'he’s still holding one');
  roll.mini.act(s, 'a', { t: 'sell' }, T + 3_000, T + 3_000, d);
  assert.equal(lot.sold.a!.pence, roll.price(3_000, null));
  for (let i = 0; i < 40; i++) roll.mini.act(s, 'a', { t: 'panic' }, T + 3_100, T + 3_100, d);
  assert.equal(lot.crash, T + 8_000 - 20 * 130);
  assert.equal(roll.mini.view(s, 'b', T + 3_200).now!.crash, null);
  roll.mini.tick(s, lot.crash, d);
  // It got here late, but he'd let go in time.
  roll.mini.act(s, 'b', { t: 'sell' }, lot.crash - 50, lot.crash + 200, d);
  assert.ok(lot.sold.b);
  roll.mini.act(s, 'b', { t: 'sell' }, lot.crash + 50, lot.crash + 250, d);
  assert.equal(roll.mini.tally(s).b, roll.price(lot.crash - 50 - T, null));
});
test('sausage rolls: there’s money in it, and the lettuce is usually right', () => {
  let warned = 0;
  let lots = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const [lot] = roll.mini.begin(start(seed)).lots;
    lots++;
    const last = lot!.droops.at(-1);
    if (last !== undefined && lot!.crash - last < 1_900) warned++;
    assert.ok(lot!.crash - lot!.from > 1_000 && lot!.crash - lot!.from < 12_000);
  }
  assert.ok(warned / lots > 0.6 && warned / lots < 0.95, `${warned / lots}`);
  assert.ok(roll.price(10_000, null) > 1_000 && roll.price(10_000, null) < 1_300);
});

test('order: shouting counts, shouting over the Speaker gets you thrown out, and a point of order isn’t for you', () => {
  const s = order.mini.begin(start(3));
  s.spells = [{ from: T + 5_000, to: T + 6_500, kind: 'order', says: 'ORDER!' }];
  const go = (who: string, a: Record<string, unknown>, at: number) => order.mini.act(s, who, a, at, at, d);
  go('a', { t: 'shout', n: 12 }, T + 1_000);
  go('a', { t: 'shout', n: 9_999 }, T + 1_100);
  assert.ok(s.shouts.a! <= 12 + 4);
  go('a', { t: 'caught' }, T + 3_000);
  assert.equal(s.thrown.a, 0, 'nobody’d said anything');
  const had = s.shouts.a!;
  go('a', { t: 'caught' }, T + 5_600);
  assert.deepEqual([s.shouts.a, s.thrown.a], [had - order.THROWN_OUT, 1]);
  go('a', { t: 'shout', n: 5 }, T + 6_600);
  assert.equal(s.shouts.a, had - order.THROWN_OUT, 'he’s outside');
  go('b', { t: 'point' }, T + 10_000);
  go('b', { t: 'point' }, T + 14_000);
  const mine = s.spells.filter((x) => x.by === 'b');
  assert.equal(mine.length, 1);
  go('b', { t: 'caught' }, mine[0]!.from + 100);
  assert.equal(s.thrown.b, 0);
});
