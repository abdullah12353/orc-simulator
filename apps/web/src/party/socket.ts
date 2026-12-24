// A phone's line to its party room (#83). It says who it is with a key it made up and keeps, and comes back
// by itself after a lock, a dropped signal or a restart. Nothing is kept here: every message is the
// phone's whole view of the game.
import { KICKED_CODE, NO_ROOM_CODE, type Action, type FromPhone, type ToPhone, type View } from '@orc/party';

const WORKER_URL = ((import.meta.env.VITE_WORKER_URL as string | undefined) || 'http://127.0.0.1:8787').trim().replace(/\/+$/, '');
const PING_MS = 15_000;

export type Line =
  | { at: 'connecting' }
  | { at: 'stranger'; names: string[]; playing: boolean; error: string | null }
  /** `skew` turns the room's clock into this phone's: add it to a deadline. */
  | { at: 'in'; view: View; skew: number; live: boolean }
  | { at: 'no-room' }
  | { at: 'kicked' };

const stored = (name: string, make: () => string): string => {
  try {
    const old = localStorage.getItem(name);
    if (old) return old;
    const made = make();
    if (made) localStorage.setItem(name, made);
    return made;
  } catch {
    // Private browsing: it plays, but can't come back after a reload.
    return make();
  }
};
const memoryKey = [...crypto.getRandomValues(new Uint32Array(5))].map((n) => n.toString(36)).join('');
const phoneKey = () => stored('party.key', () => memoryKey);
export const lastName = () => stored('party.name', () => '');

export async function openRoom(): Promise<string> {
  const res = await fetch(`${WORKER_URL}/party`, { method: 'POST' });
  if (!res.ok) throw new Error(String(res.status));
  return ((await res.json()) as { code: string }).code;
}

export class PartySocket {
  private ws: WebSocket | null = null;
  private closed = false;
  private tries = 0;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private ping: ReturnType<typeof setInterval> | undefined;
  private heard = 0;
  private name: string | undefined;
  private line: Line = { at: 'connecting' };
  private readonly code: string;
  private readonly onLine: (line: Line) => void;
  private readonly onRefused: (line: string) => void;

  constructor(code: string, onLine: (line: Line) => void, onRefused: (line: string) => void) {
    this.code = code;
    this.onLine = onLine;
    this.onRefused = onRefused;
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
    try {
      localStorage.setItem('party.name', name);
    } catch {
      // private browsing
    }
    this.send({ type: 'hello', key: phoneKey(), name });
  }

  do(action: Action): void {
    if (!this.send({ type: 'do', action })) this.onRefused('No signal. Hold on, it’s coming back.');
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
    old?.close(1000);
    const ws = new WebSocket(`${WORKER_URL.replace(/^http/, 'ws')}/party/${this.code}/live`);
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
      if (m.type === 'state') this.set({ at: 'in', view: m.view, skew: Date.now() - m.now, live: true });
      else if (m.type === 'stranger') this.set({ at: 'stranger', names: m.names, playing: m.playing, error: null });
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
