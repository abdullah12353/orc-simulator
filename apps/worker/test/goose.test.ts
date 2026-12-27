// #95 The Durable Object a room of Who's Got the Goose? is, driven under Node like the other games' (./party.test.ts).
// It needs no Postgres, but it runs with the other Worker tests (`npm run test:db`).
import { fakeState, lastPair, type FakeSocket, type FakeState } from './workerd/index.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { State, View } from '@orc/goose';
import { KICKED_CODE, NO_ROOM_CODE } from '@orc/party';

const { Goose, gooseRoute, ROOM_TTL_MS } = await import('../src/goose.ts');
type Room = InstanceType<typeof Goose>;
type Heard = { type: string; view: View; line: string; names: string[] };

const key = (i: number) => `phone-key-number-${i}`;
async function open() {
  const state = fakeState();
  const room = new Goose(state as never, {} as never);
  assert.equal(await room.open('BCDF'), true);
  return { room, state };
}
async function socket(room: Room): Promise<FakeSocket> {
  assert.equal((await room.fetch()).status, 101);
  return lastPair![1];
}
const say = (room: Room, ws: FakeSocket, message: unknown) => room.webSocketMessage(ws as never, typeof message === 'string' ? message : JSON.stringify(message));
const heard = (ws: FakeSocket) => ws.messages() as Heard[];
const latest = (ws: FakeSocket, type: string) => heard(ws).filter((m) => m.type === type).at(-1)!;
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

test('a phone joins with a name, drops off, and its key gets it the same seat back', async () => {
  const { room, state } = await open();
  assert.equal(await room.open('BCDF'), false, 'a code is used once');
  assert.equal((await socket(new Goose(fakeState() as never, {} as never))).closed!.code, NO_ROOM_CODE);
  const ws = await socket(room);
  await say(room, ws, { type: 'hello', key: key(0) });
  assert.deepEqual(ws.messages(), [{ type: 'stranger', names: [], playing: false }]);
  await say(room, ws, { type: 'hello', key: key(0), name: 'Dave' });
  assert.equal(last(ws).players[0]!.name, 'Dave');
  ws.closed = { code: 1006, reason: '' };
  await room.webSocketClose(ws as never, 1006);
  assert.equal(kept(state).players[0]!.away, true);
  const back = await socket(room);
  await say(room, back, { type: 'hello', key: key(0) });
  assert.deepEqual([last(back).me, kept(state).players.length, kept(state).players[0]!.away], ['p1', 1, false]);
});

test('a whole round over the wire: one goose, every phone sees only its own card, and it survives hibernating', async () => {
  const { room, state } = await open();
  const all = await phones(room, 4);
  await say(room, all[0]!, { type: 'do', action: { t: 'start' } });
  assert.equal(all.filter((ws) => last(ws).you!.card === 'goose').length, 1);
  for (const [i, ws] of all.entries()) {
    const { you, turn, me } = last(ws);
    assert.equal(you!.card, kept(state).hands[me]);
    assert.equal(you!.drawn !== null, turn === me);
    assert.ok(!ws.sent.join().includes('phone-key-number') && !ws.sent.join().includes('bellAfter'), `phone ${i}`);
  }

  const woken = new Goose(state as never, {} as never);
  while (last(all[0]!).phase === 'turn') await say(woken, all[0]!, { type: 'do', action: { t: 'force', at: last(all[0]!).at } });
  assert.equal(last(all[3]!).phase, 'bell');
  for (const ws of all) {
    const v = last(ws);
    await say(woken, ws, { type: 'do', action: { t: 'point', at: v.at, who: v.seats.find((id) => id !== v.me) } });
  }
  assert.equal(last(all[2]!).phase, 'told');
  assert.ok(last(all[2]!).told!.goose);
});

test('one phone and three orcs: they have their goes in their own time, and stop when it goes to sleep', async () => {
  const { room, state } = await open();
  const [ws] = (await phones(room, 1)) as [FakeSocket];
  for (let i = 0; i < 3; i++) await say(room, ws, { type: 'do', action: { t: 'stand-in' } });
  await say(room, ws, { type: 'do', action: { t: 'start' } });
  await say(room, ws, { type: 'do', action: { t: 'force', at: last(ws).at } });
  assert.equal(last(ws).turn, 'p2');
  const wait = state.alarm()! - Date.now();
  assert.ok(wait > 4_000 && wait < 10_000, `he has a think: ${wait}`);
  await room.alarm();
  assert.equal(last(ws).moves.length, 2);

  ws.closed = { code: 1006, reason: '' };
  await room.webSocketClose(ws as never, 1006);
  assert.ok(state.alarm()! - Date.now() > ROOM_TTL_MS / 2);
  await room.alarm();
  assert.equal(kept(state).moves.length, 2, 'nobody’s there to see it');

  const [back] = (await phones(room, 1)) as [FakeSocket];
  for (let goes = 0; last(back).phase !== 'told'; goes++) {
    assert.ok(goes < 40);
    const v = last(back);
    if (!v.waiting.includes('p1')) await room.alarm();
    else if (v.phase === 'turn') await say(room, back, { type: 'do', action: { t: 'force', at: v.at } });
    else await say(room, back, { type: 'do', action: { t: 'point', at: v.at, who: 'p2' } });
  }
  assert.equal(Object.keys(last(back).told!.picks).length, 4);
});

