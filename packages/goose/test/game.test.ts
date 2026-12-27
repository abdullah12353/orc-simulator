// Who's Got the Goose?'s rules (#95), played out hundreds of times by phones that tap at random.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { act, BELL, holder, host, MAX_PLAYERS, MIN_PLAYERS, newRoom, playerByKey, Refused, setAway, speaker, TARGETS, turnipsToWin, view, type Action, type CardId, type Playable, type PlayerId, type State } from '../src/index.ts';

const NAMES = ['Dave', 'Baz', 'Tom', 'Gaz', 'Mo', 'Ali', 'Jim', 'Kev'];

/** Test-side randomness, apart from the game's own. */
function dice(seed: number) {
  let x = seed * 7919 + 13;
  return (n: number) => {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    return Math.floor((x / 4294967296) * n);
  };
}
function lobby(n: number, seed = 1): State {
  let s = newRoom('BCDF', seed);
  for (const name of NAMES.slice(0, n)) s = act(s, null, { t: 'join', key: `key-${name}`, name });
  return s;
}
const started = (n: number, seed = 1) => act(lobby(n, seed), 'p1', { t: 'start' });
/** Whoever's turn it is, with the two cards the test wants him to have. */
function holding(s: State, held: CardId, drawn: Playable, others: Partial<Record<PlayerId, CardId>> = {}): State {
  const by = s.seats[s.turn]!;
  const goose = Object.values(others).includes('goose') || held === 'goose' ? null : s.seats.find((id) => id !== by && !others[id])!;
  const hands = Object.fromEntries(s.seats.map((id) => [id, id === by ? held : (others[id] ?? (id === goose ? 'goose' : 'pass'))]));
  return { ...s, hands, drawn };
}
const play = (s: State, card: Playable, ...on: PlayerId[]) => act(s, s.seats[s.turn]!, { t: 'play', at: s.at, card, on });

/** One random tap from somebody the game's waiting for. */
function tap(s: State, roll: (n: number) => number): State {
  const { phase, at } = s;
  if (phase === 'told' || phase === 'over') return act(s, host(s), { t: 'next', at });
  if (phase === 'bell') {
    const who = s.seats.filter((id) => !s.picks[id])[0]!;
    const others = s.seats.filter((id) => id !== who);
    return act(s, who, { t: 'point', at, who: others[roll(others.length)]! });
  }
  const by = s.seats[s.turn]!;
  const you = view(s, by).you!;
  const cards = [you.card, you.drawn!].filter((c): c is Playable => c !== 'goose');
  const card = cards[roll(cards.length)]!;
  const free = s.seats.filter((id) => card === 'listen' || id !== by);
  const on: PlayerId[] = [];
  while (on.length < TARGETS[card]) on.push(...free.splice(roll(free.length), 1));
  return act(s, by, { t: 'play', at, card, on });
}

test('every game ends, with one goose all the way through and the bell when it said', () => {
  for (let n = MIN_PLAYERS; n <= MAX_PLAYERS; n++) {
    for (let seed = 1; seed <= 60; seed++) {
      const roll = dice(seed * 31 + n);
      let s = started(n, seed);
      let taps = 0;
      while (s.phase !== 'over') {
        assert.ok(++taps < 5_000, 'it never ended');
        if (s.phase === 'turn') {
          assert.equal(Object.values(s.hands).filter((c) => c === 'goose').length, 1);
          assert.notEqual(s.hands[s.seats[s.turn]!], s.drawn, 'there’s always a choice');
          assert.ok(s.moves.length < s.bellAfter);
        }
        if (s.phase === 'bell') assert.ok(s.moves.length >= n * BELL.least && s.moves.length <= n * BELL.most);
        s = tap(s, roll);
      }
      assert.ok(Math.max(...s.players.map((p) => p.turnips)) >= turnipsToWin(n));
      s = tap(s, roll);
      assert.deepEqual([s.phase, ...s.players.map((p) => p.turnips)], ['lobby', ...Array<number>(n).fill(0)]);
    }
  }
});

test('Listen honks for either of them, and burps for neither', () => {
  const s = holding(started(5), 'listen', 'peek', { p3: 'goose' });
  assert.equal(s.seats[s.turn], 'p1');
  const heard = (...on: PlayerId[]) => view(play(s, 'listen', ...on), 'p5').moves[0]!.honk;
  assert.equal(heard('p2', 'p3'), true);
  assert.equal(heard('p2', 'p4'), false);
  // Yourself and one other: everybody hears one of you, and you know which.
  assert.equal(heard('p1', 'p3'), true);
  assert.throws(() => play(s, 'listen', 'p3'), Refused);
  assert.throws(() => play(s, 'listen', 'p3', 'p3'), Refused);
});

