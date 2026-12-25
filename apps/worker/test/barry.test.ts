// #89 The pub's Durable Object, driven under Node like game one's (./party.test.ts). It needs no Postgres, but
// it runs with the other Worker tests (`npm run test:db`).
import { fakeState, lastPair, type FakeSocket, type FakeState } from './workerd/index.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PICTURE, type State, type View } from '@orc/barry';
import { KICKED_CODE, NO_ROOM_CODE } from '@orc/party';

const { Barry, barryRoute, ROOM_TTL_MS } = await import('../src/barry.ts');
type Room = InstanceType<typeof Barry>;
type Heard = { type: string; view: View; line: string; names: string[]; picture: string | null };

const key = (i: number) => `phone-key-number-${i}`;
const PICTURE = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';

async function open(remembered?: unknown) {
  const state = fakeState();
  const room = new Barry(state as never, {} as never);
  assert.equal(await room.open('BCDF', remembered), true);
  return { room, state };
}
async function socket(room: Room): Promise<FakeSocket> {
  assert.equal((await room.fetch()).status, 101);
  return lastPair![1];
}
const say = (room: Room, ws: FakeSocket, message: unknown) => room.webSocketMessage(ws as never, typeof message === 'string' ? message : JSON.stringify(message));
const heard = (ws: FakeSocket) => ws.messages() as Heard[];
const latest = (ws: FakeSocket, type: string) => heard(ws).filter((m) => m.type === type).at(-1)!;
const last = (ws: FakeSocket) => latest(ws, 'state');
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
/** Whoever's phone is ringing. */
const ringing = (all: FakeSocket[]) => all.find((ws) => last(ws).view.caller === last(ws).view.me)!;

test('a phone joins with a name, drops off, and its key gets it the same stool back', async () => {
  const { room, state } = await open();
  assert.equal(await room.open('BCDF'), false, 'a code is used once');
  assert.equal((await socket(new Barry(fakeState() as never, {} as never))).closed!.code, NO_ROOM_CODE);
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
  assert.deepEqual([last(back).view.me, kept(state).players.length, kept(state).players[0]!.away], ['p1', 1, false]);
});

test('one phone rings and the others aren’t told whose, and the room survives hibernating', async () => {
  const { room, state } = await open();
  const all = await phones(room, 4);
  await say(room, all[0]!, { type: 'do', action: { t: 'start' } });
  const at = () => last(all[0]!).view.at;
  await say(room, all[0]!, { type: 'do', action: { t: 'next', at: at() } });
  const views = all.map((ws) => last(ws).view);
  assert.deepEqual(views.map((v) => v.phase), ['ring', 'ring', 'ring', 'ring']);
  assert.equal(views.filter((v) => v.caller !== null).length, 1);
  for (const ws of all) assert.ok(!ws.sent.join().includes('phone-key-number'));

  const woken = new Barry(state as never, {} as never);
  await say(woken, ringing(all), { type: 'do', action: { t: 'answer', at: at() } });
  assert.deepEqual([last(all[1]!).view.phase, last(all[1]!).view.beat!.t], ['call', 'where']);
  assert.equal(state.alarm(), last(all[1]!).view.deadline);

  // Nobody says where he is, so the clock does.
  await woken.alarm();
  assert.equal(last(all[1]!).view.beat!.t, 'where', 'woken early, it waits');
  kept(state).deadline = Date.now();
  await woken.alarm();
  assert.equal(last(all[1]!).view.beat!.t, 'there');
  assert.ok(last(all[1]!).view.cover);
});

