// A room of Who's Got the Goose? (#95): one Durable Object per room code. It works the way a room of Moat Means
// Moat does (./party.ts): no accounts, no Postgres, a phone proves who it is with a key it made up itself, and
// every phone gets its own view after every move. A copy, like the pub's (./barry.ts), so that the other games'
// rooms stay exactly as they are. The alarm's for an orc who's making up the numbers to have his go, for
// somebody who's run out of time for theirs, and for the clear-out.
import { DurableObject } from 'cloudflare:workers';
import { act, clockWait, newRoom, orcsGo, orcsWait, playerByKey, Refused, setAway, timeUp, view, wind, type FromPhone, type State, type ToPhone } from '@orc/goose';
import { CODE_LETTERS, isCode, KICKED_CODE, NO_ROOM_CODE } from '@orc/party';
import { CORS } from '@orc/server';
import type { Env } from './env.ts';

/** A room nobody's touched for this long is deleted. */
export const ROOM_TTL_MS = 12 * 3600_000;
const MAX_MESSAGE = 2_000;
const MAX_SOCKETS = 30;

const randomCode = () => [...crypto.getRandomValues(new Uint32Array(4))].map((n) => CODE_LETTERS[n % CODE_LETTERS.length]!).join('');

/** `POST /goose` makes a room and answers its code; `GET /goose/:code/live` is a phone's socket. Null if it isn't ours. */
export async function gooseRoute(req: Request, env: Env): Promise<Response | null> {
  const parts = new URL(req.url).pathname.split('/').filter(Boolean);
  if (parts[0] !== 'goose') return null;
  const json = (body: unknown, status: number) => Response.json(body, { status, headers: CORS });

  if (parts.length === 1) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    const from = req.headers.get('cf-connecting-ip') ?? 'local';
    if (env.PARTY_LIMIT && !(await env.PARTY_LIMIT.limit({ key: from })).success) return json({ error: 'slow down' }, 429);
    for (let i = 0; i < 8; i++) {
      const code = randomCode();
      if (await env.GOOSE.get(env.GOOSE.idFromName(code)).open(code)) return json({ code }, 201);
    }
    return json({ error: 'no rooms left' }, 503);
  }

  const code = parts[1]!.toUpperCase();
  if (parts.length !== 3 || parts[2] !== 'live' || !isCode(code)) return json({ error: 'not found' }, 404);
  if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return json({ error: 'expected a websocket' }, 426);
  return env.GOOSE.get(env.GOOSE.idFromName(code)).fetch('https://goose/live', { headers: { Upgrade: 'websocket' } });
}

interface Attachment {
  player: string;
}

export class Goose extends DurableObject<Env> {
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

  /** Makes the room. False if the code's taken. */
  async open(code: string): Promise<boolean> {
    if (await this.load()) return false;
    await this.save(newRoom(code, crypto.getRandomValues(new Uint32Array(1))[0]!));
    return true;
  }

  /** The state after a move: kept, sent to every phone, and the clear-out put off. */
  private async save(moved: State): Promise<void> {
    const now = Date.now();
    const s = wind(moved, now);
    this.room = s;
    for (const ws of this.ctx.getWebSockets()) this.show(ws, s);
    await this.ctx.storage.put('room', s);
    await this.ctx.storage.put('touched', now);
    await this.ctx.storage.setAlarm(now + (orcsWait(s) ?? clockWait(s, now) ?? ROOM_TTL_MS));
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
      else if (message?.type === 'do') {
        // Joining is `hello`'s: it's the phone's key that makes a player.
        if (!id || typeof message.action !== 'object' || message.action === null || message.action.t === 'join') return;
        const next = act(s, id, message.action);
        if (next !== s) await this.save(next);
      }
    } catch (e) {
      if (!(e instanceof Refused)) throw e;
      this.tell(ws, { type: 'no', line: e.message });
      // The game may have moved on since: show him where things are.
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
      next = act(s, null, { t: 'join', key, name });
    }
    const me = playerByKey(next, key)!;
    ws.serializeAttachment({ player: me.id } satisfies Attachment);
    if (me.away) next = setAway(next, me.id, false);
    if (next === s) this.show(ws, s);
    else await this.save(next);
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
    // Nothing else puts it off, so if it's an orc's go, this is him having it.
    if (s && orcsWait(s) !== null) return this.save(orcsGo(s));
    const now = Date.now();
    const left = s && clockWait(s, now);
    if (s && left === 0) return this.save(timeUp(s));
    if (left) return this.ctx.storage.setAlarm(now + left);
    const idle = now - ((await this.ctx.storage.get<number>('touched')) ?? 0);
    if (idle < ROOM_TTL_MS) return this.ctx.storage.setAlarm(now + ROOM_TTL_MS - idle);
    for (const ws of this.ctx.getWebSockets()) this.close(ws, NO_ROOM_CODE, 'cleared away');
    this.room = null;
    await this.ctx.storage.deleteAll();
  }
}

function parse(raw: string | ArrayBuffer): FromPhone | null {
  if (typeof raw !== 'string' || raw.length > MAX_MESSAGE) return null;
  try {
    const m = JSON.parse(raw) as FromPhone | null;
    return m && typeof m === 'object' ? m : null;
  } catch {
    return null;
  }
}
