// #83 The party room's Durable Object, driven under Node: ./workerd stands in for workerd's sockets and
// storage. It needs no Postgres, but it runs with the other Worker tests (`npm run test:db`).
import { fakeState, lastPair, type FakeSocket, type FakeState } from './workerd/index.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KICKED_CODE, NO_ROOM_CODE, type State, type View } from '@orc/party';

const { Party, partyRoute, ROOM_TTL_MS } = await import('../src/party.ts');
type Room = InstanceType<typeof Party>;

const key = (i: number) => `phone-key-number-${i}`;

async function open() {
  const state = fakeState();
  const room = new Party(state as never, {} as never);
  assert.equal(await room.open('BCDF'), true);
  return { room, state };
}

async function socket(room: Room): Promise<FakeSocket> {
  assert.equal((await room.fetch()).status, 101);
  return lastPair![1];
}
const say = (room: Room, ws: FakeSocket, message: unknown) =>
  room.webSocketMessage(ws as never, typeof message === 'string' ? message : JSON.stringify(message));
const last = (ws: FakeSocket) => ws.messages().at(-1) as { type: string; view: View; line: string; names: string[] };

async function phones(room: Room, n: number): Promise<FakeSocket[]> {
  const out: FakeSocket[] = [];
  for (let i = 0; i < n; i++) {
    const ws = await socket(room);
    await say(room, ws, { type: 'hello', key: key(i), name: `Lad ${i}` });
    out.push(ws);
  }
  return out;
}
const kept = (state: FakeState) => state.data.get('room') as State;

test('a code is used once, and a room that isn’t there says so', async () => {
  const { room } = await open();
  assert.equal(await room.open('BCDF'), false);
  const empty = new Party(fakeState() as never, {} as never);
  assert.equal((await socket(empty)).closed!.code, NO_ROOM_CODE);
});

test('a phone the room doesn’t know is asked for a name; after that its key is enough', async () => {
  const { room, state } = await open();
  const ws = await socket(room);
  await say(room, ws, { type: 'hello', key: key(0) });
  assert.deepEqual(ws.messages(), [{ type: 'stranger', names: [], playing: false }]);
  await say(room, ws, { type: 'hello', key: key(0), name: 'Dave' });
  assert.equal(last(ws).view.players[0]!.name, 'Dave');

  ws.closed = { code: 1006, reason: '' };
  await room.webSocketClose(ws as never, 1006);
  assert.equal(kept(state).players[0]!.away, true);

  const back = await socket(room);
  await say(room, back, { type: 'hello', key: key(0) });
  assert.equal(last(back).view.me, 'p1');
  assert.equal(kept(state).players.length, 1);
  assert.equal(kept(state).players[0]!.away, false);
});

test('every move reaches every phone, but not what anybody else has picked, and nobody’s key goes anywhere', async () => {
  const { room, state } = await open();
  const all = await phones(room, 4);
  await say(room, all[0]!, { type: 'do', action: { t: 'start' } });
  const views = all.map((ws) => last(ws).view);
  assert.deepEqual(views.map((v) => v.phase), ['crisis', 'crisis', 'crisis', 'crisis']);
  assert.deepEqual(views.map((v) => v.me), ['p1', 'p2', 'p3', 'p4']);
  assert.equal(kept(state).phase, 'crisis', 'kept, so the room survives hibernating');

  // Woken from storage, with its sockets: the game carries on.
  const woken = new Party(state as never, {} as never);
  await say(woken, all[1]!, { type: 'do', action: { t: 'pick', at: views[1]!.at, plan: 1 } });
  assert.deepEqual([last(all[1]!).view.picked, last(all[0]!).view.picked, last(all[0]!).view.done], [1, null, ['p2']]);
  assert.equal(last(all[0]!).view.result, null);
  for (const ws of all) assert.ok(!ws.sent.join().includes('phone-key-number'));
});

test('a room from before the rules changed is as good as gone', async () => {
  const { state } = await open();
  state.data.set('room', { ...kept(state), v: 1 });
  assert.equal((await socket(new Party(state as never, {} as never))).closed!.code, NO_ROOM_CODE);
});

