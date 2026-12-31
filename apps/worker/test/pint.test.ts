// The Durable Object a room of A Pint Too Farage is, driven under Node like the other games' (./goose.test.ts). It needs no
// Postgres, but it runs with the other Worker tests (`npm run test:db`).
import { fakeState, lastPair, type FakeSocket, type FakeState } from './workerd/index.ts';
import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { COUNT_MS, HECKLE_GAP_MS, type State, type View } from '@orc/pint';
import { KICKED_CODE, NO_ROOM_CODE } from '@orc/party';

const { Pint, pintRoute, ROOM_TTL_MS, SAVE_MS } = await import('../src/pint.ts');
type Room = InstanceType<typeof Pint>;
type Heard = { type: string; view: View; line: string; who: string; n: number };

const key = (i: number) => `phone-key-number-${i}`;
async function open(t: TestContext) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 5_000_000 });
  const state = fakeState();
  let writes = 0;
  const { put, setAlarm } = state.storage;
  state.storage.put = (...a: Parameters<typeof put>) => (writes++, put(...a));
  state.storage.setAlarm = (at: number | Date) => (writes++, setAlarm(at));
  const room = new Pint(state as never, {} as never);
  assert.equal(await room.open('BCDF'), true);
  return { room, state, writes: () => writes };
}
async function socket(room: Room): Promise<FakeSocket> {
  assert.equal((await room.fetch()).status, 101);
  return lastPair![1];
}
const say = (room: Room, ws: FakeSocket, message: unknown) => room.webSocketMessage(ws as never, typeof message === 'string' ? message : JSON.stringify(message));
const latest = (ws: FakeSocket, type: string) => (ws.messages() as Heard[]).filter((m) => m.type === type).at(-1)!;
const last = (ws: FakeSocket) => latest(ws, 'state').view;
const kept = (state: FakeState) => state.data.get('room') as State;
async function phones(room: Room, n: number): Promise<FakeSocket[]> {
  const out: FakeSocket[] = [];
  for (let i = 0; i < n; i++) {
    const ws = await socket(room);
    await say(room, ws, { type: 'hello', key: key(i), name: `Lad ${i}` });
    out.push(ws);
  }
  return out;
}
/** Lets time go by, and whatever it sets off finish. */
async function pass(t: TestContext, ms: number): Promise<void> {
  for (let gone = 0; gone < ms; gone += 100) {
    t.mock.timers.tick(100);
    for (let i = 0; i < 5; i++) await Promise.resolve();
  }
}
async function toPlay(t: TestContext, room: Room, all: FakeSocket[]) {
  await say(room, all[0]!, { type: 'do', action: { t: 'start' } });
  // It doesn't wait for anybody.
  await pass(t, 5_300);
  assert.equal(last(all[0]!).phase, 'play');
}

test('a phone joins, drops off, and its key gets it the same stool back', async (t) => {
  const { room, state } = await open(t);
  assert.equal(await room.open('BCDF'), false, 'a code is used once');
  assert.equal((await socket(new Pint(fakeState() as never, {} as never))).closed!.code, NO_ROOM_CODE);
  const ws = await socket(room);
  await say(room, ws, { type: 'hello', key: key(0) });
  assert.deepEqual(ws.messages(), [{ type: 'stranger', names: [], playing: false }]);
  await say(room, ws, { type: 'hello', key: key(0), name: 'Dave' });
  ws.closed = { code: 1006, reason: '' };
  await room.webSocketClose(ws as never, 1006);
  assert.equal(kept(state).players[0]!.away, true);
  const back = await socket(room);
  await say(room, back, { type: 'hello', key: key(0) });
  assert.deepEqual([last(back).me, kept(state).players.length, kept(state).players[0]!.away], ['p1', 1, false]);
});

test('a night goes by itself, on the timer, without anybody touching anything', async (t) => {
  const { room, state } = await open(t);
  const all = await phones(room, 3);
  await say(room, all[0]!, { type: 'do', action: { t: 'start' } });
  const seen = new Set<string>();
  for (let i = 0; i < 2_400 && last(all[1]!).phase !== 'paper'; i++) {
    await pass(t, 500);
    seen.add(`${last(all[1]!).phase}.${last(all[1]!).no}`);
  }
  const v = last(all[2]!);
  assert.equal(v.phase, 'paper');
  assert.ok(v.paper!.lead.head);
  for (let no = 0; no < 8; no++) for (const phase of ['intro', 'play', 'result']) assert.ok(seen.has(`${phase}.${no}`), `${phase}.${no}`);
  assert.ok(!all[2]!.sent.join().includes('phone-key-number'));
  assert.ok(state.alarm()! > Date.now() + ROOM_TTL_MS / 2, 'and then it’s left alone');
});