test('the host hangs a picture up, everyone sees it, and nothing else goes on the wall', async () => {
  const { room, state } = await open();
  const [host, other] = (await phones(room, 3)) as [FakeSocket, FakeSocket];
  await say(room, other, { type: 'picture', picture: PICTURE });
  assert.match(latest(other, 'no').line, /host/);
  await say(room, host, { type: 'picture', picture: PICTURE });
  assert.equal(heard(other).at(-1)!.picture, PICTURE);
  const late = await socket(room);
  await say(room, late, { type: 'hello', key: key(7), name: 'Late' });
  assert.equal(heard(late)[0]!.picture, PICTURE, 'somebody who turns up later sees it too');
  const moved = last(other);
  assert.ok(!JSON.stringify(moved).includes('data:'), 'it isn’t sent again with every move');

  for (const bad of ['data:image/svg+xml;base64,PHN2Zz4=', 'https://example.com/b.webp', 'data:text/html;base64,PGI+', `data:image/webp;base64,${'A'.repeat(MAX_PICTURE)}`, 7, {}]) {
    await say(room, host, { type: 'picture', picture: bad });
    assert.equal(state.data.get('picture'), PICTURE, String(bad).slice(0, 40));
  }
  await say(room, host, { type: 'picture', picture: null });
  assert.equal(state.data.has('picture'), false);
  assert.equal(heard(other).at(-1)!.picture, null);
});

test('a move the rules refuse gets its line back, junk gets nothing, and the host can throw a phone out', async () => {
  const { room } = await open();
  const [host, other, third] = (await phones(room, 3)) as [FakeSocket, FakeSocket, FakeSocket];
  const before = host.sent.length;
  await say(room, other, { type: 'do', action: { t: 'start' } });
  assert.deepEqual(heard(other).slice(-2).map((m) => m.type), ['no', 'state']);
  for (const junk of ['', '{', 'null', '[]', '{"type":"do"}', '{"type":"do","action":null}', '{"type":"hello"}', `"${'x'.repeat(5000)}"`, JSON.stringify({ type: 'do', action: { t: 'rename', name: 'x'.repeat(5000) } })]) await say(room, other, junk);
  await say(room, other, { type: 'do', action: { t: 'join', key: key(9), name: 'Ghost' } });
  const nobody = await socket(room);
  await say(room, nobody, { type: 'do', action: { t: 'start' } });
  await say(room, nobody, { type: 'picture', picture: PICTURE });
  assert.equal(host.sent.length, before);
  await say(room, host, { type: 'do', action: { t: 'kick', who: 'p3' } });
  assert.equal(third.closed!.code, KICKED_CODE);
});

test('an old pub is cleared away, picture and all', async () => {
  const { room, state } = await open();
  const [host] = (await phones(room, 3)) as [FakeSocket];
  await say(room, host, { type: 'picture', picture: PICTURE });
  await room.alarm();
  assert.ok(state.data.has('room'), 'a room in use is kept');
  state.data.set('touched', Date.now() - ROOM_TTL_MS - 1);
  await room.alarm();
  assert.equal(state.data.size, 0);
  assert.equal(host.closed!.code, NO_ROOM_CODE);
});

test('the routes: a pub remembers what the phone that opens it does, and only a real code gets in', async () => {
  const made: [string, unknown][] = [];
  let allowed = true;
  const env = {
    BARRY: { idFromName: (n: string) => n, get: () => ({ open: async (code: string, m: unknown) => made.push([code, m]) > 1, fetch: async () => new Response('socket') }) },
    PARTY_LIMIT: { limit: async () => ({ success: allowed }) },
  } as never;
  const go = (path: string, init?: RequestInit) => barryRoute(new Request(`https://w${path}`, init), env);
  assert.equal(await go('/party', { method: 'POST' }), null);
  const res = (await go('/barry', { method: 'POST', body: '{"years":12}' }))!;
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { code: made[1]![0] }, 'a taken code is tried again');
  assert.deepEqual(made[1]![1], { years: 12 });
  await go('/barry', { method: 'POST', body: 'not json' });
  assert.equal(made[2]![1], null);
  allowed = false;
  assert.equal((await go('/barry', { method: 'POST' }))!.status, 429);
  assert.equal((await go('/barry'))!.status, 405);
  const upgrade = { headers: { Upgrade: 'websocket' } };
  assert.equal((await go('/barry/AEIO/live', upgrade))!.status, 404);
  assert.equal((await go('/barry/BCDF/live'))!.status, 426);
  assert.equal(await (await go('/barry/bcdf/live', upgrade))!.text(), 'socket');

  const { room } = await open({ years: 12, nights: 3, used: {} });
  const [ws] = (await phones(room, 1)) as [FakeSocket];
  assert.deepEqual([last(ws).view.years, last(ws).view.nights], [12, 3]);
});
