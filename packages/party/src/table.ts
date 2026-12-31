// What the party games' tables have in common: who's sat at one, whose phone it is, and the dice. Every game's rules are
// one plain state and one function that moves it, so these all take the state and change it.
import { content } from '@orc/content';
import { FIRST_CAST } from './banks.ts';

export type PlayerId = string;
export const NOBODY = 'nobody';
export const MAX_NAME = 14;

export interface Sat {
  id: PlayerId;
  /** The phone's secret, so it can come back. Never in a view. */
  key: string;
  name: string;
  away: boolean;
  orc: string;
}
/** Where everybody is, which decides whose phone does the voices. */
export const WHERES = ['here', 'call', 'apart'] as const;
export type Where = (typeof WHERES)[number];

/** An action the rules don't allow, with the line to show him. */
export class Refused extends Error {}
export function refuse(line: string): never {
  throw new Refused(line);
}

export const orcName = (orc: string): string => content.cast.find((c) => c.id === orc)?.name ?? '';
/** "Krúg and Vrakk", "Krúg, Vrakk and Brogg". */
export const list = (names: readonly string[]): string => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)!}`);
/** A name fit to print: no control characters, single spaces, at most MAX_NAME. */
export const cleanName = (name: string): string => [...name.replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, MAX_NAME).join('').trim();

interface Table<P extends Sat> {
  rng: number;
  players: P[];
  nextId: number;
}
export const playerByKey = <P extends Sat>(s: { players: P[] }, key: string): P | undefined => s.players.find((p) => p.key === key);
/** The first one whose phone's on. */
export const host = (s: { players: Sat[] }): PlayerId | null => (s.players.find((p) => !p.away) ?? s.players[0])?.id ?? null;

/** One mulberry32 stream, kept in the state. */
export function random(s: { rng: number }): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const pick = <T>(s: { rng: number }, items: readonly T[]): T => items[Math.floor(random(s) * items.length)]!;
export function shuffle<T>(s: { rng: number }, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random(s) * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
/** One this room hasn't had. When they've all been had, it starts again. */
export function fresh<T>(s: { rng: number; used: string[] }, items: readonly T[], id: (item: T) => string): T {
  let left = items.filter((x) => !s.used.includes(id(x)));
  if (left.length === 0) {
    const all = new Set(items.map(id));
    s.used = s.used.filter((x) => !all.has(x));
    left = [...items];
  }
  const got = pick(s, left);
  s.used.push(id(got));
  return got;
}

/** Sits him down with a name of his own and an orc of his own. The ones with a voice go first. */
export function sit<P extends Sat>(s: Table<P>, key: unknown, name: unknown, most: number, rest: Omit<P, keyof Sat>): void {
  if (typeof key !== 'string' || playerByKey(s, key)) return;
  if (s.players.length >= most) refuse(`That’s ${most} already. It’s a small table.`);
  const called = cleanName(String(name ?? '')) || refuse('You need a name.');
  if (s.players.some((p) => p.name.toLowerCase() === called.toLowerCase())) refuse(`There’s already a ${called}. Be someone else.`);
  const spare = (orcs: readonly string[]) => orcs.filter((orc) => !s.players.some((p) => p.orc === orc));
  const voiced = spare(FIRST_CAST);
  const orc = pick(s, voiced.length > 0 ? voiced : spare(content.cast.map((c) => c.id)));
  s.players.push({ id: `p${s.nextId}`, key, name: called, away: false, orc, ...rest } as P);
  s.nextId++;
}