test('Peek is for one pair of eyes', () => {
  const s = play(holding(started(4), 'peek', 'pass', { p3: 'goose' }), 'peek', 'p3');
  assert.deepEqual(view(s, 'p1').moves[0]!.mine, { saw: 'goose' });
  for (const id of ['p2', 'p3', 'p4']) {
    const m = view(s, id).moves[0]!;
    assert.deepEqual([m.on, m.mine], [['p3'], null]);
  }
});

test('Swap moves the goose, and only the two of them know who', () => {
  const s = play(holding(started(4), 'swap', 'pass', { p3: 'goose' }), 'swap', 'p3');
  assert.equal(holder(s), 'p1');
  assert.deepEqual(view(s, 'p1').moves[0]!.mine, { gave: 'pass', to: 'p3', got: 'goose', from: 'p3' });
  assert.deepEqual(view(s, 'p3').moves[0]!.mine, { gave: 'goose', to: 'p1', got: 'pass', from: 'p1' });
  for (const id of ['p2', 'p4']) {
    const m = view(s, id).moves[0]!;
    assert.deepEqual([m.on, m.mine], [[], null]);
  }
});

test('once everybody’s pointed, it all comes out: who swapped with who, and everywhere the goose went', () => {
  let s = holding(started(4), 'swap', 'pass', { p3: 'goose' });
  s = play(s, 'swap', 'p3');
  s = play(holding(s, 'pass', 'listen', { p1: 'goose' }), 'pass');
  s = play(holding(s, 'peek', 'swap', { p2: 'goose' }), 'peek', 'p1');
  while (s.phase !== 'told') s = act(s, 'p1', { t: 'force', at: s.at });
  const v = view(s, 'p4');
  assert.deepEqual(v.moves[0]!.on, ['p3']);
  assert.deepEqual(v.told!.trail.slice(0, 3), [{ no: 0, who: 'p3' }, { no: 1, who: 'p1' }, { no: 2, who: 'p2' }]);
  assert.equal(v.told!.trail.at(-1)!.who, v.told!.goose);
});

test('Pass sends every card on to the next one round', () => {
  const s = play(holding(started(4), 'pass', 'listen', { p2: 'peek', p3: 'swap', p4: 'goose' }), 'pass');
  assert.deepEqual(s.hands, { p1: 'goose', p2: 'listen', p3: 'peek', p4: 'swap' });
  assert.deepEqual(view(s, 'p1').moves[0]!.mine, { gave: 'listen', to: 'p2', got: 'goose', from: 'p4' });
});

test('the goose can’t be played, and nor can a card you haven’t got', () => {
  const s = holding(started(4), 'goose', 'pass');
  assert.throws(() => play(s, 'goose' as Playable), Refused);
  assert.throws(() => play(s, 'peek', 'p2'), Refused);
  assert.throws(() => act(s, 'p2', { t: 'play', at: s.at, card: 'pass', on: [] }), Refused);
  assert.equal(holder(play(s, 'pass')), 'p2');
});

test('nobody’s phone is told anybody else’s card, or when the bell is', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const roll = dice(seed);
    let s = started(5, seed);
    while (s.phase !== 'told') {
      for (const me of s.seats) {
        // Change everything he's not allowed to know, and he can't tell the difference.
        const v = view(s, me);
        const others = s.seats.filter((id) => id !== me);
        const hands = { ...s.hands, ...Object.fromEntries(others.map((id, i) => [id, s.hands[others[(i + 1) % others.length]!]!])) };
        const picks = Object.fromEntries(Object.keys(s.picks).map((id) => [id, id === me ? s.picks[id]! : 'p1']));
        const drawn: Playable | null = s.phase === 'turn' && s.seats[s.turn] !== me ? 'peek' : s.drawn;
        assert.deepEqual(view({ ...s, hands, picks, drawn, bellAfter: 99, rng: 7 }, me), v);
        assert.ok(!JSON.stringify(v).includes('key-'));
        assert.equal(v.told, null);
      }
      s = tap(s, roll);
    }
  }
});

