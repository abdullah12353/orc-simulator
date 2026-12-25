// A pub (#89): one Durable Object per room code, holding one room of Where's Barry?. It works the way a room
// of Moat Means Moat does (./party.ts): no accounts, no Postgres, a phone proves who it is with a key it made
// up itself, and every phone gets its own view after every move. It's a copy rather than a shared class so
// that game one's rooms stay exactly as they are.
//
// Two things are new. A pub remembers how long Barry's been out from one night to the next, and that memory is
// the phones': whoever opens the room hands it over. And the host can hang a picture behind the bar, which
// goes from his phone to the others through the room and is deleted with it.
import { DurableObject } from 'cloudflare:workers';
import { act, isPicture, MAX_PICTURE, newRoom, playerByKey, Refused, host, setAway, tick, view, type FromPhone, type State, type ToPhone } from '@orc/barry';
import { CODE_LETTERS, isCode, KICKED_CODE, NO_ROOM_CODE } from '@orc/party';
import { CORS } from '@orc/server';
import type { Env } from './env.ts';

/** A room nobody's touched for this long is deleted. */
export const ROOM_TTL_MS = 12 * 3600_000;
const MAX_MESSAGE = 2_000;
const MAX_MEMORY = 30_000;
const MAX_SOCKETS = 30;

const randomCode = () => [...crypto.getRandomValues(new Uint32Array(4))].map((n) => CODE_LETTERS[n % CODE_LETTERS.length]!).join('');

/** `POST /barry` makes a room and answers its code; `GET /barry/:code/live` is a phone's socket. Null if it isn't ours. */
export async function barryRoute(req: Request, env: Env): Promise<Response | null> {
  const parts = new URL(req.url).pathname.split('/').filter(Boolean);
  if (parts[0] !== 'barry') return null;
  const json = (body: unknown, status: number) => Response.json(body, { status, headers: CORS });

  if (parts.length === 1) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    const from = req.headers.get('cf-connecting-ip') ?? 'local';
    if (env.PARTY_LIMIT && !(await env.PARTY_LIMIT.limit({ key: from })).success) return json({ error: 'slow down' }, 429);
    const remembered = readJson((await req.text()).slice(0, MAX_MEMORY));
    for (let i = 0; i < 8; i++) {
      const code = randomCode();
      if (await env.BARRY.get(env.BARRY.idFromName(code)).open(code, remembered)) return json({ code }, 201);
    }
    return json({ error: 'no rooms left' }, 503);
  }

  const code = parts[1]!.toUpperCase();
  if (parts.length !== 3 || parts[2] !== 'live' || !isCode(code)) return json({ error: 'not found' }, 404);
  if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return json({ error: 'expected a websocket' }, 426);
  return env.BARRY.get(env.BARRY.idFromName(code)).fetch('https://barry/live', { headers: { Upgrade: 'websocket' } });
}

interface Attachment {
  player: string;
}

export class Barry extends DurableObject<Env> {
  private room: State | null | undefined;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Answered by the runtime, so a phone can check the line without waking the room.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  private async load(): Promise<State | null> {
    this.room ??= (await this.ctx.storage.get<State>('room')) ?? null;
    return this.room;
  }

  /** Makes the room, with whatever the pub remembers. False if the code's taken. */
  async open(code: string, remembered?: unknown): Promise<boolean> {
    if (await this.load()) return false;
    await this.save(newRoom(code, crypto.getRandomValues(new Uint32Array(1))[0]!, Date.now(), remembered));
    return true;
  }

  /** The state after a move: kept, sent to every phone, and the clock (or the clear-out) set. */
  private async save(s: State): Promise<void> {
    this.room = s;
    for (const ws of this.ctx.getWebSockets()) this.show(ws, s);
    const now = Date.now();
    await this.ctx.storage.put('room', s);
    await this.ctx.storage.put('touched', now);
    await this.ctx.storage.setAlarm(s.deadline ?? now + ROOM_TTL_MS);
  }

  private show(ws: WebSocket, s: State): void {
    const id = this.playerOn(ws);
    if (!id) return;
    if (!s.players.some((p) => p.id === id)) return this.close(ws, KICKED_CODE, 'kicked');
    this.tell(ws, { type: 'state', view: view(s, id), now: Date.now() });
  }

  private tell(ws: WebSocket, message: ToPhone): void {
    try {
      ws.send(JSON.stringify(message));
    } catch {
      // closing: the phone comes back and gets the state afresh
    }
  }

  private close(ws: WebSocket, code: number, reason: string): void {
    try {
      ws.close(code, reason);
    } catch {
      // already closed
    }
  }

