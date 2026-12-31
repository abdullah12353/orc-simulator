import type { Game } from './which-game.ts';

// The games that are shut while they're put right (#104). They're off the front door, its box won't look for their codes,
// and on the real site their own pages only say they're shut. `npm run barry` still plays them at /party and /barry, so
// they can be mended and tried. To open one again, take it off this list, and give games.html a picture with its poster
// on: games-card.jpg has them both.
export const SHUT: readonly Game[] = ['party', 'barry'];

export const isShut = (game: Game): boolean => SHUT.includes(game);
