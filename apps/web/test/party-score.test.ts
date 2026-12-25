// The party's noises (#83): every clip it can ask for is there, and nothing a phone keeps to itself is ever heard.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { act, banks, chair, crewSize, host, newRoom, reader, view, waitingFor, type Phase, type State, type View } from '@orc/party';
import { LENGTHS } from '../src/party/clips.ts';
import { bed, CHATTER_LINES, chatter, cues, EFFECTS, hushedUntil, moatMs, ORC_LINES, phoneFor, revealMs, RUDE } from '../src/party/score.ts';

const file = (clip: string) => join(import.meta.dirname, '..', 'public', 'audio', 'party', `${clip}.mp3`);

function room(n: number, seed: number): State {
  let s = newRoom('BCDF', seed, 0);
  for (let i = 0; i < n; i++) s = act(s, null, { t: 'join', key: `secret-key-${i}`, name: `Lad ${i}` }, 0);
  return act(s, 'p1', { t: 'start' }, 0);
}
/** Whoever's turn it is does the plainest thing; the goose wrecks it. */
function move(s: State): State {
  const who = waitingFor(s)[0]!;
  switch (s.phase) {
    case 'deal':
      return act(s, who, { t: 'ready' }, 0);
    case 'row':
    case 'last-row':
      return act(s, chair(s)!, { t: 'next' }, 0);
    case 'plan':
      return act(s, chair(s)!, { t: 'plan', plan: 0, crew: s.seats.slice(0, crewSize(s.seats.length)) }, 0);
    case 'deeds':
      return act(s, who, s.crew.includes(who) ? { t: 'deed', wreck: s.players.find((p) => p.id === who)!.goose } : { t: 'bet', disaster: false }, 0);
    case 'bills':
      return act(s, who, { t: 'bill', trigger: s.hands[who]!.triggers[0]!, penalty: s.hands[who]!.penalties[0]! }, 0);
    case 'ballot':
      return act(s, who, { t: 'ballot', bill: s.bills[0]!.by === who ? 1 : 0 }, 0);
    case 'accuse':
      return act(s, who, { t: 'accuse', who: who === s.seats[0] ? s.seats[1]! : s.seats[0]! }, 0);
    case 'crisis':
      return act(s, reader(s)!, { t: 'next' }, 0);
    case 'moat':
      return act(s, host(s)!, { t: 'next' }, 0);
    default:
      return act(s, who, { t: 'next' }, 0);
  }
}

test('every clip is there, or has one that is to stand in for it', () => {
  const heard = new Set<Phase>();
  for (const n of [4, 6, 8]) {
    for (let seed = 1; seed <= 12; seed++) {
      let s = room(n, seed);
      while (s.phase !== 'paper') {
        const next = move(s);
        for (const c of cues(view(s, 'p1'), view(next, 'p1'))) assert.ok(existsSync(file(c.or ?? c.clip)), c.clip);
        assert.ok(existsSync(file(bed(view(next, 'p1')).clip)));
        heard.add(next.phase);
        s = next;
      }
    }
  }
  assert.ok(heard.size >= 12);
  for (const clip of [...EFFECTS, ...RUDE]) assert.ok(existsSync(file(clip)), clip);
});

test('all six orcs have all their lines, and finish saying they’re not a goose before anybody finds out', () => {
  const { who, what } = moatMs({ speaker: 'p1', ending: { thrown: 'p1' } as View['ending'] });
  for (const orc of banks.FIRST_CAST) {
    for (const line of [...ORC_LINES, ...CHATTER_LINES]) assert.ok(existsSync(file(`${orc}-${line}`)), `${orc}-${line}`);
    // 80 kbps, so ten bytes a millisecond.
    for (const line of ['deny', 'deny-2']) assert.ok(who + 1_100 + statSync(file(`${orc}-${line}`)).size / 10 < what, `${orc}-${line} is still going`);
  }
});

test('the second game says it all differently', () => {
  const one = room(6, 2);
  const heard = [1, 2].map((game) => {
    let s: State = { ...one, game };
    const said = new Set<string>();
    while (s.phase !== 'paper') {
      const next = move(s);
      for (const c of cues(view(s, 'p1'), view(next, 'p1'))) if (/^say-|-(name|deny|float)/.test(c.clip)) said.add(c.clip);
      s = next;
    }
    return said;
  });
  for (const clip of ['say-goose', 'say-moat', 'krug-name']) assert.ok(heard[0]!.has(clip) && !heard[1]!.has(clip) && heard[1]!.has(`${clip}-2`), clip);
});

