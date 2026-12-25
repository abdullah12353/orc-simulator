// The pub's noises (#89): every clip is there, every sound comes out of one phone and one phone only, and nobody's
// phone gives away whose is ringing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act, host, MS, newRoom, setAway, tick, view, waitingFor, words, type State, type View } from '@orc/barry';
import { LENGTHS } from '../src/barry/clips.ts';
import { accused, ANYONES, AT, bed, cues, EFFECTS, fileOf, HIS, phoneFor, PLACE_SOUNDS, recorded, SPEAKERS, TAPPED } from '../src/barry/score.ts';

const AUDIO = join(import.meta.dirname, '..', 'public', 'audio');
/** The player looks in game one's folder first, so that's where these start from. */
const there = (clip: string) => existsSync(join(AUDIO, 'party', `${fileOf(clip)}.mp3`));

function room(n: number, seed: number): State {
  let s = newRoom('BCDF', seed, 0);
  for (let i = 0; i < n; i++) s = act(s, null, { t: 'join', key: `secret-key-${i}`, name: `Lad ${i}` }, 0);
  return s;
}
/** The plainest night there is: the clock runs out on everything, and nobody votes for her to believe a word if she's on her way. */
function move(s: State, buy: boolean): State {
  const tap = (who: string | null, t: 'start' | 'again' | 'next' | 'answer') => act(s, who, t === 'next' || t === 'answer' ? { t, at: s.at } : { t }, s.movedAt + 1);
  if (s.phase === 'vote') return act(s, waitingFor(s)[0]!, { t: 'vote', buy }, s.movedAt + 1);
  if (s.deadline !== null) return tick(s, s.deadline);
  if (s.phase === 'lobby') return tap(host(s), 'start');
  if (s.phase === 'brief') return tap(s.reader, 'next');
  if (s.phase === 'ring') return tap(s.caller, 'answer');
  return tap(host(s), s.phase === 'paper' ? 'again' : 'next');
}
/** Everywhere a few nights go: small pubs and full ones, short nights and long ones, good and bad. */
const everywhere: readonly State[] = [3, 5, 8].flatMap((n) =>
  Array.from({ length: 12 }, (_, seed) => {
    let s = act(room(n, seed * 17), 'p1', { t: 'long', on: seed % 3 === 0 }, 0);
    const been: State[] = [];
    while (s.game < 4) been.push((s = move(s, (seed + s.game) % 2 === 0)));
    return been;
  }).flat(),
);
/** What this phone plays. */
const plays = (v: View) => cues(v).filter((c) => phoneFor(v, c.who) === v.me);

test('every clip’s there, and every clip that’s there can be found', () => {
  const heard = new Set<string>();
  for (const s of everywhere) {
    const v = view(s, s.caller ?? 'p1');
    for (const c of cues(v)) {
      assert.ok(there(c.clip), `${s.phase}: ${c.clip}`);
      heard.add(c.clip);
    }
    const under = bed(v);
    if (under) assert.ok(there(under.clip), under.clip);
  }
  for (const clip of [...ANYONES, ...SPEAKERS, ...TAPPED]) assert.ok(there(clip), clip);
  // Whatever a night needs was fetched before it needed it.
  for (const clip of heard) assert.ok(ANYONES.includes(clip) || SPEAKERS.includes(clip), `${clip} is never fetched early`);
  for (const clip of EFFECTS) assert.ok(heard.has(clip) || clip === 'buzzer', `${clip} is never heard`);
  const files = readdirSync(join(AUDIO, 'barry')).map((f) => f.replace('.mp3', '')).sort();
  assert.deepEqual(Object.keys(LENGTHS).sort(), files, 'run npm run barry:audio');
});

test('none of Barry’s lines shares a name with a noise, or one would play for the other', () => {
  for (const clip of [...EFFECTS, ...ANYONES, 'hall-loop']) assert.ok(!HIS.includes(clip), clip);
  assert.equal(new Set(HIS).size, HIS.length);
});

test('everything Barry says is down to be recorded, once', () => {
  const { takes } = JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', '..', 'voices', 'barry.json'), 'utf8')) as { takes: { lines: Record<string, string> }[] };
  // The other two came with the voice.
  assert.deepEqual(takes.flatMap((t) => Object.keys(t.lines)).sort(), HIS.filter((clip) => clip !== 'oi-oi' && clip !== 'just-the-one').sort());
});

test('every sound comes out of one phone and no other', () => {
  for (const s of everywhere) {
    // Whoever's phone it is knows the most.
    const all = cues(view(s, s.caller ?? 'p1')).map((c) => `${c.clip}@${c.at}`);
    const played = s.players.flatMap((p) => plays(view(s, p.id))).map((c) => `${c.clip}@${c.at}`);
    assert.deepEqual(played.sort(), all.sort(), s.phase);
  }
});

