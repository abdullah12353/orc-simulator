// The two films there are, and where each one goes, without the ending. Moat's is the one you get if you don't say.
const FILMS = {
  moat: { id: 'Tutorial', sound: 'tutorial.wav', poster: 2.5, to: 'apps/web/public/video/how-it-works' },
  // His photo's in it, he's a real man, and the web app's in a public repo. So it's the top of the checkout, where git
  // ignores it.
  barry: { id: 'Barry', sound: 'barry.wav', poster: 1, to: 'barry-film' },
};
/** Which film, going by the first thing after the command, and the rest of what was typed. */
export function pick([first, ...rest]) {
  return first in FILMS ? { film: FILMS[first], rest } : { film: FILMS.moat, rest: first === undefined ? [] : [first, ...rest] };
}
