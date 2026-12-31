// A room of A Pint Too Farage: one Durable Object per room code. It works the way the other party games' rooms do
// (./party.ts, ./goose.ts): no accounts, no Postgres, a phone proves who it is with a key it made up itself, and every
// phone gets its own view after every move. A copy, like theirs, so that their rooms stay exactly as they are.
//
// What's different is that this one's quick. In the middle of a round there are ten taps a second and things happen by
// themselves, so it isn't written down after every one of them: it's kept in memory, with a timer going, which is what
// stops the room being put to sleep. It's written down every couple of seconds, and whenever the game moves on.
import { DurableObject } from 'cloudflare:workers';
import { CODE_LETTERS, isCode, KICKED_CODE, NO_ROOM_CODE } from '@orc/party';
import { act, HECKLE_GAP_MS, isHeckle, newRoom, playerByKey, Refused, setAway, tick, view, wakeAt, type FromPhone, type State, type ToPhone } from '@orc/pint';
import { CORS } from '@orc/server';
import type { Env } from './env.ts';

/** A room nobody's touched for this long is deleted. */
export const ROOM_TTL_MS = 12 * 3600_000;
/** The most of a round that could ever be lost. */
export const SAVE_MS = 2_000;
const MAX_MESSAGE = 1_000;
const MAX_SOCKETS = 12;

const randomCode = () => [...crypto.getRandomValues(new Uint32Array(4))].map((n) => CODE_LETTERS[n % CODE_LETTERS.length]!).join('');

/** `POST /pint` makes a room and answers its code; `GET /pint/:code/live` is a phone's socket. Null if it isn't ours. */
export async function pintRoute(req: Request, env: Env): Promise<Response | null> {
  const parts = new URL(req.url).pathname.split('/').filter(Boolean);
  if (parts[0] !== 'pint') return null;
  const json = (body: unknown, status: number) => Response.json(body, { status, headers: CORS });

  if (parts.length === 1) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);
    const from = req.headers.get('cf-connecting-ip') ?? 'local';
    if (env.PARTY_LIMIT && !(await env.PARTY_LIMIT.limit({ key: from })).success) return json({ error: 'slow down' }, 429);
    for (let i = 0; i < 8; i++) {
      const code = randomCode();
      if (await env.PINT.get(env.PINT.idFromName(code)).open(code)) return json({ code }, 201);
    }
    return json({ error: 'no rooms left' }, 503);
  }

  const code = parts[1]!.toUpperCase();
  if (parts.length !== 3 || parts[2] !== 'live' || !isCode(code)) return json({ error: 'not found' }, 404);
  if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return json({ error: 'expected a websocket' }, 426);
  return env.PINT.get(env.PINT.idFromName(code)).fetch('https://pint/live', { headers: { Upgrade: 'websocket' } });
}

interface Attachment {
  player: string;
}

export class Pint extends DurableObject<Env> {
  private room: State | null | undefined;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private savedAt = 0;
  private savedAs = -1;
  private alarmAt = 0;
  /** When each of them last had something to say. */
  private readonly heckled = new Map<string, number>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Answered by the runtime, so a phone can check the line without waking the room.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  private async load(): Promise<State | null> {
    if (this.room === undefined) {
      this.room = (await this.ctx.storage.get<State>('room')) ?? null;
      this.savedAs = this.room?.at ?? -1;
    }
    return this.room;
  }

  /** Makes the room. False if the code's taken. */
  async open(code: string): Promise<boolean> {
    if (await this.load()) return false;
    await this.moved(newRoom(code, crypto.getRandomValues(new Uint32Array(1))[0]!), true);
    return true;
  }

  /** The state after a move: every phone's told, it's kept, and there's something to wake it up for the next bit. */
  private async moved(s: State, keep = false): Promise<void> {
    const now = Date.now();
    this.room = s;
    for (const ws of this.ctx.getWebSockets()) this.show(ws, s, now);
    if (keep || s.phase !== 'play' || s.at !== this.savedAs || now - this.savedAt >= SAVE_MS) await this.keep(s, now);
    this.wind(s, now);
  }

