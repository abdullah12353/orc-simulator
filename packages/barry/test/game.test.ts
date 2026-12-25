// Where's Barry?'s rules (#89), played out hundreds of times by phones that tap at random.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanName } from '@orc/party';
import {
  act,
  BACK_MS,
  callsFor,
  cleanMemory,
  host,
  MAX_PLAYERS,
  MS,
  newRoom,
  NOBODY,
  playerByKey,
  Refused,
  RING_OUT_MS,
  setAway,
  stepsFor,
  talker,
  tick,
  view,
  waitingFor,
  WOLF_MS,
  words,
  type Action,
  type Beat,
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

function room(players: number, seed = 1, remembered?: unknown): State {
  let s = newRoom('BCDF', seed, 0, remembered);
  for (let i = 0; i < players; i++) s = act(s, null, { t: 'join', key: `secret-key-${i}`, name: NAMES[i]! }, 0);
  return s;
}

const beatOf = (s: State): Beat | undefined => (s.phase === 'call' ? s.beats[s.beat] : undefined);
const p = (s: State, id: string) => s.players.find((x) => x.id === id)!;

/** One sensible move: by whoever's on, or by the clock. */
function move(s: State, roll: (n: number) => number, now: number): State {
  const go = (a: Action, by: string | null) => act(s, by, a, now);
  const clock = () => tick(s, s.deadline!);
  switch (s.phase) {
    case 'lobby':
      return go({ t: 'start' }, host(s));
    case 'paper':
      return go({ t: 'again' }, host(s));
    case 'brief':
      return go({ t: 'next', at: s.at }, s.reader);
    case 'end':
      return go({ t: 'next', at: s.at }, host(s));
    case 'ring':
      if (roll(12) === 0) return act(s, s.seats.find((x) => x !== s.caller)!, { t: 'pass', at: s.at }, s.movedAt + RING_OUT_MS);
      return go({ t: 'answer', at: s.at }, s.caller);
    case 'verdict':
      return roll(2) ? go({ t: 'next', at: s.at }, s.caller) : clock();
    case 'vote': {
      const who = waitingFor(s)[0]!;
      return roll(10) === 0 ? clock() : go({ t: 'vote', buy: roll(5) < 3 }, who);
    }
    case 'pick': {
      const who = waitingFor(s)[0]!;
      const others = s.seats.filter((x) => x !== who);
      return go({ t: 'pick', who: others[roll(others.length)]! }, who);
    }
    case 'last':
    case 'lineup':
      return s.said || roll(4) === 0 ? clock() : go({ t: 'next', at: s.at }, talker(s));
    case 'call': {
      const b = beatOf(s)!;
      if (b.t === 'where') return roll(6) ? go({ t: 'where', cover: b.covers[roll(3)]! }, s.caller) : clock();
      if (b.t === 'ask' || b.t === 'check' || b.t === 'hand' || b.t === 'there') return roll(3) ? go({ t: 'next', at: s.at }, talker(s)) : clock();
      return clock();
    }
    default:
      return clock();
  }
}

const until = (s: State, done: (s: State) => boolean, roll = dice(1)): State => {
  for (let i = 0; !done(s); i++) {
    assert.ok(i < 2000, 'never got there');
    s = move(s, roll, 1_000_000 + s.at * 1000);
  }
  return s;
};
const phase = (which: State['phase']) => (s: State) => s.phase === which;
const beat = (t: Beat['t']) => (s: State) => beatOf(s)?.t === t;

/** Nothing on this phone gives away what it shouldn't. */
function noLeaks(s: State, id: string): void {
  const v = view(s, id);
  // What the pub remembers is names of things, not the things.
  const seen = JSON.stringify({ ...v, memory: null });
  assert.ok(!seen.includes('secret-key'), 'a phone’s key is in a view');
  assert.ok(!/\{(who|told|mate|boss|years|at|times|thing)\}|undefined/.test(seen), `an unfilled blank: ${seen}`);
  for (const secret of ['events', 'beats', 'votes', 'rng', 'told', 'passed', 'before', 'picks']) assert.ok(!(secret in v), secret);
  assert.equal(v.grass, s.grass === id);
  if (s.phase !== 'end' && s.phase !== 'paper') assert.equal(v.ending, null);
  if (s.phase === 'ring' && id !== s.caller) {
    assert.deepEqual([v.caller, v.tip, v.waiting, v.talker], [null, null, [], null], 'whose phone it is, before he’s picked it up');
  }
  const b = beatOf(s);
  if (b?.t === 'where' && id !== s.caller) assert.deepEqual(v.beat, { t: 'where', covers: null });
  if (b?.t === 'noise') {
    for (const [who, card] of Object.entries(b.cards)) if (who !== id) assert.ok(!seen.includes(card), 'somebody else’s noise');
    assert.equal(v.beat!.t === 'noise' && v.beat.card, b.cards[id] ?? null);
  }
  if (b?.t === 'hush') assert.equal(v.deadline, null);
  if (s.phase === 'vote') assert.equal(v.vote, s.votes[id] ?? null);
}

test('hundreds of nights play to the last edition, at every size, and no phone ever learns too much', () => {
  const tally = { stayed: 0, taken: 0 };
  const seen = new Set<string>();
  for (let seed = 1; seed <= 150; seed++) {
    const roll = dice(seed);
    const n = 3 + (seed % 6);
    let s = room(n, seed * 31);
    if (seed % 3 === 0) s = act(s, host(s), { t: 'long', on: true }, 0);
    let now = 1_000_000;
    for (let game = 1; game <= 3; game++) {
      s = until(s, phase('brief'), roll);
      const years = s.years;
      assert.equal(s.twist === null, game === 1, 'a twist from the second game on, and not before');
      if (s.twist) seen.add(s.twist);
      const callers: string[] = [];
      let before: string | null = null;
      for (let i = 0; s.phase !== 'paper'; i++) {
        assert.ok(i < 1000, 'the night never ends');
        for (const x of s.players) noLeaks(s, x.id);
        now += 1_700;
        const b = beatOf(s);
        if (b) seen.add(b.t);
        if (b?.t === 'check') {
          assert.notEqual(s.told[b.of]!.by, b.to, 'she’s asking him about his own lie');
          assert.notEqual(s.told[b.of]!.about, b.to, 'she’s asking him about himself');
          assert.notEqual(b.of, 0, 'where he is, is up on the screen');
        }
        // A bit of grassing and shouting on the way.
        const other = s.seats[roll(n)]!;
        if (roll(9) === 0) {
          const v = view(s, other);
          if (v.canRoar) {
            s = act(s, other, { t: 'roar', at: s.at }, now);
            seen.add(beatOf(s)!.t);
          }
        }
        if (roll(6) === 0 && (s.phase === 'call' || s.phase === 'last')) {
          for (const by of s.seats) {
            try {
              s = act(s, by, { t: 'catch' }, now);
            } catch (e) {
              assert.ok(e instanceof Refused, String(e));
            }
          }
        }
        const ringing = s.phase === 'ring' && s.passed.length === 0;
        s = move(s, roll, now);
        if (ringing && s.phase === 'call') {
          assert.notEqual(s.caller, before, 'the same phone twice running');
          callers.push(s.caller!);
        }
        if (s.phase === 'call') before = s.caller;
        if (s.phase === 'last') for (const t of s.turns) assert.ok(![s.told[t.of]!.by, s.told[t.of]!.about].includes(t.who), 'closing time, and it’s his own or it’s about him');
        s = JSON.parse(JSON.stringify(s)) as State;
      }
      if (callers.length === callsFor(n, s.long)) assert.ok(new Set(callers).size >= Math.min(n, callers.length) - 1, 'somebody never got a call');
      const e = s.ending!;
      tally[e.stayed ? 'stayed' : 'taken']++;
      assert.equal(e.stayed, e.taken === null);
      assert.equal(s.years, years + (e.stayed ? 1 : 0), 'a year goes by only if he’s still there');
      assert.equal(s.nights, game);
      assert.equal(e.score.length, n);
      assert.equal(new Set(e.paper.map((x) => x.title)).size, 5, 'five pieces, and no two with the same name');
      for (const piece of e.paper) assert.ok(piece.title && piece.text.every((t) => t.length > 10 && !/[{}]| {2}|\.\./.test(t)), JSON.stringify(piece));
    }
  }
  const share = tally.taken / (tally.stayed + tally.taken);
  assert.ok(share > 0.35 && share < 0.85, `she turns up on ${Math.round(share * 100)}% of random nights`);
  for (const t of [...Object.keys(words.TWISTS), 'where', 'there', 'ask', 'check', 'noise', 'barry', 'all', 'hand', 'hush', 'gaffe', 'photo', 'roar']) assert.ok(seen.has(t), `never saw ${t}`);
});

test('it takes three, only the host starts it, and there’s only one Barry', () => {
  assert.throws(() => act(room(2), 'p1', { t: 'start' }, 0), Refused);
  assert.throws(() => act(room(3), 'p2', { t: 'start' }, 0), Refused);
  assert.equal(act(room(3), 'p1', { t: 'start' }, 0).phase, 'brief');
  assert.throws(() => act(room(2), null, { t: 'join', key: 'x', name: ' barry ' }, 0), /only one barry/);
  assert.throws(() => act(room(2), null, { t: 'join', key: 'x', name: 'dave' }, 0), /already a dave/);
  assert.throws(() => act(room(MAX_PLAYERS), null, { t: 'join', key: 'y', name: 'Ninth' }, 0), /full/);
  assert.equal(act(room(3), null, { t: 'join', key: 'secret-key-1', name: 'Someone' }, 0).players.length, 3, 'the same phone never joins twice');
});

test('the first call says where he is, and it’s true from then on', () => {
  let s = until(room(5), beat('where'));
  const mine = view(s, s.caller!);
  assert.equal(mine.beat!.t === 'where' && mine.beat.covers!.length, 3);
  assert.equal(mine.tip, null, 'no advice yet: one new thing at a time');
  const { covers } = beatOf(s) as Extract<Beat, { t: 'where' }>;
  assert.throws(() => act(s, s.caller, { t: 'where', cover: 'the moon' }, 0), Refused);
  assert.throws(() => act(s, s.seats.find((x) => x !== s.caller)!, { t: 'where', cover: covers[1]! }, 0), Refused);
  // Nobody chooses, so it's the first one.
  assert.equal(tick(s, s.deadline!).cover, covers[0]);
  s = act(s, s.caller, { t: 'where', cover: covers[1]! }, 5_000);
  assert.equal(s.cover, covers[1]);
  assert.deepEqual(s.used.covers, [covers[1]], 'the two nobody picked can come round again');
  assert.deepEqual(s.beats.map((b) => b.t), ['where', 'there', 'noise', 'ask', 'ask']);
  const { cards } = s.beats[2] as Extract<Beat, { t: 'noise' }>;
  const right = words.COVERS.find((c) => c.id === s.cover)!.noises;
  assert.deepEqual(Object.keys(cards).sort(), s.seats.filter((x) => x !== s.caller).sort());
  assert.equal(Object.values(cards).filter((c) => !right.includes(c)).length, 1, 'exactly one of them’s wrong');
});

test('a phone that rings out is passed on, and a late tap skips nothing', () => {
  let s = until(room(4), phase('ring'));
  const first = s.caller!;
  const other = s.seats.find((x) => x !== first)!;
  assert.throws(() => act(s, other, { t: 'answer', at: s.at }, 0), /isn’t your phone/);
  assert.throws(() => act(s, other, { t: 'pass', at: s.at }, s.movedAt + RING_OUT_MS - 1), /a second/);
  const at = s.at;
  s = act(s, other, { t: 'pass', at }, s.movedAt + RING_OUT_MS);
  assert.notEqual(s.caller, first);
  const second = s.caller;
  s = act(s, other, { t: 'pass', at }, s.movedAt + RING_OUT_MS);
  assert.equal(s.caller, second, 'the second tap was for the last phone');
  // Everybody ignores it, and it goes round again.
  for (let i = 0; i < 6; i++) s = act(s, host(s), { t: 'force', at: s.at }, 0);
  assert.equal(s.phase, 'ring');
  assert.equal(act(s, s.caller, { t: 'answer', at: s.at }, 0).phase, 'call');
});

test('it takes two to catch him, and crying wolf costs you', () => {
  let s = until(room(5), beat('ask'));
  const [a, b] = s.seats.filter((x) => x !== talker(s) && x !== s.caller) as [string, string];
  const t = 2_000_000;
  assert.throws(() => act(s, s.caller, { t: 'catch' }, t), /on yourself/);
  s = act(s, a, { t: 'catch' }, t);
  assert.equal(s.strikes, 0);
  assert.throws(() => act(s, a, { t: 'catch' }, t + 1), /Somebody else/);
  const backed = act(s, b, { t: 'catch' }, t + BACK_MS - 1);
  assert.deepEqual([backed.strikes, p(backed, a).catches, p(backed, a).tonight, p(backed, talker(s)!).caught], [1, 1, 1, 1]);
  // Too late: that's a new claim of his own.
  const late = act(s, b, { t: 'catch' }, t + BACK_MS);
  assert.deepEqual([late.strikes, late.claim!.by], [0, b]);
  assert.throws(() => act(act(s, null, { t: 'join', key: 'z', name: 'Z' }, 0), a, { t: 'catch' }, t + WOLF_MS - 1), /Nobody believed you/);
  // With nobody else to ask, his word will do.
  const others = s.seats.filter((x) => x !== a && x !== talker(s));
  const alone = others.reduce((x, id) => setAway(x, id, true), until(room(5), beat('ask')));
  assert.equal(act(alone, a, { t: 'catch' }, t).strikes, 1);
});

test('being caught counts against him in the vote, and a draw goes his way', () => {
  const s = until(room(5, 7), phase('vote'));
  const on = s.seats.filter((x) => view(s, x).voter);
  assert.equal(on.length, 4);
  assert.throws(() => act(s, s.caller, { t: 'vote', buy: true }, 0), /on the phone/);
  const vote = (from: State, buys: boolean[]) => buys.reduce((x, buy, i) => act(x, on[i]!, { t: 'vote', buy }, 0), from);
  const draw = vote(s, [true, true, false, false]);
  assert.equal(draw.phase, 'verdict');
  assert.equal(draw.verdict!.bought, true);
  assert.equal(p(draw, s.caller!).tonight, p(s, s.caller!).tonight + 2, 'a scratching for everybody he fooled');
  const caught = vote({ ...s, strikes: 1 }, [true, true, false, false]);
  assert.equal(caught.verdict!.bought, false);
  assert.equal(caught.closer, 1);
  assert.ok(caught.verdict!.place);
  assert.equal(vote({ ...s, strikes: 1 }, [true, true, true, false]).verdict!.bought, true);
  assert.equal(tick(s, s.deadline!).verdict!.bought, true, 'nobody said a word, so she’ll have to believe it');
});

test('“BAAAARRY!” once each a night, once a call, and never from whoever’s on the phone', () => {
  let s = until(room(5), beat('ask'));
  const [a, b] = s.seats.filter((x) => view(s, x).canRoar) as [string, string];
  assert.throws(() => act(s, s.caller, { t: 'roar', at: s.at }, 0), Refused);
  const asked = s.told.length;
  const was = s.at;
  s = act(s, a, { t: 'roar', at: s.at }, 10);
  assert.equal(beatOf(s)!.t, 'roar');
  assert.equal(act(s, talker(s) ?? s.caller, { t: 'next', at: was }, 20), s, '“said it”, a moment too late');
  assert.throws(() => act(s, b, { t: 'roar', at: s.at }, 20), Refused);
  s = tick(s, s.deadline!);
  assert.equal(beatOf(s)!.t, 'ask');
  assert.ok(words.ROAR_ASKS.some((r) => view(s, b).beat!.t === 'ask' && r.ask === (view(s, b).beat as { line: string }).line));
  assert.throws(() => act(s, b, { t: 'roar', at: s.at }, 30), /already done it/);
  assert.equal(s.told.length, asked, 'what she’d asked before is forgotten');
});

test('put him on: his mate answers, and doesn’t get a vote on himself', () => {
  for (const as of ['Barry', 'boss']) {
    let s = until(room(6, 3), (x) => {
      const b = beatOf(x);
      return b?.t === 'hand' && (b.as === 'Barry') === (as === 'Barry');
    });
    const { to } = beatOf(s) as Extract<Beat, { t: 'hand' }>;
    const { caller } = s;
    assert.notEqual(to, caller);
    s = act(s, to, { t: 'next', at: s.at }, 0);
    assert.equal(talker(s), to);
    s = act(s, to, { t: 'next', at: s.at }, 0);
    assert.equal(s.told.at(-1)!.by, to);
    assert.equal(talker(s), as === 'Barry' ? to : caller, 'Barry stays on; the dentist’s got people waiting');
    s = until(s, phase('vote'));
    assert.equal(view(s, to).voter, false);
    assert.equal(view(s, to).waiting.length, 4);
  }
});

test('she gets there when enough of it goes wrong, and somebody goes home with her', () => {
  let s = until(room(4, 5), phase('ring'));
  for (let i = 0; s.phase !== 'door'; i++) {
    assert.ok(i < 200);
    s = s.phase === 'vote' ? act(s, waitingFor(s)[0]!, { t: 'vote', buy: false }, 0) : move(s, dice(i), 5_000_000 + i * 1000);
  }
  assert.equal(s.closer, stepsFor(callsFor(4, false)).length);
  assert.ok(s.call <= s.calls);
  s = tick(s, s.deadline!);
  assert.equal(s.phase, 'lineup');
  assert.deepEqual(s.turns.map((t) => t.who).sort(), [...s.seats].sort(), 'everybody’s Barry');
  assert.equal(new Set(s.turns.map((t) => t.of)).size, 4, 'a question each');
  assert.equal(new Set(s.turns.map((t) => t.line.split(s.told[t.of]!.told)[0])).size, 4, 'and she doesn’t say it the same way twice');
  s = until(s, phase('pick'));
  assert.throws(() => act(s, 'p1', { t: 'pick', who: 'p1' }, 0), /yourself/);
  for (const id of s.seats) s = act(s, id, { t: 'pick', who: id === 'p2' ? 'p3' : 'p2' }, 0);
  assert.deepEqual([s.phase, s.ending!.taken, s.ending!.stayed, s.years], ['end', 'p2', false, words.FIRST_YEAR]);
  assert.ok(s.ending!.paper[0]!.text[0]!.includes('Baz') || s.ending!.paper[0]!.title.includes('Baz'));
});

test('at closing time everyone tells a bit of it, never his own, and too many slips brings her in', () => {
  const s = until(room(6, 2), phase('last'), dice(4));
  assert.equal(s.turns[0]!.of, 0, 'it starts with where he was');
  assert.deepEqual(s.turns.map((t) => t.of), [...s.turns.map((t) => t.of)].sort((a, b) => a - b), 'in the order it was told');
  for (const t of s.turns) assert.notEqual(s.told[t.of]!.by, t.who);
  // She looks at her notes before the next one, so there's time to grass.
  const said = act(s, talker(s), { t: 'next', at: s.at }, s.movedAt + 1_000);
  assert.deepEqual([said.turn, said.said, said.deadline], [0, true, s.movedAt + 1_000 + MS.notes]);
  const slip = (x: State): State => {
    const [a, b] = x.seats.filter((id) => id !== talker(x)) as [string, string];
    const t = x.movedAt + 1_000;
    const c = act({ ...x, players: x.players.map((q) => ({ ...q, wolfUntil: 0 })) }, a, { t: 'catch' }, t);
    return tick(act(c, b, { t: 'catch' }, t), t + MS.last);
  };
  // Every slip's a step.
  const left = s.steps.length - s.closer;
  assert.ok(left >= 1 && left <= 2);
  let bad = s;
  for (let i = 0; i < left; i++) {
    assert.equal(bad.phase, 'last');
    bad = slip(bad);
  }
  assert.equal(bad.phase, 'door');
  let good = s;
  while (good.phase === 'last') good = tick(good, good.deadline!);
  assert.deepEqual([good.phase, good.ending!.stayed, good.years], ['end', true, words.FIRST_YEAR + 1]);
});

test('however well it’s gone, at last orders she’s two mistakes away at the most', () => {
  for (const [n, long] of [[3, false], [5, false], [8, false], [5, true]] as const) {
    let s = room(n, 11);
    s = act(s, host(s), { t: 'long', on: long }, 0);
    // She buys every word of it.
    for (let i = 0; s.phase !== 'last'; i++) {
      assert.ok(i < 500);
      s = s.phase === 'vote' ? act(s, waitingFor(s)[0]!, { t: 'vote', buy: true }, 0) : move(s, dice(i), 5_000_000 + i * 1000);
    }
    assert.equal(s.steps.length - s.closer, 2);
    assert.equal(view(s, 'p1').hello !== null, s.steps.length > 2, 'and if she’s moved, she says so');
    assert.equal(view(tick(s, s.deadline!), 'p1').hello, null, 'once');
  }
});

test('the host can move everything on by himself, and a room of locked phones still gets to the end', () => {
  let s = act(room(6, 4), 'p1', { t: 'start' }, 0);
  for (let i = 0, rang = 0; s.phase !== 'paper'; i++) {
    assert.ok(i < 400);
    // His own phone still has to be answered by somebody.
    if (s.phase === 'ring' && ++rang % 2 === 0) s = act(s, s.caller, { t: 'answer', at: s.at }, i);
    else s = act(s, 'p1', { t: 'force', at: s.at }, i);
  }
  let asleep = until(room(4), beat('there'));
  for (const id of ['p2', 'p3', 'p4']) asleep = setAway(asleep, id, true);
  while (asleep.phase === 'call' || asleep.phase === 'vote' || asleep.phase === 'verdict') asleep = tick(asleep, asleep.deadline!);
  assert.equal(asleep.phase, 'ring');
  assert.equal(asleep.caller, 'p1', 'only a phone that’s on can ring');
});

test('someone who turns up halfway watches, then plays the next one', () => {
  let s = until(room(3), beat('ask'));
  s = act(s, null, { t: 'join', key: 'late', name: 'Late' }, 0);
  const late = playerByKey(s, 'late')!.id;
  assert.equal(view(s, late).canRoar, false);
  assert.throws(() => act(s, late, { t: 'catch' }, 1e9), /next game/);
  s = until(until(s, phase('paper')), phase('brief'));
  assert.ok(s.seats.includes(late));
});

test('she’s never short of a way to put it: nothing twice until it’s all been said, and never twice running', () => {
  // Every call tonight starts with everybody answering, and then it's one of eight lines.
  let s = act(room(8, 6), 'p1', { t: 'long', on: true }, 0);
  s = { ...act(s, 'p1', { t: 'start' }, 0), twist: 'loud' };
  const said: string[] = [];
  for (let i = 0; s.phase !== 'last' && s.phase !== 'door'; i++) {
    assert.ok(i < 600);
    const b = beatOf(s);
    if (b?.t === 'ask' && (words.ALL_AFTER as readonly string[]).includes(b.line) && said.at(-1) !== `${s.call}: ${b.line}`) said.push(`${s.call}: ${b.line}`);
    s = s.phase === 'vote' ? act(s, waitingFor(s)[0]!, { t: 'vote', buy: true }, 0) : move(s, dice(i), 5_000_000 + i * 1000);
  }
  const lines = said.map((x) => x.replace(/^\d+: /, ''));
  assert.ok(lines.length > words.ALL_AFTER.length, `${lines.length}`);
  assert.equal(new Set(lines.slice(0, words.ALL_AFTER.length)).size, words.ALL_AFTER.length);
  assert.ok(lines.every((l, i) => l !== lines[i - 1]), 'twice running');
});

test('the pub remembers: more years, new words, and only what could be true', () => {
  const s = until(room(4, 9), phase('paper'));
  const kept = view(s, 'p1').memory!;
  assert.equal(kept.nights, 1);
  const next = room(4, 10, JSON.parse(JSON.stringify(kept)));
  assert.deepEqual([next.years, next.nights], [s.years, 1]);
  const started = act(next, 'p1', { t: 'start' }, 0);
  assert.ok(started.twist, 'they’ve played before, so tonight’s different');
  assert.ok(view(started, 'p1').brief, 'but somebody might be new');
  const again = until(started, phase('paper'));
  const tips = kept.used.tips!;
  assert.ok(tips.length > 0 && tips.every((t) => again.used.tips.includes(t)));
  assert.equal(new Set(again.used.tips).size, again.used.tips.length, 'the same advice twice');
  assert.deepEqual(cleanMemory({ years: 1e9, nights: -4, used: { tips: ['yes', 'yes', 'nonsense', 7], covers: 'zoo', hats: ['a'] } }), { years: 999, nights: 0, used: { tips: ['yes'] }, wall: [], notes: [] });
  for (const bad of [null, 7, 'x', [], { used: null }, { used: 4 }, { wall: {}, notes: 'x' }, { wall: [null, 3, {}], notes: [[], { label: 'Linda' }] }]) {
    assert.deepEqual(cleanMemory(bad), { years: words.FIRST_YEAR, nights: 0, used: {}, wall: [], notes: [] });
  }
});

test('regulars go up on the wall, and it says so when somebody’s gone home with her before', () => {
  const taken = (s: State): State => {
    let x = until(s, phase('ring'));
    for (let i = 0; x.phase !== 'end'; i++) {
      assert.ok(i < 400);
      const who = waitingFor(x)[0]!;
      if (x.phase === 'vote') x = act(x, who, { t: 'vote', buy: false }, 0);
      else if (x.phase === 'pick') x = act(x, who, { t: 'pick', who: who === 'p2' ? 'p3' : 'p2' }, 0);
      else x = move(x, dice(i), 5_000_000 + i * 1000);
    }
    return x;
  };
  const first = taken(room(4, 5));
  assert.deepEqual([first.ending!.taken, first.ending!.times], ['p2', 1]);
  const { memory } = view(first, 'p1');
  assert.equal(memory!.wall.find((r) => r.name === 'Baz')!.home, 1);
  const best = first.ending!.score.filter((r) => r.now === first.ending!.score[0]!.now).map((r) => p(first, r.who).name);
  assert.deepEqual(memory!.wall.filter((r) => r.bags === 1).map((r) => r.name).sort(), best.sort());
  // Another night, on another phone, and he can't spell his own name the same way twice.
  const kept = JSON.parse(JSON.stringify({ ...memory, wall: memory!.wall.map((r) => ({ ...r, name: r.name.toUpperCase() })) })) as unknown;
  const again = taken(room(4, 6, kept));
  assert.deepEqual([again.ending!.taken, again.ending!.times], ['p2', 2]);
  assert.ok(again.ending!.paper[0]!.text.at(-1)!.includes('twice'));
  assert.equal(again.wall.filter((r) => /baz/i.test(r.name)).length, 1);
  assert.deepEqual(cleanMemory({ wall: [{ name: ' Nige\n ', home: 2, bags: -1 }, { name: 'NIGE', home: 9 }, { name: 'Dave', home: 0, bags: 0 }, { name: '', home: 3 }, { name: 'x'.repeat(90), bags: 1e9 }] }).wall, [
    { name: 'Nige', home: 2, bags: 0 },
    { name: cleanName('x'.repeat(90)), home: 0, bags: 999 },
  ]);
});

test('Susan never throws a notebook away: she asks about other nights, and not whoever told her', () => {
  const s = until(room(5, 9), phase('paper'));
  const { notes } = view(s, 'p1').memory!;
  assert.deepEqual(notes[0], { label: words.LAST_TIME.label, who: p(s, s.told[0]!.by).name });
  assert.ok(notes.length >= 3 && notes.length <= 7, `${notes.length}`);
  assert.equal(new Set(notes.map((n) => n.label)).size, notes.length);
  let seen = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const next = until(room(5, seed, JSON.parse(JSON.stringify(view(s, 'p1').memory))), phase('paper'), dice(seed));
    // She's asked about one, so it's tonight's now.
    const dug = next.told.filter((t) => notes.some((n) => n.label === t.label) && t.label !== words.LAST_TIME.label);
    seen += dug.length + next.told.filter((t) => t.label === words.LAST_TIME.label).length;
    assert.equal(next.notes.filter((n) => n.label === words.LAST_TIME.label).length, 1);
    assert.equal(new Set(next.notes.map((n) => n.label)).size, next.notes.length);
  }
  assert.ok(seen >= 8, `only ${seen} old ones came up in 12 nights`);
  // Straight from the first call on, with nobody but him who'd know.
  let own = act(room(3, 3, { nights: 1, notes: [{ label: 'Linda', who: 'dave' }, { label: 'Big Trevor', who: 'Nige' }] }), 'p1', { t: 'start' }, 0);
  own = { ...own, twist: 'old', digs: 0 };
  for (let i = 0, calls = 0; calls < 3; i++) {
    assert.ok(i < 200);
    const b = beatOf(own);
    if (b?.t === 'ask' && b.old) assert.notEqual(`${p(own, b.to).name} ${b.lie.label}`, 'Dave Linda', 'his own lie');
    if (own.phase === 'verdict') calls++;
    own = move(own, dice(i), 5_000_000 + i * 1000);
  }
  assert.deepEqual(cleanMemory({ notes: [{ label: 'Linda', who: 'Nige' }, { label: 'Linda', who: 'Baz' }, { label: 'Something rude', who: 'Baz' }, { label: 'The skip', who: '  ' }] }).notes, [{ label: 'Linda', who: 'Nige' }]);
});