test('whoever’s phone it is, it makes the same noises: they can’t give anybody away', () => {
  for (let seed = 1; seed <= 12; seed++) {
    let s = room(6, seed);
    while (s.phase !== 'paper') {
      const next = move(s);
      const played = s.seats.map((id) => JSON.stringify([cues(view(s, id), view(next, id)), bed(view(next, id)), chatter(view(next, id))]));
      assert.equal(new Set(played).size, 1, `${s.phase} to ${next.phase} sounds different on different phones`);
      s = next;
    }
  }
});

test('a phone that’s only just looked, or taken over as the speaker, starts with nothing but the loop', () => {
  const s = room(4, 1);
  assert.deepEqual(cues(null, view(s, 'p1')), []);
  assert.deepEqual(cues(view(s, 'p1'), view(act(s, 'p2', { t: 'speaker', on: true }, 0), 'p1')), []);
});

test('being caught is heard once, in his own voice', () => {
  const s = room(4, 1);
  const next = act(s, 'p1', { t: 'snitch', on: 'p2', law: 0 }, 1e6);
  const orc = s.players.find((p) => p.id === 'p2')!.orc;
  assert.deepEqual(cues(view(s, 'p1'), view(next, 'p1')).map((c) => c.clip), [`${orc}-caught-1`]);
  assert.deepEqual(cues(view(next, 'p1'), view(next, 'p1')), []);
});

test('the moat says he’s not a goose before it says whether he was', () => {
  let s = room(5, 3);
  while (s.phase !== 'accuse') s = move(s);
  const before = view(s, 'p1');
  while (s.phase !== 'moat') s = move(s);
  const now = view(s, 'p1');
  const all = cues(before, now).sort((a, b) => a.at - b.at);
  const { who, what } = moatMs(now);
  const early = all.filter((c) => c.at < what).map((c) => c.clip.replace(/^.*-(deny)$/, '$1'));
  assert.deepEqual(early, ['say-moat', 'drumroll', 'splash', 'deny']);
  assert.ok(who < what);
  assert.ok(ORC_LINES.includes('deny') && banks.FIRST_CAST.length === 6);
});

test('nothing gives a result away before the last card’s been turned over', () => {
  const told = new Set<string>();
  for (const n of [3, 5, 8]) {
    for (let seed = 1; seed <= 8; seed++) {
      for (const { was, now } of places(n, seed)) {
        if (now.phase !== 'result') continue;
        const { card, what } = revealMs(now);
        assert.ok(card(now.result!.crew.length - 1) + 400 < what, 'the last card’s still turning');
        const all = cues(was, now);
        assert.deepEqual(all.filter((c) => c.at < what).map((c) => c.clip), ['drumroll']);
        for (const c of all) if (c.at >= what) told.add(c.clip);
      }
    }
  }
  assert.ok(told.has('crash') && told.has('cheer'));
});

/** Every place a game stops, as the first player's phone sees it. */
function* places(n: number, seed: number): Generator<{ was: View; now: View }> {
  let s = room(n, seed);
  while (s.phase !== 'paper') {
    const next = move(s);
    yield { was: view(s, 'p1'), now: view(next, 'p1') };
    s = next;
  }
}
const ends = (c: { clip: string; at: number }) => c.at + LENGTHS[c.clip]!;

test('only one orc talks at a time, and never over the announcer', () => {
  for (const n of [3, 5, 6, 8]) {
    for (let seed = 1; seed <= 8; seed++) {
      for (const { was, now } of places(n, seed)) {
        const slots = chatter(now);
        if (now.phase === 'moat') assert.deepEqual(slots, []);
        else if (now.phase !== was.phase) assert.ok(slots.length > 20, `${now.phase} goes quiet`);
        let free = now.phase === was.phase && now.intro === was.intro ? now.movedAt : now.movedAt + Math.max(0, ...cues(was, now).map(ends));
        let last = '';
        for (const x of slots) {
          assert.ok(x.from >= free + 600, `${x.clip} starts before the last one's finished`);
          assert.ok(x.to - x.from >= LENGTHS[x.clip]! / x.rate - 1, x.clip);
          assert.notEqual(x.who, last, 'the same orc twice running');
          assert.ok(existsSync(file(x.clip)), x.clip);
          [free, last] = [x.to, x.who];
        }
      }
    }
  }
});