test('a round full of tapping is hardly written down at all, and what’s lost if it falls over is a couple of seconds', async (t) => {
  const { room, state, writes } = await open(t);
  const all = await phones(room, 2);
  await toPlay(t, room, all);
  await pass(t, COUNT_MS + 200);
  const before = writes();
  for (let i = 0; i < 100; i++) {
    await say(room, all[i % 2]!, { type: 'do', action: { t: 'mini', at: last(all[0]!).at, do: { t: 'throw', spot: 'bar' } } });
    await pass(t, 100);
  }
  assert.ok(writes() - before <= 2 * (10_000 / SAVE_MS + 2), `${writes() - before} writes`);

  // It's put away without a word, and the alarm gets it going again.
  const woken = new Pint(state as never, {} as never);
  t.mock.timers.setTime(state.alarm()!);
  await woken.alarm();
  assert.ok(['play', 'result'].includes(last(all[0]!).phase));
  await pass(t, 70_000);
  assert.notEqual(`${last(all[0]!).phase}.${last(all[0]!).no}`, 'play.0');
});

test('a heckle goes to every phone, one at a time, and never over a round', async (t) => {
  const { room, writes } = await open(t);
  const all = await phones(room, 2);
  const got = (i: number) => (all[i]!.messages() as Heard[]).filter((m) => m.type === 'heckle').map((m) => `${m.who} ${m.n}`);
  const before = writes();
  await say(room, all[1]!, { type: 'heckle', mood: 'gloat', n: 4 });
  await say(room, all[1]!, { type: 'heckle', mood: 'gloat', n: 5 });
  await say(room, all[0]!, { type: 'heckle', mood: 'back', n: 6 });
  assert.deepEqual([got(0), got(1)], [['p2 4', 'p1 6'], ['p2 4', 'p1 6']]);
  assert.equal(writes(), before);
  await pass(t, HECKLE_GAP_MS);
  await say(room, all[1]!, { type: 'heckle', mood: 'excuse', n: 7 });
  assert.equal(got(0).length, 3);
  await toPlay(t, room, all);
  await say(room, all[1]!, { type: 'heckle', mood: 'gloat', n: 8 });
  assert.equal(got(0).length, 3);
});

test('nonsense changes nothing, a refusal comes with a line, and the host can throw somebody out', async (t) => {
  const { room, state } = await open(t);
  const all = await phones(room, 3);
  const was = structuredClone(kept(state).players);
  for (const m of ['', 'null', '{', '[]', '7', { type: 'do' }, { type: 'do', action: null }, { type: 'do', action: { t: 'fly' } }, { type: 'heckle', mood: 'rude', n: 1 }, { type: 'heckle', mood: 'gloat', n: 'x' }, { type: 'do', action: { t: 'join', key: key(9), name: 'Nige' } }, 'x'.repeat(5_000)]) await say(room, all[1]!, m);
  assert.deepEqual(kept(state).players, was);
  await say(room, all[1]!, { type: 'do', action: { t: 'start' } });
  assert.match(latest(all[1]!, 'no').line, /host/);
  await say(room, all[0]!, { type: 'do', action: { t: 'kick', who: 'p3' } });
  assert.equal(all[2]!.closed!.code, KICKED_CODE);
});

test('an old room’s cleared away, and one that’s been touched isn’t', async (t) => {
  const { room, state } = await open(t);
  const [ws] = await phones(room, 1);
  await pass(t, 1_000);
  await room.alarm();
  assert.ok(kept(state));
  t.mock.timers.setTime(Date.now() + ROOM_TTL_MS + 1);
  await room.alarm();
  assert.equal(ws!.closed!.code, NO_ROOM_CODE);
  assert.equal(state.data.size, 0);
});

test('the way in: a code from a POST, a socket for a phone, and nothing else', async () => {
  const made: string[] = [];
  const env = {
    PINT: { idFromName: (n: string) => n, get: () => ({ open: async (code: string) => made.push(code) > 1, fetch: async () => new Response('socket') }) },
    PARTY_LIMIT: { limit: async () => ({ success: made.length < 2 }) },
  } as never;
  const ask = (path: string, init?: RequestInit) => pintRoute(new Request(`https://w${path}`, init), env);
  assert.equal(await ask('/goose'), null);
  const res = (await ask('/pint', { method: 'POST' }))!;
  assert.deepEqual([res.status, ((await res.json()) as { code: string }).code], [201, made[1]], 'the first code was taken');
  assert.equal((await ask('/pint', { method: 'POST' }))!.status, 429);
  assert.equal((await ask('/pint'))!.status, 405);
  assert.equal((await ask('/pint/AAAA/live'))!.status, 404);
  assert.equal((await ask('/pint/BCDF/live'))!.status, 426);
  assert.equal(await (await ask('/pint/bcdf/live', { headers: { Upgrade: 'websocket' } }))!.text(), 'socket');
});
