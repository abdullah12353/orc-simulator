// What's going on behind Who's Got the Goose? (#95): somewhere different every round, and somebody in the next room
// scratching himself. All of it's game one's clips, played quietly on the speaker's phone.
import type { View } from '@orc/goose';

export interface Place {
  clip: string;
  loud: number;
}
const DUNGEON: Place = { clip: 'growls-loop', loud: 0.5 };
const MOAT: Place = { clip: 'moat-loop', loud: 0.6 };
const HALL: Place = { clip: 'hall-loop', loud: 0.28 };
const MAGGOTS: Place = { clip: 'maggots-loop', loud: 0.45 };
const ROUNDS = [DUNGEON, MOAT, HALL, MAGGOTS];

/** Where they are. A round's all in one place, and the next one's somewhere else. */
export function placeFor({ phase, round }: Pick<View, 'phase' | 'round'>): Place {
  if (phase === 'lobby') return HALL;
  // Somebody's about to go in it.
  if (phase === 'over') return MOAT;
  return ROUNDS[(Math.max(1, round) - 1) % ROUNDS.length]!;
}

/**
 * Heard through a wall, now and then. Never a honk or a burp, nor anything you could take for one: those are
 * clues. Nor the bang, which is somebody running out of time. */
export const ODDS_AND_ENDS = ['snore', 'chew', 'scratch', 'grunt', 'growl', 'crash', 'splash', 'spit'] as const;

/** How long till the next one. The first comes sooner, or a quick go would never hear one. */
export const gap = (roll: number, first: boolean): number => (first ? 5_000 + roll * 4_000 : 7_000 + roll * 7_000);

/** The whole lot in a new order, not starting with the one that's just been. */
export function shuffled(roll: () => number, last?: string): string[] {
  const all: string[] = [...ODDS_AND_ENDS];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1));
    [all[i], all[j]] = [all[j]!, all[i]!];
  }
  if (all[0] === last) all.push(all.shift()!);
  return all;
}
