// Moat Means Moat's rules (#83), played out hundreds of times by phones that tap at random.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { content } from '@orc/content';
import {
  act,
  banks,
  chair,
  crewSize,
  CRISES,
  host,
  MAX_PLAYERS,
  newRoom,
  NOBODY,
  playerByKey,
  reader,
  Refused,
  ROW_MS,
  setAway,
  SNITCH_GAP_MS,
  tick,
  view,
  waitingFor,
  type Action,
  type State,
} from '../src/index.ts';

const NAMES = ['Dave', 'Baz', 'Tom', 'Gaz', 'Mo', 'Ali', 'Jim', 'Kev'];

/** Test-side randomness, apart from the game's own. */
function dice(seed: number) {
  let x = seed * 7919 + 13;
  return (n: number) => {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    return Math.floor((x / 4294967296) * n);
  };
}

function room(players: number, seed = 1): State {
  let s = newRoom('BCDF', seed, 0);
  for (let i = 0; i < players; i++) s = act(s, null, { t: 'join', key: `secret-key-${i}`, name: NAMES[i]! }, 0);
  return s;
}

/** One sensible move by whoever the game is waiting for. */
function move(s: State, roll: (n: number) => number, now: number): State {
  const who = waitingFor(s)[0];
  const go = (a: Action, by = who!) => act(s, by, a, now);
  const others = s.seats.filter((id) => id !== who);
  switch (s.phase) {
    case 'lobby':
      return go({ t: 'start' }, host(s)!);
    case 'paper':
      return go({ t: 'again' }, host(s)!);
    case 'moat':
      return go({ t: 'next' }, host(s)!);
    case 'deal':
      return go({ t: 'ready' });
    case 'row':
    case 'last-row':
      return roll(2) ? go({ t: 'next' }, chair(s)!) : tick(s, s.deadline!);
    case 'plan': {
      const seats = [...s.seats];
      const crew = Array.from({ length: crewSize(seats.length) }, () => seats.splice(roll(seats.length), 1)[0]!);
      return go({ t: 'plan', plan: roll(2) as 0 | 1, crew });
    }
    case 'deeds': {
      const goose = s.players.find((p) => p.id === who)!.goose;
      return s.crew.includes(who!) ? go({ t: 'deed', wreck: goose || (who! in s.bribed && roll(2) === 0) }) : go({ t: 'bet', disaster: roll(2) === 0 });
    }
    case 'bills': {
      const hand = s.hands[who!]!;
      return go({ t: 'bill', trigger: hand.triggers[roll(3)]!, penalty: hand.penalties[roll(3)]! });
    }
    case 'ballot': {
      const open = s.bills.flatMap((b, i) => (b.by === who ? [] : [i]));
      return go({ t: 'ballot', bill: open[roll(open.length)]! });
    }
    case 'accuse':
      return go({ t: 'accuse', who: roll(6) === 0 ? NOBODY : others[roll(others.length)]! });
    default:
      return go({ t: 'next' });
  }
}

const until = (s: State, phase: State['phase'], roll = dice(1)): State => {
  for (let i = 0; s.phase !== phase; i++) {
    assert.ok(i < 500, `never got to ${phase}`);
    s = move(s, roll, 1_000_000);
  }
  return s;
};

