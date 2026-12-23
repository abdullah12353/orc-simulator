// The party's noises (#83): every clip it can ask for is there, and nothing a phone keeps to itself is ever heard.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { act, banks, chair, crewSize, host, newRoom, reader, view, waitingFor, type Phase, type State, type View } from '@orc/party';
import { bed, cues, EFFECTS, moatMs, ORC_LINES, RUDE } from '../src/party/score.ts';

const file = (clip: string) => join(import.meta.dirname, '..', 'public', 'audio', 'party', `${clip}.mp3`);

function room(n: number, seed: number): State {
  let s = newRoom('BCDF', seed);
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
    for (const line of ORC_LINES) assert.ok(existsSync(file(`${orc}-${line}`)), `${orc}-${line}`);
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
      const played = s.seats.map((id) => JSON.stringify([cues(view(s, id), view(next, id)), bed(view(next, id))]));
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