  private playerOn(ws: WebSocket): string | null {
    return (ws.deserializeAttachment() as Attachment | null)?.player ?? null;
  }

  override async fetch(): Promise<Response> {
    const [client, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
    if (!(await this.load())) {
      // Accepted only to carry the close code, which is all a browser can see of a refused socket.
      server.accept();
      server.close(NO_ROOM_CODE, 'no such room');
    } else if (this.ctx.getWebSockets().length >= MAX_SOCKETS) {
      server.accept();
      server.close(1013, 'too many phones');
    } else this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  override async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    const s = await this.load();
    if (!s) return this.close(ws, NO_ROOM_CODE, 'no such room');
    const message = parse(raw);
    const id = this.playerOn(ws);
    try {
      if (message?.type === 'hello') await this.hello(ws, s, message);
      else if (message?.type === 'picture') await this.hang(ws, s, id, message.picture);
      else if (message?.type === 'do') {
        // Joining is `hello`'s: it's the phone's key that makes a player.
        if (!id || typeof message.action !== 'object' || message.action === null || message.action.t === 'join') return;
        const now = Date.now();
        const next = act(tick(s, now), id, message.action, now);
        if (next !== s) await this.save(next);
      }
    } catch (e) {
      if (!(e instanceof Refused)) throw e;
      this.tell(ws, { type: 'no', line: e.message });
      // The clock may have moved on since: show him where things are.
      this.show(ws, s);
    }
  }

  private async hello(ws: WebSocket, s: State, { key, name }: { key: string; name?: string }): Promise<void> {
    if (typeof key !== 'string' || key.length < 16 || key.length > 64) return;
    let next = s;
    if (!playerByKey(s, key)) {
      if (typeof name !== 'string') {
        return this.tell(ws, { type: 'stranger', names: s.players.map((p) => p.name), playing: s.phase !== 'lobby' });
      }
      next = act(s, null, { t: 'join', key, name }, Date.now());
    }
    const me = playerByKey(next, key)!;
    ws.serializeAttachment({ player: me.id } satisfies Attachment);
    const picture = await this.ctx.storage.get<string>('picture');
    if (picture) this.tell(ws, { type: 'picture', picture });
    if (me.away) next = setAway(next, me.id, false);
    if (next === s) this.show(ws, s);
    else await this.save(next);
  }

  /** The host's hung a picture up, or taken it down. It's shown to this room and nobody else. */
  private async hang(ws: WebSocket, s: State, id: string | null, picture: unknown): Promise<void> {
    if (!id) return;
    if (host(s) !== id) throw new Refused('Only the host can hang things up.');
    if (picture === null) await this.ctx.storage.delete('picture');
    else if (isPicture(picture)) await this.ctx.storage.put('picture', picture);
    else throw new Refused('That won’t go on the wall. Try another one.');
    for (const o of this.ctx.getWebSockets()) if (this.playerOn(o)) this.tell(o, { type: 'picture', picture });
  }

  override async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    this.close(ws, code === 1005 || code === 1006 ? 1000 : code, '');
    await this.left(ws);
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    await this.left(ws);
  }

  /** His phone's gone, unless he's got another one open. */
  private async left(ws: WebSocket): Promise<void> {
    const id = this.playerOn(ws);
    const s = await this.load();
    if (!id || !s || !s.players.some((p) => p.id === id && !p.away)) return;
    if (this.ctx.getWebSockets().some((o) => o !== ws && this.playerOn(o) === id)) return;
    await this.save(setAway(s, id, true));
  }

  override async alarm(): Promise<void> {
    const s = await this.load();
    if (!s) return;
    const now = Date.now();
    if (s.deadline !== null) {
      // A touch early is still time: the phones are already showing nought.
      const next = tick(s, now + 250);
      if (next !== s) await this.save(next);
      else await this.ctx.storage.setAlarm(s.deadline);
      return;
    }
    const idle = now - ((await this.ctx.storage.get<number>('touched')) ?? 0);
    if (idle < ROOM_TTL_MS) return this.ctx.storage.setAlarm(now + ROOM_TTL_MS - idle);
    for (const ws of this.ctx.getWebSockets()) this.close(ws, NO_ROOM_CODE, 'cleared away');
    this.room = null;
    await this.ctx.storage.deleteAll();
  }
}

function readJson(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

/** Only a picture's allowed to be long. */
function parse(raw: string | ArrayBuffer): FromPhone | null {
  if (typeof raw !== 'string' || raw.length > MAX_PICTURE + 100) return null;
  const m = readJson(raw) as FromPhone | null;
  if (!m || typeof m !== 'object') return null;
  return m.type === 'picture' || raw.length <= MAX_MESSAGE ? m : null;
}