/** Nothing on this phone gives away what it shouldn't. */
function noLeaks(s: State, id: string): void {
  const v = view(s, id);
  const seen = JSON.stringify(v);
  assert.ok(!seen.includes('secret-key'), 'a phone’s key is in a view');
  if (s.phase === 'moat' || s.phase === 'paper') return;
  assert.equal(v.ending, null);
  assert.ok(!('deeds' in v) && !('bets' in v) && !('bribed' in v) && !('whispers' in v) && !('results' in v) && !('rng' in v));
  const me = s.players.find((p) => p.id === id)!;
  for (const p of v.players) assert.ok(!('goose' in p) && !('aim' in p) && !('bribes' in p) && !('key' in p));
  if (v.you && !me.goose) assert.deepEqual(v.you.otherGeese, []);
  if (s.phase === 'result') {
    const wreckers = v.result!.wreckers;
    assert.ok(!seen.includes('"wreck"'), 'a result says who wrecked it');
    assert.equal(wreckers, s.crew.filter((c) => s.deeds[c] === 'wreck').length);
    // Someone who was bribed looks like everyone else afterwards.
    assert.equal(v.result!.whispers.length, s.seats.length);
    for (const b of banks.BRIBES) assert.ok(!seen.includes(b.slice(0, 20)));
  }
  if (s.phase === 'ballot') for (const b of v.bills) assert.deepEqual(Object.keys(b).sort(), ['mine', 'text']);
  if (s.phase === 'deeds' || s.phase === 'row' || s.phase === 'plan') {
    if (!(id in s.bribed)) assert.equal(v.bribe, null);
    assert.equal(v.whisper, s.whispers[id]?.text ?? null);
  }
}

test('hundreds of games play to the end, at every size, and no phone ever learns too much', () => {
  const tally: Record<string, number> = {};
  for (let seed = 1; seed <= 120; seed++) {
    const roll = dice(seed);
    const n = 3 + (seed % 6);
    let s = room(n, seed * 31);
    if (seed % 2) s = act(s, host(s), { t: 'crises', n: 4 }, 0);
    let now = 1_000_000;
    for (let game = 1; game <= 4; game++) {
      s = until(s, 'deal', roll);
      const orcs = s.seats.map((id) => s.players.find((p) => p.id === id)!.orc);
      assert.equal(new Set(orcs).size, n, 'two players got the same orc');
      const geese = s.players.filter((p) => p.goose).length;
      if (game === 1) assert.equal(geese, 1, 'the first game always has one goose');
      assert.ok(geese <= (n >= 6 ? 2 : 1));
      for (const p of s.players) assert.equal(p.aim === null, p.goose);
      for (let i = 0; s.phase !== 'paper'; i++) {
        assert.ok(i < 400, 'the game never ends');
        for (const p of s.players) noLeaks(s, p.id);
        now += 7_000;
        // A bit of snitching on the way.
        if (roll(8) === 0 && s.phase !== 'moat') {
          const by = s.seats[roll(n)]!;
          const on = s.seats.filter((x) => x !== by)[roll(n - 1)]!;
          s = act(s, by, { t: 'snitch', on, law: roll(s.laws.length) }, now);
          assert.equal(s.snitch!.on, on);
        }
        s = move(s, roll, now);
        s = JSON.parse(JSON.stringify(s)) as State;
      }
      assert.equal(s.results.length, s.crises);
      assert.equal(s.laws.length, (s.twist === 'strict' ? 2 : 1) + s.crises - 1);
      assert.ok(!JSON.stringify(s.ending).includes('{'.concat('crew')), 'an unfilled blank');
      for (const r of s.results) assert.ok(!/[{}]/.test(r.text + r.whispers.map((w) => w.told).join()), r.text);
      for (const p of s.ending!.paper) assert.ok(!/[{}]|undefined|\(\)/.test(p.text.join() + p.title), p.text.join());
      assert.equal(s.ending!.score.length, n);
      const key = `${geese} geese: ${s.ending!.winner}`;
      tally[key] = (tally[key] ?? 0) + 1;
    }
  }
  // Random tapping should leave both sides a fair share of the games with a goose in.
  const geese = (tally['1 geese: geese'] ?? 0) / ((tally['1 geese: geese'] ?? 0) + (tally['1 geese: fortress'] ?? 0));
  assert.ok(geese > 0.25 && geese < 0.65, `a lone goose wins ${Math.round(geese * 100)}% of random games: ${JSON.stringify(tally)}`);
});

