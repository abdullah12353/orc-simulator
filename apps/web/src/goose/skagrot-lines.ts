// When Skagrot has something to say in Who's Got the Goose? (#95), and what. He was asked for by name. Half of them are
// game one's, the banter's his own, and none of it's about anything that's happened, so nobody can take one for a clue.

export interface Line {
  clip: string;
  /** For anybody with the sound off, which is everybody but the speaker. A bar's where a long one's cut into bits. */
  words: string;
}
const MUTTERS: Line[] = [
  { clip: 'skagrot-mutter-1', words: 'Did you hear that? Somethin’s breathin’. Oh. It’s me.' },
  { clip: 'skagrot-mutter-2', words: 'There’s one outside. A goose. It’s got a notebook.' },
  { clip: 'skagrot-mutter-3', words: 'I’ve not slept. You’d not sleep either if you’d seen it.' },
  { clip: 'skagrot-mutter-4', words: 'Don’t look now. I SAID don’t look!' },
  { clip: 'skagrot-mutter-5', words: 'Never turn your back on a pond, lad. Never.' },
  { clip: 'skagrot-banter-1', words: 'I’m not sayin’ it’s you, lad. | I’m sayin’ your face is sayin’ it.' },
  { clip: 'skagrot-banter-2', words: 'Look at yous. | Grown orcs, starin’ at each other over a goose.' },
  { clip: 'skagrot-banter-3', words: 'Whoever’s got it, just say. | I won’t be angry. I’ll be in the shed.' },
  { clip: 'skagrot-banter-4', words: 'I’ve seen better poker faces on a boiled egg, lad!' },
  { clip: 'skagrot-banter-5', words: 'Me nan got took by a goose. | Well. To bingo. But a goose was drivin’.' },
  { clip: 'skagrot-banter-6', words: 'I fought a goose once, for charity. | Goose won. Kept the money, an’ all.' },
  { clip: 'skagrot-smug-2', words: 'I’d say sorry, lad. | But I’ve seen me reflection, and I’m not.' },
  { clip: 'skagrot-smug-3', words: 'Is that your thinkin’ face? | Put it away. You’re scarin’ the turnips.' },
  { clip: 'skagrot-heckle-3', words: 'You’re havin’ a laugh, lad!' },
];
/** Only once it's all come out and somebody's lost. In the middle of a round, they'd sound like a clue. */
const GLOATS: Line[] = [
  { clip: 'skagrot-smug-1', words: 'Aww. Did the big lad get honked at? | Go ’ed, have a little sulk.' },
  { clip: 'skagrot-smug-4', words: 'Ooh, he’s gone all quiet. | Somebody fetch him a blanket.' },
];
/** A quarter of a minute each, so only while everybody's waiting for the last one to turn up. */
const RANTS: Line[] = [
  {
    clip: 'skagrot-rant-1',
    words:
      'So I’m in the woods, yeah, and I see this light. | And I hear a voice, dead quiet, and it goes: bread. | Just that. Bread. | So I dropped me sandwich and I legged it. | Next mornin’? Sandwich was gone. | And there was a feather.',
  },
  {
    clip: 'skagrot-rant-2',
    words:
      'Think about it, lad. Who’s always at the moat? Geese. | Who wanted us to keep the moat? Geese. | Who’s never paid for anythin’, ever? GEESE! | It’s all connected! | I’ve got a map! | I’ve lost the map.',
  },
];
export const LINES: Line[] = [...RANTS, ...GLOATS, ...MUTTERS];

/** How often he pipes up when a part of the game goes quiet, and how long it has to have been quiet for. */
const WHEN: Partial<Record<string, { often: number; after: number }>> = {
  lobby: { often: 0.6, after: 12_000 },
  // Soon enough to be done before anybody's running out of time.
  turn: { often: 0.5, after: 5_000 },
  told: { often: 0.5, after: 11_000 },
};

/** 0 to 1, and the same on every phone for the same thing. */
function dice(of: string): number {
  let h = 2166136261;
  for (let i = 0; i < of.length; i++) h = Math.imul(h ^ of.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** The bits of a line, and how far through the clip each one starts, from 0 to 1. */
export function bits(words: string): { text: string; from: number }[] {
  const all = words.split(' | ');
  const long = all.join('').length;
  let sofar = 0;
  return all.map((text) => {
    const from = sofar / long;
    sofar += text.length;
    return { text, from };
  });
}

/** What he'd say if the room `code` stayed as it is at `at`: every phone gets the same answer without asking. */
export function skagrotSays(code: string, at: number, phase: string, round = 1): (Line & { after: number }) | null {
  const when = WHEN[phase];
  if (!when || dice(`${code}${at}?`) >= when.often) return null;
  // Round the lot of them in a shuffled order, so it's never the same one twice running.
  const shuffled = (lines: Line[]) => lines.map((line) => ({ line, by: dice(code + line.clip) })).sort((a, b) => a.by - b.by).map((x) => x.line);
  const mutters = shuffled(MUTTERS);
  const after = when.after + Math.floor(dice(`${code}${at}!`) * 6_000);
  // One each for the first two reveals, and then back to muttering, from the other end of the list to the rounds.
  if (phase === 'told') {
    const order = [...shuffled(GLOATS), ...mutters.reverse()];
    return { ...order[(round - 1) % order.length]!, after };
  }
  // The first one of the game's saved for it.
  const order = phase === 'lobby' ? shuffled([...RANTS, ...mutters.slice(1)]) : mutters;
  let before = 0;
  for (let i = 0; i < at; i++) if (dice(`${code}${i}?`) < when.often) before++;
  return { ...order[before % order.length]!, after };
}