test('they tell long stories while everyone’s tapping, and only sniff while somebody’s reading', () => {
  const heard = new Map<Phase, string>();
  for (let seed = 1; seed <= 8; seed++) for (const { now } of places(6, seed)) heard.set(now.phase, (heard.get(now.phase) ?? '') + chatter(now).map((x) => x.clip).join());
  for (const phase of ['deal', 'plan', 'deeds', 'result', 'bills', 'ballot', 'accuse'] as const) assert.match(heard.get(phase)!, /rant/);
  for (const phase of ['row', 'last-row'] as const) assert.match(heard.get(phase)!, /heckle/), assert.doesNotMatch(heard.get(phase)!, /rant|mutter/);
  for (const phase of ['intros', 'crisis', 'law', 'paper'] as const) assert.doesNotMatch(heard.get(phase)!, /rant|mutter|heckle|reply/);
});

test('in the lobby somebody joining changes whose phone it is, never when', () => {
  let s = newRoom('BCDF', 1, 5_000);
  s = act(s, null, { t: 'join', key: 'secret-key-0', name: 'Lad' }, 6_000);
  const one = chatter(view(s, 'p1'));
  s = act(s, null, { t: 'join', key: 'secret-key-1', name: 'Dad' }, 9_000);
  const two = chatter(view(s, 'p1'));
  assert.deepEqual(two.map((x) => [x.from, x.clip]), one.map((x) => [x.from, x.clip]));
  assert.ok(new Set(two.map((x) => x.who)).size === 2 && one[0]!.from > 5_000);
});

test('each orc talks out of his own phone, unless it’s away or keeping quiet', () => {
  let s = room(4, 1);
  const from = (who?: string) => phoneFor(view(s, 'p3'), who);
  assert.deepEqual([from(), from('p1'), from('p2')], ['p1', 'p1', 'p2']);
  s = act(s, 'p2', { t: 'quiet', on: true }, 0);
  assert.equal(from('p2'), 'p1');
  s = act(s, 'p2', { t: 'quiet', on: false }, 0);
  assert.equal(from('p2'), 'p2');
  s = act(s, 'p1', { t: 'speaker', on: false }, 0);
  assert.deepEqual([from(), from('p2')], [null, null]);
  assert.deepEqual(chatter(view(s, 'p1')), []);
});

test('they all shut up for whoever’s been caught, and he waits for the announcer', () => {
  let s = room(5, 2);
  while (s.phase !== 'result') s = move(s);
  // The announcer's still telling them what happened.
  const before = view(s, 'p1');
  s = act(s, 'p1', { t: 'snitch', on: 'p2', law: 0 }, 1e6);
  s = { ...s, snitch: { ...s.snitch!, at: s.movedAt + 500 } };
  const now = view(s, 'p1');
  const [shout] = cues(before, now);
  const opening = cues({ ...before, phase: 'deeds' }, before).filter((c) => !c.who);
  assert.ok(now.snitch!.at + shout!.at >= now.movedAt + Math.max(...opening.map(ends)));
  assert.ok(hushedUntil(now) > now.snitch!.at + ends(shout!));
  assert.equal(hushedUntil(before), 0);
});

test('at a table’s pace, nobody says the same thing three times in a game', () => {
  for (const n of [4, 5, 6]) {
    for (let seed = 1; seed <= 12; seed++) {
      const times = new Map<string, number>();
      for (const { was, now } of places(n, seed)) {
        if (was.phase === now.phase && was.intro === now.intro) continue;
        // Half a minute on every screen, and the whole of a row.
        const until = now.movedAt + (/row/.test(now.phase) ? 80_000 : 30_000);
        for (const x of chatter(now)) if (x.from < until && /mutter|rant|heckle/.test(x.clip)) times.set(x.clip, (times.get(x.clip) ?? 0) + 1);
      }
      for (const [clip, heard] of times) assert.ok(heard <= 2, `${clip}, ${heard} times with ${n} of them`);
    }
  }
});