test('another go in the same room brings new crises, and everyone a different orc', () => {
  for (const n of [3, 6, 8]) {
    const roll = dice(5);
    let s = room(n, 99);
    const crises: string[] = [];
    let before: string[] = [];
    for (let g = 0; g < 4; g++) {
      s = until(s, 'deal', roll);
      const orcs = s.players.map((p) => p.orc);
      orcs.forEach((orc, i) => assert.notEqual(orc, before[i], 'the same orc twice running'));
      // The drawn ones first: nobody gets a stand-in until all six are out.
      assert.equal(orcs.filter((o) => banks.FIRST_CAST.includes(o)).length, Math.min(n, 6));
      before = orcs;
      s = until(s, 'paper', roll);
      crises.push(...s.results.map((r) => r.crisis));
    }
    assert.equal(new Set(crises).size, 12);
  }
});

test('one phone makes the noises: the host’s, until somebody takes it on or turns it off', () => {
  let s = room(3);
  assert.equal(view(s, 'p2').speaker, 'p1');
  s = act(s, 'p2', { t: 'quiet', on: true }, 0);
  assert.deepEqual(view(s, 'p1').players.map((p) => p.quiet).slice(0, 2), [false, true]);
  s = act(s, 'p2', { t: 'speaker', on: true }, 0);
  assert.equal(view(s, 'p1').players[1]!.quiet, false, 'a phone that takes it on can’t be keeping quiet');
  assert.equal(view(s, 'p1').speaker, 'p2');
  assert.equal(view(setAway(s, 'p2', true), 'p1').speaker, 'p1', 'his phone’s gone to sleep, so the host’s has it');
  s = act(s, 'p1', { t: 'speaker', on: false }, 0);
  assert.equal(view(s, 'p1').speaker, 'p2', 'only the speaker can turn itself off');
  s = act(s, 'p2', { t: 'speaker', on: false }, 0);
  assert.equal(view(until(s, 'row'), 'p1').speaker, null);
});

test('it takes three, and only the host starts it', () => {
  assert.throws(() => act(room(2), 'p1', { t: 'start' }, 0), Refused);
  assert.throws(() => act(room(3), 'p2', { t: 'start' }, 0), Refused);
  assert.equal(act(room(3), 'p1', { t: 'start' }, 0).phase, 'deal');
});

test('names are tidied and never doubled, and a room holds eight', () => {
  let s = room(1);
  assert.throws(() => act(s, null, { t: 'join', key: 'x', name: 'dave' }, 0), /already a dave/);
  assert.throws(() => act(s, null, { t: 'join', key: 'x', name: ' \n ' }, 0), /need a name/);
  s = act(s, null, { t: 'join', key: 'x', name: '  Big\u0000   Baz the Magnificent ' }, 0);
  assert.equal(playerByKey(s, 'x')!.name, 'Big Baz the Ma');
  assert.throws(() => act(room(MAX_PLAYERS), null, { t: 'join', key: 'y', name: 'Ninth' }, 0), /full/);
  assert.equal(act(s, null, { t: 'join', key: 'x', name: 'Someone' }, 0).players.length, 2, 'the same phone never joins twice');
});

test('someone who turns up halfway watches, then plays the next one', () => {
  let s = until(room(3), 'row');
  s = act(s, null, { t: 'join', key: 'late', name: 'Late' }, 0);
  const late = playerByKey(s, 'late')!.id;
  assert.equal(view(s, late).you, null);
  assert.equal(view(s, late).whisper, null);
  assert.throws(() => act(s, late, { t: 'snitch', on: 'p1', law: 0 }, 1e6), /next game/);
  s = until(until(s, 'paper'), 'deal');
  assert.ok(view(s, late).you);
});