  private async keep(s: State, now: number): Promise<void> {
    this.savedAt = now;
    this.savedAs = s.at;
    await this.ctx.storage.put('room', s);
    // If the room's put away in the middle of something, this gets it going again. Setting it costs a write, so only when
    // it's out by more than it matters.
    const due = wakeAt(s);
    const at = due === null ? now + ROOM_TTL_MS : due + 1_500;
    if (Math.abs(at - this.alarmAt) > (due === null ? 60_000 : 1_000)) {
      this.alarmAt = at;
      await this.ctx.storage.setAlarm(at);
    }
  }

  /** A timer's never late the way an alarm can be, and it keeps the room awake while there's a round on. */
  private wind(s: State, now: number): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    const due = wakeAt(s);
    if (due === null) return;
    const wait = s.phase === 'play' ? Math.min(due - now, SAVE_MS) : due - now;
    this.timer = setTimeout(() => void this.goOn().catch((e) => console.error('a room of pint fell over', e)), Math.max(0, wait) + 2);
  }

  /** Whatever's due. */
  private async goOn(): Promise<void> {
    const s = await this.load();
    if (!s) return;
    const now = Date.now();
    const next = tick(s, now);
    if (next !== s) return this.moved(next);
    if (s.phase === 'play' && now - this.savedAt >= SAVE_MS) await this.keep(s, now);
    this.wind(s, now);
  }

  private show(ws: WebSocket, s: State, now: number): void {
    const id = this.playerOn(ws);
    if (!id) return;
    if (!s.players.some((p) => p.id === id)) return this.close(ws, KICKED_CODE, 'kicked');
    this.tell(ws, { type: 'state', view: view(s, id, now), now });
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
    const now = Date.now();
    try {
      if (message?.type === 'hello') await this.hello(ws, s, message, now);
      else if (message?.type === 'heckle') {
        // Not in the middle of a round. Barry's talking, and somebody might be listening for ORDER.
        if (!id || !s.players.some((p) => p.id === id) || s.phase === 'play' || !isHeckle(message) || now < (this.heckled.get(id) ?? 0) + HECKLE_GAP_MS) return;
        this.heckled.set(id, now);
        // Him as well, so it's the same for everybody.
        for (const o of this.ctx.getWebSockets()) if (this.playerOn(o)) this.tell(o, { type: 'heckle', who: id, mood: message.mood, n: message.n });
      } else if (message?.type === 'do') {
        // Joining is `hello`'s: it's the phone's key that makes a player.
        if (!id || typeof message.action !== 'object' || message.action === null || message.action.t === 'join') return;
        const due = tick(s, now);
        const next = act(due, id, message.action, now, message.when);
        if (next !== s) await this.moved(next);
      }
    } catch (e) {
      if (!(e instanceof Refused)) throw e;
      this.tell(ws, { type: 'no', line: e.message });
    }
  }

  private async hello(ws: WebSocket, s: State, { key, name }: { key: string; name?: string }, now: number): Promise<void> {
    if (typeof key !== 'string' || key.length < 16 || key.length > 64) return;
    let next = s;
    if (!playerByKey(s, key)) {
      if (typeof name !== 'string') return this.tell(ws, { type: 'stranger', names: s.players.map((p) => p.name), playing: s.phase !== 'lobby' && s.phase !== 'paper' });
      next = act(s, null, { t: 'join', key, name }, now);
    }
    const me = playerByKey(next, key)!;
    ws.serializeAttachment({ player: me.id } satisfies Attachment);
    if (me.away) next = setAway(next, me.id, false, now);
    if (next === s) this.show(ws, s, now);
    else await this.moved(next, true);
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
    await this.moved(setAway(s, id, true, Date.now()), true);
  }

  override async alarm(): Promise<void> {
    const s = await this.load();
    if (!s) return;
    const now = Date.now();
    this.alarmAt = 0;
    if (wakeAt(s) !== null) {
      await this.goOn();
      return this.keep(this.room!, now);
    }
    // Nothing's due and nobody's doing anything. If somebody's been in since this was set, it's not time yet.
    const idle = now - this.savedAt;
    if (this.savedAt > 0 && idle < ROOM_TTL_MS - 60_000) return this.keep(s, this.savedAt);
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