test('one phone does Barry: the host’s, until somebody takes it on or turns it off', () => {
  let s = room(3);
  assert.equal(view(s, 'p2').speaker, 'p1');
  s = act(s, 'p2', { t: 'speaker', on: true }, 0);
  assert.equal(view(s, 'p1').speaker, 'p2');
  assert.equal(view(setAway(s, 'p2', true), 'p1').speaker, 'p1', 'his phone’s gone to sleep, so the host’s has it');
  assert.equal(act(s, 'p1', { t: 'speaker', on: false }, 0).speaker, 'p2', 'only the speaker can turn itself off');
  assert.equal(act(s, 'p2', { t: 'speaker', on: false }, 0).speaker, NOBODY);
});

test('rubbish off the wire is refused, not obeyed', () => {
  const s = until(room(4), beat('ask'));
  for (const bad of [{ t: 'nonsense' }, {}, { t: 'vote', buy: true }, { t: 'pick', who: 'p2' }, { t: 'kick', who: 'p2' }, { t: 'start' }, { t: 'answer', at: s.at }, { t: 'rename', name: 'X' }]) {
    assert.throws(() => act(s, 'p1', bad as unknown as Action, 0), Refused, JSON.stringify(bad));
  }
  assert.throws(() => act(s, 'p99', { t: 'catch' }, 0), Refused);
  assert.equal(act(s, 'p1', { t: 'next' } as unknown as Action, 0), s);
  assert.equal(act(s, 'p1', { t: 'where', cover: {} } as unknown as Action, 0), s);
});
