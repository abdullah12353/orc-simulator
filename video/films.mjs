// The two films there are, and what each one's called on the way out. Moat's is the one you get if you don't say.
const FILMS = {
  moat: { id: 'Tutorial', sound: 'tutorial.wav', file: 'how-it-works', poster: 2.5 },
  barry: { id: 'Barry', sound: 'barry.wav', file: 'wheres-barry', poster: 1 },
};
/** Which film, going by the first thing after the command, and the rest of what was typed. */
export function pick([first, ...rest]) {
  return first in FILMS ? { film: FILMS[first], rest } : { film: FILMS.moat, rest: first === undefined ? [] : [first, ...rest] };
}