test('a right pick’s a turnip, and the goose gets one for every mate he fooled', () => {
  let s = { ...holding(started(5), 'peek', 'pass', { p4: 'goose' }), phase: 'bell' as const };
  const point = (id: PlayerId, who: PlayerId) => (s = act(s, id, { t: 'point', at: s.at, who }) as typeof s);
  point('p1', 'p4');
  point('p2', 'p3');
  point('p2', 'p5');
  assert.throws(() => point('p3', 'p3'), Refused);
  point('p3', 'p4');
  assert.equal(view(s, 'p1').told, null);
  point('p4', 'p1');
  point('p5', 'p1');
  assert.deepEqual(s.won, { p1: 1, p2: 0, p3: 1, p4: 2, p5: 0 });
  assert.equal(view(s, 'p2').told!.goose, 'p4');
});

test('the host can move it on, and whoever never pointed wins nobody anything', () => {
  let s = started(4);
  assert.throws(() => act(s, 'p2', { t: 'force', at: s.at }), Refused);
  while (s.phase === 'turn') s = act(s, 'p1', { t: 'force', at: s.at });
  s = act(s, 'p1', { t: 'force', at: s.at });
  assert.deepEqual([s.phase, ...Object.values(s.won)], ['told', 0, 0, 0, 0]);
});

test('a late tap lands on nothing', () => {
  const s = started(4);
  const after = act(s, 'p1', { t: 'force', at: s.at });
  assert.equal(act(after, 'p1', { t: 'force', at: s.at }), after);
});

test('the lobby: seats, names, faces and who’s in', () => {
  let s = lobby(8);
  assert.equal(new Set(s.players.map((p) => p.orc)).size, 8);
  assert.throws(() => act(s, null, { t: 'join', key: 'key-Nige', name: 'Nige' }), Refused);
  s = act(s, 'p1', { t: 'kick', who: 'p8' });
  assert.throws(() => act(s, null, { t: 'join', key: 'key-x', name: 'dave' }), Refused);
  // Moving somebody up doesn't make him the host.
  s = act(s, 'p1', { t: 'earlier', who: 'p2' });
  assert.deepEqual([s.players[0]!.id, host(s)], ['p2', 'p1']);
  assert.throws(() => act(s, 'p2', { t: 'earlier', who: 'p3' }), Refused);
  assert.throws(() => act(lobby(3), 'p1', { t: 'start' }), Refused);
});

test('an orc makes up the numbers, and gives up his seat for a mate', () => {
  let s = lobby(2);
  assert.throws(() => act(s, 'p2', { t: 'stand-in' }), Refused);
  while (s.players.length < 8) s = act(s, 'p1', { t: 'stand-in' });
  assert.throws(() => act(s, 'p1', { t: 'stand-in' }), Refused);
  assert.equal(new Set(s.players.flatMap((p) => [p.name, p.orc])).size, 16);
  assert.equal(playerByKey(s, ''), undefined, 'no phone’s an orc');
  s = act(s, null, { t: 'join', key: 'key-Kev', name: 'Kev' });
  assert.deepEqual([s.players.length, s.players.at(-1)!.name, s.players.filter((p) => p.standIn).length], [8, 'Kev', 5]);
  // The host's always got a phone, even if it's asleep.
  for (const id of ['p1', 'p2', 'p9']) s = setAway(s, id, true);
  assert.deepEqual([host(s), speaker(s)], ['p1', 'p1']);
});

test('a phone that’s asleep misses the next deal, and one that’s new is in it', () => {
  let s = started(5);
  s = act(s, null, { t: 'join', key: 'key-Ali', name: 'Ali' });
  assert.equal(view(s, 'p6').you, null);
  s = setAway(s, 'p2', true);
  while (s.phase !== 'told') s = act(s, 'p1', { t: 'force', at: s.at });
  s = act(s, 'p1', { t: 'next', at: s.at });
  assert.deepEqual([s.phase, s.round, s.seats], ['turn', 2, ['p1', 'p3', 'p4', 'p5', 'p6']]);
});

test('one phone makes the noises', () => {
  let s = lobby(4);
  const on = (who: PlayerId, yes: boolean) => (s = act(s, who, { t: 'speaker', on: yes } satisfies Action));
  assert.equal(speaker(s), 'p1');
  on('p3', true);
  assert.equal(speaker(s), 'p3');
  assert.equal(speaker(setAway(s, 'p3', true)), 'p1');
  on('p1', false);
  assert.equal(speaker(s), 'p3', 'it isn’t his to turn off');
  on('p3', false);
  assert.equal(speaker(s), null);
});