test('a locked phone holds nothing up once the host says so, and the host is always someone who’s there', () => {
  let s = until(room(4), 'deeds');
  const gone = waitingFor(s)[0]!;
  s = setAway(s, gone, true);
  assert.equal(s.phase, 'deeds', 'a locked phone isn’t a vote');
  const by = host(s)!;
  assert.notEqual(by, gone);
  assert.throws(() => act(s, s.seats.find((x) => x !== by && x !== gone)!, { t: 'force', phase: 'deeds' }, 0), /Only the host/);
  const moved = act(s, by, { t: 'force', phase: 'deeds' }, 0);
  assert.equal(moved.phase, 'result');
  assert.equal(act(moved, by, { t: 'force', phase: 'deeds' }, 0).phase, 'result', 'a second, late tap skips nothing');
});

test('the host can move on from every phase with nobody else tapping, and the game still ends', () => {
  let s = act(room(6, 4), 'p1', { t: 'start' }, 0);
  for (let i = 0; s.phase !== 'paper'; i++) {
    assert.ok(i < 100);
    s = act(s, 'p1', { t: 'force', phase: s.phase }, i);
  }
  assert.equal(s.ending!.thrown, null);
  assert.ok(s.results.every((r) => r.wreckers === 0), 'whoever doesn’t choose does his bit');
});

test('the row ends on the clock, and the Chair can end it sooner', () => {
  let s = until(room(4), 'crisis');
  s = act(s, reader(s)!, { t: 'next' }, 5_000);
  assert.equal(s.deadline, 5_000 + ROW_MS);
  assert.equal(tick(s, 5_000 + ROW_MS - 1), s);
  assert.equal(tick(s, 5_000 + ROW_MS).phase, 'plan');
  assert.throws(() => act(s, s.seats.find((x) => x !== chair(s))!, { t: 'next' }, 6_000), /Only the Chair/);
  const sent = act(s, chair(s)!, { t: 'plan', plan: 1, crew: s.seats.slice(0, 2) }, 6_000);
  assert.equal(sent.phase, 'deeds');
  assert.equal(sent.deadline, null);
});

test('one wrecker is a disaster, everyone hears how many, and a bribe is paid only for the job', () => {
  let s = until(room(5, 12), 'deeds');
  const [a, b, c] = s.crew as [string, string, string];
  const bets = s.seats.filter((x) => !s.crew.includes(x));
  s.bribed = { [a]: 'psst', [b]: 'psst' };
  s = act(s, a, { t: 'deed', wreck: true }, 0);
  assert.throws(() => act(s, a, { t: 'deed', wreck: false }, 0), /done is done/);
  s = act(s, b, { t: 'deed', wreck: false }, 0);
  s = act(s, c, { t: 'deed', wreck: false }, 0);
  assert.throws(() => act(s, bets[0]!, { t: 'deed', wreck: true }, 0), /weren’t sent/);
  s = act(s, bets[0]!, { t: 'bet', disaster: true }, 0);
  s = act(s, bets[1]!, { t: 'bet', disaster: false }, 0);
  assert.equal(s.phase, 'result');
  assert.equal(s.results[0]!.wreckers, 1);
  const p = (id: string) => s.players.find((x) => x.id === id)!;
  assert.deepEqual([p(a).bribes, p(b).bribes, p(bets[0]!).betsWon, p(bets[1]!).betsWon], [1, 0, 1, 0]);
});

test('snitching counts against him, and not on yourself or in a hurry', () => {
  let s = until(room(4), 'row');
  s = act(s, 'p1', { t: 'snitch', on: 'p2', law: 0 }, 1e6);
  assert.throws(() => act(s, 'p1', { t: 'snitch', on: 'p2', law: 0 }, 1e6 + SNITCH_GAP_MS - 1), /a second/);
  assert.throws(() => act(s, 'p3', { t: 'snitch', on: 'p3', law: 0 }, 1e6), /yourself/);
  assert.throws(() => act(s, 'p3', { t: 'snitch', on: 'p1', law: 9 }, 1e6), /no such law/);
  s = act(s, 'p1', { t: 'snitch', on: 'p2', law: 0 }, 1e6 + SNITCH_GAP_MS);
  assert.equal(s.snitch!.no, 2);
  assert.equal(s.laws[0]!.breaches, 2);
  assert.equal(view(s, 'p3').players.find((p) => p.id === 'p2')!.caught, 2);
});

