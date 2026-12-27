// How long you get for your go (#95). The rules don't know what time it is, so the room winds the clock after every move
// and says when it's run out.
import type { State } from './game.ts';
import { showing } from './orcs.ts';

/** From when everybody's seen the last thing that happened. */
export const GO_MS = 30_000;
/** A tap right at the end still has to get here. */
export const GRACE_MS = 700;

/** An orc has his go in his own time, and nobody's hurried if every phone's asleep. */
const timed = (s: State): boolean => s.phase === 'turn' && !s.players.find((p) => p.id === s.seats[s.turn])?.standIn && s.players.some((p) => !p.standIn && !p.away);

/** The state with its clock set for whoever's go it is. Nothing but the next go starts it again, so nobody can buy time. */
export function wind(s: State, now: number): State {
  if (!timed(s)) return s.clock ? { ...s, clock: null } : s;
  return s.clock?.at === s.at ? s : { ...s, clock: { at: s.at, ends: now + showing(s) + GO_MS } };
}

/** How long until his go's taken for him, from now. Null if nobody's being timed. */
export const clockWait = (s: State, now: number): number | null => (s.clock && timed(s) ? Math.max(0, s.clock.ends + GRACE_MS - now) : null);