test('a move the rules refuse gets its line back, and changes nothing for the others', async () => {
  const { room } = await open();
  const [host, other] = (await phones(room, 3)) as [FakeSocket, FakeSocket];
  const before = host.sent.length;
  await say(room, other, { type: 'do', action: { t: 'start' } });
  const answers = other.messages() as { type: string; line?: string }[];
  assert.match(answers.at(-2)!.line!, /host/);
  assert.equal(answers.at(-1)!.type, 'state');
  assert.equal(host.sent.length, before);
  for (const junk of ['', '{', 'null', '[]', '{"type":"do"}', '{"type":"do","action":null}', '{"type":"hello"}', `"${'x'.repeat(5000)}"`]) await say(room, other, junk);
  // Nobody joins through `do`.
  await say(room, other, { type: 'do', action: { t: 'join', key: key(9), name: 'Ghost' } });
  assert.equal(host.sent.length, before);
  // A socket that never said who it is can't move anything.
  const nobody = await socket(room);
  await say(room, nobody, { type: 'do', action: { t: 'start' } });
  assert.equal(host.sent.length, before);
});

test('the host takes a phone out of the lobby', async () => {
  const { room } = await open();
  const [host, , third] = (await phones(room, 3)) as [FakeSocket, FakeSocket, FakeSocket];
  await say(room, host, { type: 'do', action: { t: 'kick', who: 'p3' } });
  assert.equal(third.closed!.code, KICKED_CODE);
  assert.equal(last(host).view.players.length, 2);
});

test('the crisis’s clock is the room’s alarm, and an old room clears itself away', async () => {
  const { room, state } = await open();
  const all = await phones(room, 3);
  await say(room, all[0]!, { type: 'do', action: { t: 'start' } });
  assert.equal(state.alarm(), last(all[0]!).view.deadline);

  await room.alarm();
  assert.equal(kept(state).phase, 'crisis', 'woken early, it waits');
  kept(state).deadline = Date.now();
  await room.alarm();
  assert.equal(last(all[1]!).view.phase, 'moat');
  // Nobody ever comes back to it, so it plays itself out.
  while (kept(state).phase !== 'end') {
    kept(state).deadline = Date.now();
    await room.alarm();
  }

  assert.ok(state.alarm()! > Date.now() + ROOM_TTL_MS - 60_000);
  await room.alarm();
  assert.ok(state.data.has('room'), 'a room in use is kept');
  state.data.set('touched', Date.now() - ROOM_TTL_MS - 1);
  await room.alarm();
  assert.equal(state.data.size, 0);
  assert.equal(all[0]!.closed!.code, NO_ROOM_CODE);
});

test('the routes: a room is made with a POST, and only a real code gets to a room', async () => {
  const made: string[] = [];
  let allowed = true;
  const env = {
    PARTY: { idFromName: (n: string) => n, get: () => ({ open: async (code: string) => made.push(code) > 1, fetch: async () => new Response('socket') }) },
    PARTY_LIMIT: { limit: async () => ({ success: allowed }) },
  } as never;
  const go = (path: string, init?: RequestInit) => partyRoute(new Request(`https://w${path}`, init), env);
  assert.equal(await go('/worlds', { method: 'POST' }), null);
  const res = (await go('/party', { method: 'POST' }))!;
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { code: made[1] }, 'a taken code is tried again');
  assert.match(made[1]!, /^[BCDFGHJKLMPRSTWXZ]{4}$/);
  allowed = false;
  assert.equal((await go('/party', { method: 'POST' }))!.status, 429);
  assert.equal((await go('/party'))!.status, 405);
  const upgrade = { headers: { Upgrade: 'websocket' } };
  assert.equal((await go('/party/AEIO/live', upgrade))!.status, 404);
  assert.equal((await go('/party/BCDF/live'))!.status, 426);
  assert.equal(await (await go('/party/bcdf/live', upgrade))!.text(), 'socket');
});