test('while it’s ringing, only the phone that’s ringing knows', () => {
  let rings = 0;
  for (const s of everywhere) {
    if (s.phase !== 'ring') continue;
    rings++;
    for (const { id } of s.players) assert.equal(cues(view(s, id)).some((c) => c.clip === 'ring' || c.who), id === s.caller);
    assert.ok(plays(view(s, s.caller!)).some((c) => c.clip === 'ring'));
  }
  assert.ok(rings > 100);
});

test('a phone that’s gone to sleep has its noises made for it, and a silent pub’s silent', () => {
  for (const s of everywhere) {
    if (s.phase !== 'call' || s.beats[s.beat]!.t !== 'gaffe') continue;
    const { by } = s.beats[s.beat] as { by: string };
    const asleep = view(setAway(s, by, true), s.players.find((p) => p.id !== by)!.id);
    assert.equal(phoneFor(asleep, by), asleep.speaker);
    assert.notEqual(asleep.speaker, by);
    const hushed = act(s, host(s), { t: 'speaker', on: false }, s.movedAt);
    for (const { id } of s.players) assert.deepEqual(plays(view(hushed, id)), []);
    return;
  }
  assert.fail('nobody’s phone ever went off');
});

test('when she says shush, the pub shushes, and so does it for her car', () => {
  const quiet = new Set<string>();
  for (const s of everywhere) {
    const v = view(s, 'p1');
    if (v.beat?.t === 'hush') assert.deepEqual(cues(v), []);
    if (bed(v) === null) quiet.add(v.beat?.t ?? v.phase);
  }
  assert.deepEqual([...quiet].sort(), ['door', 'gaffe', 'hush']);
});

test('she gets a move on at closing time, and you can hear where to', () => {
  let moved = 0;
  for (const s of everywhere) {
    if (s.phase !== 'last') continue;
    const v = view(s, 'p1');
    const place = cues(v).filter((c) => Object.values(PLACE_SOUNDS).includes(c.clip));
    assert.deepEqual(place.map((c) => c.clip), v.hello ? [PLACE_SOUNDS[v.steps[v.closer - 1]!]] : []);
    moved += place.length;
  }
  assert.ok(moved > 0);
});

test('grassing goes bang, being caught goes off like a gameshow, and at closing time it brings her nearer', () => {
  const seen = new Set<string>();
  for (const s of everywhere) {
    const on = s.phase === 'last' ? s.turns[0]!.who : s.phase === 'call' && s.beats[s.beat]!.t === 'check' ? (s.beats[s.beat] as { to: string }).to : null;
    if (!on || seen.has(s.phase) || s.turn > 0) continue;
    const [a, b] = s.seats.filter((id) => id !== on && id !== s.caller);
    if (!b) continue;
    const said = act(s, a!, { t: 'catch' }, s.movedAt + 1_000);
    assert.deepEqual(accused(view(said, 'p1')), [{ clip: 'bang', at: s.movedAt + 1_000 }]);
    const backed = view(act(said, b, { t: 'catch' }, s.movedAt + 2_000), 'p1');
    const nearer = s.phase === 'last' ? [PLACE_SOUNDS[backed.steps[backed.closer - 1]!]] : [];
    assert.deepEqual(accused(backed).map((c) => c.clip), ['buzzer', ...nearer]);
    seen.add(s.phase);
  }
  assert.deepEqual([...seen].sort(), ['call', 'last']);
});

test('it’s all over before the next thing starts', () => {
  assert.ok(AT.door.shout + 2_000 < MS.door);
  assert.ok(AT.all + 2_000 < MS.all && AT.photo + 2_000 < MS.photo && AT.noise + 2_000 < MS.noise);
  // Once he's been recorded, he has to fit.
  const fits = (lines: readonly words.BarryLine[], ms: number) => lines.forEach((l) => assert.ok(!recorded(l.clip) || LENGTHS[l.clip]! <= ms, `${l.clip} is too long`));
  fits([words.HANDBRAKE], AT.door.car - AT.door.barry);
  fits(words.SHOUTS, MS.barry - 500);
  fits(words.CHEERS, MS.verdict - AT.verdict.cheered);
  fits(words.WINCES, MS.verdict - AT.verdict.barry);
  fits([words.HAS_SHE_GONE], AT.end.point - AT.end.line);
  fits([words.ONE_MORE_YEAR], AT.end.point - 3_000);
});