test('the goose wins on two disasters unless he’s in the moat; a split vote throws nobody', () => {
  const vote = (s: State, on: Record<string, string>) => {
    for (const id of s.seats) s = act(s, id, { t: 'accuse', who: on[id]! }, 0);
    return s;
  };
  const s = until(room(4, 3), 'accuse');
  s.results.forEach((r, i) => (r.wreckers = i < 2 ? 1 : 0));
  const goose = s.players.find((p) => p.goose)!.id;
  const rest = s.seats.filter((x) => x !== goose);
  const all = (on: string, his: string) => Object.fromEntries([[goose, his], ...rest.map((x) => [x, on])]) as Record<string, string>;
  assert.equal(vote(s, all(goose, NOBODY)).ending!.winner, 'fortress');
  const wrong = vote(s, all(NOBODY, rest[0]!)).ending!;
  assert.deepEqual([wrong.winner, wrong.thrown, wrong.tied], ['geese', null, false]);
  const split = vote(s, { [goose]: rest[0]!, [rest[0]!]: goose, [rest[1]!]: goose, [rest[2]!]: rest[0]! }).ending!;
  assert.deepEqual([split.winner, split.thrown, split.tied], ['geese', null, true]);
  s.players.find((p) => p.goose)!.goose = false;
  assert.equal(vote(s, { ...all(rest[0]!, rest[0]!), [rest[0]!]: NOBODY }).ending!.winner, 'nobody', 'no goose, two disasters and an innocent orc in the moat');
});

test('rubbish off the wire is refused, not obeyed', () => {
  const s = until(room(3), 'plan');
  const c = chair(s)!;
  for (const bad of [{ t: 'plan', plan: 1 }, { t: 'plan', plan: 1, crew: ['p1', 'p1'] }, { t: 'plan', plan: 0, crew: ['p1', 'p99'] }, { t: 'nonsense' }, { t: 'ballot', bill: -1 }, {}]) {
    assert.throws(() => act(s, c, bad as unknown as Action, 0), Refused, JSON.stringify(bad));
  }
  assert.throws(() => act(s, 'p99', { t: 'ready' }, 0), Refused);
});

test('the words: enough of them, none twice, blanks where they belong', () => {
  assert.deepEqual(Object.keys(banks.MANNERS).sort(), content.cast.map((c) => c.id).sort(), 'a manner for every orc');
  for (const orc of banks.FIRST_CAST) assert.ok(content.cast.some((c) => c.id === orc), orc);
  const groups = [banks.JOBS, banks.REASONS, banks.WORDS, banks.ACTS, banks.PUPPETS, banks.TRIGGERS, banks.PENALTIES, CRISES.map((c) => c.id), CRISES.map((c) => c.headline)];
  for (const g of groups) assert.equal(new Set(g).size, g.length);
  // Three of each per player, at a full table.
  assert.ok(banks.TRIGGERS.length >= MAX_PLAYERS * 3 && banks.PENALTIES.length >= MAX_PLAYERS * 3);
  assert.ok(CRISES.length >= 24);
  for (const c of CRISES) {
    assert.ok(c.text.length > 180 && c.text.length < 420, `${c.id} is ${c.text.length} long`);
    for (const p of c.plans) {
      assert.ok(!/[{}]/.test(p.label + p.disaster.replaceAll('{crew}', '')), c.id);
      assert.ok(p.label.length <= 75, `${c.id}: “${p.label}” is too long for a button`);
    }
    assert.ok(!/'/.test(JSON.stringify(c)), `${c.id} has a straight apostrophe`);
  }
  for (const [id, a] of Object.entries(banks.AIMS)) assert.equal(a.aim.includes('{who}'), 'aboutSomeone' in a, id);
});
