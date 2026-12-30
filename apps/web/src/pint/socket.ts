// A phone's line to its room of A Pint Too Farage. It's the goose game's (../goose/socket.ts), copied like the others so that
// they stay exactly as they are, with two things more: it says when somebody did something, because this game's quick
// enough for a bad signal to matter, and it passes on what he's in the middle of, for the others to look at.
import { KICKED_CODE, NO_ROOM_CODE } from '@orc/party';
import type { Action, FromPhone, PlayerId, ToPhone, View } from '@orc/pint';
import { WORKER_URL } from '../worker-url.ts';

const PING_MS = 15_000;

export type Line =
  | { at: 'connecting' }
  | { at: 'stranger'; names: string[]; playing: boolean; error: string | null }
  /** `skew` turns the room's clock into this phone's: add it to a time. */
  | { at: 'in'; view: View; skew: number; live: boolean }
  | { at: 'no-room' }
  | { at: 'kicked' };

const keep = (name: string, value: string): void => {
  try {
    localStorage.setItem(name, value);
  } catch {
    // Private browsing: it plays, but it won't remember.
  }
};
const kept = (name: string): string | null => {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
};

/** Trying it out on your own (./Table.tsx): `?as=2` is somebody else's phone. */
const asked = new URLSearchParams(location.search);
const own = (name: string) => (asked.has('as') ? `${name}.${asked.get('as')}` : name);

const madeUp = [...crypto.getRandomValues(new Uint32Array(5))].map((n) => n.toString(36)).join('');
/** The same phone, and the same name, as in the other games. */
function phoneKey(): string {
  const old = kept(own('party.key'));
  if (old) return old;
  keep(own('party.key'), madeUp);
  return madeUp;
}
export const lastName = () => asked.get('name') ?? kept(own('party.name')) ?? '';

export async function openRoom(): Promise<string> {
  const res = await fetch(`${WORKER_URL}/pint`, { method: 'POST' });
  if (!res.ok) throw new Error(String(res.status));
  return ((await res.json()) as { code: string }).code;
}

export class PintSocket {
  private ws: WebSocket | null = null;
  private closed = false;
  private tries = 0;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private ping: ReturnType<typeof setInterval> | undefined;
  private heard = 0;
  private name = asked.get('name') ?? undefined;
  private line: Line = { at: 'connecting' };
  /** How far apart the clocks looked, the last few times. The quickest message is the nearest to right. */
  private skews: number[] = [];
  private readonly code: string;
  private readonly onLine: (line: Line) => void;
  private readonly onRefused: (line: string) => void;
  private readonly onGlance: (who: PlayerId, at: [number, number]) => void;

  constructor(code: string, onLine: (line: Line) => void, onRefused: (line: string) => void, onGlance: (who: PlayerId, at: [number, number]) => void) {
    this.code = code;
    this.onLine = onLine;
    this.onRefused = onRefused;
    this.onGlance = onGlance;
    document.addEventListener('visibilitychange', this.back);
    window.addEventListener('online', this.back);
    window.addEventListener('pageshow', this.back);
    this.connect();
  }

  stop(): void {
    this.closed = true;
    document.removeEventListener('visibilitychange', this.back);
    window.removeEventListener('online', this.back);
    window.removeEventListener('pageshow', this.back);
    clearTimeout(this.retry);
    clearInterval(this.ping);
    this.ws?.close(1000);
  }

  join(name: string): void {
    this.name = name;
    keep(own('party.name'), name);
    this.send({ type: 'hello', key: phoneKey(), name });
  }

  do(action: Action, when?: number): void {
    if (!this.send({ type: 'do', action, ...(when === undefined ? {} : { when: Math.round(when) }) })) this.onRefused('No signal. Hold on, it’s coming back.');
  }
  glance(at: [number, number]): void {
    this.send({ type: 'glance', at });
  }

  private send(message: FromPhone): boolean {
    if (this.ws?.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify(message));
    return true;
  }

  private set(line: Line): void {
    this.line = line;
    this.onLine(line);
  }

  /** The phone's been picked up again: a socket that slept is usually dead, so start afresh unless it's just answered. */
  private readonly back = (): void => {
    if (this.closed || document.visibilityState !== 'visible') return;
    if (this.ws?.readyState === WebSocket.OPEN && Date.now() - this.heard < PING_MS / 3) return;
    this.tries = 0;
    this.connect();
  };

  private connect(): void {
    clearTimeout(this.retry);
    clearInterval(this.ping);
    const old = this.ws;
    this.ws = null;
    this.skews = [];
    old?.close(1000);
    const ws = new WebSocket(`${WORKER_URL.replace(/^http/, 'ws')}/pint/${this.code}/live`);
    this.ws = ws;
    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.heard = Date.now();
      this.send({ type: 'hello', key: phoneKey(), ...(this.name === undefined ? {} : { name: this.name }) });
      this.ping = setInterval(() => {
        // Two pings with no answer: the line's dead, whatever the browser thinks.
        if (Date.now() - this.heard > PING_MS * 2.5) return this.connect();
        if (ws.readyState === WebSocket.OPEN) ws.send('ping');
      }, PING_MS);
    };
    ws.onmessage = (e: MessageEvent<string>) => {
      if (this.ws !== ws) return;
      this.heard = Date.now();
      this.tries = 0;
      if (e.data === 'pong') return;
      const m = JSON.parse(e.data) as ToPhone;
      if (m.type === 'glance') return this.onGlance(m.who, m.at);
      if (m.type === 'state') {
        this.skews = [...this.skews.slice(-19), Date.now() - m.now];
        this.set({ at: 'in', view: m.view, skew: Math.min(...this.skews), live: true });
      } else if (m.type === 'stranger') this.set({ at: 'stranger', names: m.names, playing: m.playing, error: null });
      else if (this.line.at === 'stranger') {
        // The name wasn't any good: ask again.
        this.name = undefined;
        this.set({ ...this.line, error: m.line });
      } else this.onRefused(m.line);
    };
    ws.onclose = (e) => {
      if (this.ws !== ws || this.closed) return;
      clearInterval(this.ping);
      if (e.code === NO_ROOM_CODE) return this.set({ at: 'no-room' });
      if (e.code === KICKED_CODE) return this.set({ at: 'kicked' });
      if (this.line.at === 'in') this.set({ ...this.line, live: false });
      this.retry = setTimeout(() => this.connect(), Math.min(8_000, 400 * 2 ** this.tries++));
    };
  }
}
