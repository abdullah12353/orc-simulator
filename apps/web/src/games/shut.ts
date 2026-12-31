import type { Game } from './which-game.ts';

// The games that are shut while they're put right (#104), and just now there aren't any. One that's on here is off the
// front door, its box won't look for its codes, and on the real site its own page only says it's shut. `npm run barry`
// still plays it, so it can be mended and tried. games-card-four.jpg, in games.html, has all four posters on it.
export const SHUT: readonly Game[] = [];

export const isShut = (game: Game): boolean => SHUT.includes(game);