test('30 seconds for a go, and then the room has it for him, however many times the phones come and go', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 5_000_000 });
  const { room, state } = await open();
  const all = await phones(room, 4);
  await say(room, all[0]!, { type: 'do', action: { t: 'start' } });
  const ends = last(all[2]!).deadline!;
  assert.ok(ends - Date.now() > 30_000 && ends - Date.now() < 36_000);
  assert.ok(state.alarm()! >= ends);

  t.mock.timers.tick(20_000);
  all[0]!.closed = { code: 1006, reason: '' };
  await room.webSocketClose(all[0]! as never, 1006);
  assert.equal(last(all[1]!).deadline, ends);
  assert.ok(state.alarm()! >= ends && state.alarm()! < ends + 2_000);
  // Woken early, it goes back to sleep.
  await room.alarm();
  assert.equal(kept(state).moves.length, 0);
  assert.ok(state.alarm()! >= ends);

  t.mock.timers.tick(state.alarm()! - Date.now());
  const woken = new Goose(state as never, {} as never);
  await woken.alarm();
  const v = last(all[1]!);
  assert.deepEqual([v.moves.length, v.moves[0]!.late, v.turn], [1, true, 'p2']);
  assert.ok(v.deadline! > ends);
  // His own tap got there too late: nothing happens.
  const at = kept(state).at;
  await say(woken, all[1]!, { type: 'do', action: { t: 'play', at: at - 1, card: 'pass', on: [] } });
  assert.equal(kept(state).at, at);
});

test('nonsense changes nothing, and a refusal comes with a line', async () => {
  const { room, state } = await open();
  const all = await phones(room, 4);
  const was = structuredClone(kept(state));
  for (const m of ['', 'null', '{', '[]', { type: 'do' }, { type: 'do', action: null }, { type: 'do', action: { t: 'fly' } }, { type: 'do', action: { t: 'join', key: key(9), name: 'Nige' } }, 'x'.repeat(5_000)]) await say(room, all[1]!, m);
  assert.deepEqual(kept(state).players, was.players);
  await say(room, all[1]!, { type: 'do', action: { t: 'start' } });
  assert.match(latest(all[1]!, 'no').line, /host/);
  await say(room, all[0]!, { type: 'do', action: { t: 'start' } });
  const at = kept(state).at;
  for (const on of [null, 'p2', [{}], ['p2', 'p2'], [1, 2]]) await say(room, all[0]!, { type: 'do', action: { t: 'play', at, card: 'listen', on } });
  for (const card of ['goose', 'toString', '', null]) await say(room, all[0]!, { type: 'do', action: { t: 'play', at, card, on: [] } });
  assert.equal(kept(state).at, at);
});

test('the host takes somebody off the list, and an old room is cleared away', async () => {
  const { room, state } = await open();
  const all = await phones(room, 4);
  await say(room, all[0]!, { type: 'do', action: { t: 'kick', who: 'p3' } });
  assert.equal(all[2]!.closed!.code, KICKED_CODE);
  await room.alarm();
  assert.ok(kept(state), 'it’s only just been used');
  state.data.set('touched', Date.now() - ROOM_TTL_MS - 1);
  await room.alarm();
  assert.equal(all[0]!.closed!.code, NO_ROOM_CODE);
  assert.equal(state.data.size, 0);
});

test('the way in: a code from a POST, a socket for a phone, and nothing else', async () => {
  const made: string[] = [];
  const env = {
    GOOSE: { idFromName: (n: string) => n, get: () => ({ open: async (code: string) => made.push(code) > 1, fetch: async () => new Response('socket') }) },
    PARTY_LIMIT: { limit: async () => ({ success: made.length < 2 }) },
  } as never;
  const ask = (path: string, init?: RequestInit) => gooseRoute(new Request(`https://w${path}`, init), env);
  assert.equal(await ask('/party'), null);
  const res = (await ask('/goose', { method: 'POST' }))!;
  assert.deepEqual([res.status, ((await res.json()) as { code: string }).code], [201, made[1]], 'the first code was taken');
  assert.equal((await ask('/goose', { method: 'POST' }))!.status, 429);
  assert.equal((await ask('/goose'))!.status, 405);
  assert.equal((await ask('/goose/AAAA/live'))!.status, 404);
  assert.equal((await ask('/goose/BCDF/live'))!.status, 426);
  assert.equal(await (await ask('/goose/bcdf/live', { headers: { Upgrade: 'websocket' } }))!.text(), 'socket');
});
