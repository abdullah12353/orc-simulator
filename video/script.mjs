// The tutorial's script (#83): what's said, when, and how each recording's cut. audio.mjs turns it into the
// soundtrack and src/timeline.json, which the pictures and the section buttons both follow.
//
// The announcer's lines are ElevenLabs masters in lines/ (model eleven_v4, voice R2Id6iRwl48KDMZLK3c3, one take
// each). `words` are the times ElevenLabs gave, in seconds. `keep` is what's left once the long pauses are cut.
const w = (text, ...times) => text.split(' ').map((word, i) => ({ word, at: times[i] }));

export const TEMPO = 1.09;

export const LINES = {
  lot: {
    said: 'We have left the valley. [pause] Nobody knows why. [pause] You lot are in charge.',
    keep: [[0, 1.56], [2.16, 3.85], [4.35, 6.03]],
    words: w('We have left the valley. Nobody knows why. You lot are in charge.', 0, 0.24, 0.4, 0.76, 0.88, 2.52, 2.8, 3.12, 4.56, 4.84, 5, 5.12, 5.28),
    screens: [5, 8, 13],
  },
  goose: {
    said: 'Most of you are orcs. You win together. [pause] But one might be a goose, and he wants disasters.',
    keep: [[0, 3.65], [4.4, 8.5]],
    words: w('Most of you are orcs. You win together. But one might be a goose, and he wants disasters.', 0, 0.4, 0.56, 0.8, 1.12, 2.16, 2.4, 2.8, 4.64, 4.88, 5.2, 5.52, 5.68, 5.84, 6.64, 6.8, 7.04, 7.36),
    screens: [5, 8, 14, 18],
  },
  crisis: {
    said: 'Argue about it, as your orc. Do what your phone whispers.',
    keep: [[0, 5.25]],
    words: w('Argue about it, as your orc. Do what your phone whispers.', 0, 0.48, 0.88, 1.44, 1.68, 2, 2.96, 3.28, 3.52, 3.84, 4.32),
    screens: [6, 11],
  },
  chair: {
    said: 'One of you is Chair, and picks who to send. Each one secretly helps, or wrecks it. [pause] One wrecker ruins it, and nobody knows who.',
    keep: [[0, 3.35], [3.6, 7.2], [8.1, 11.96]],
    words: w(
      'One of you is Chair, and picks who to send. Each one secretly helps, or wrecks it. One wrecker ruins it, and nobody knows who.',
      0, 0.28, 0.4, 0.64, 0.88, 1.6, 1.84, 2.32, 2.56, 2.72, 3.76, 4.08, 4.56, 5.2, 6.08, 6.4, 6.8, 8.4, 8.64, 9.2, 9.68, 10.24, 10.48, 10.96, 11.48,
    ),
    screens: [5, 10, 17, 21, 25],
  },
  law: {
    said: 'Between crises, you pass a law. [pause] Catch your mates breaking it, and snitch.',
    keep: [[0, 3], [3.75, 6.8]],
    words: w('Between crises, you pass a law. Catch your mates breaking it, and snitch.', 0, 0.56, 1.68, 2, 2.24, 2.4, 4.08, 4.32, 4.48, 4.88, 5.36, 5.84, 6.08),
    screens: [6, 13],
  },
  moat: {
    said: 'Last, vote a mate into the moat. Pick the goose, and the orcs win. [pause] Pick wrong, and you have drowned a friend.',
    keep: [[0, 5.95], [6.5, 9.64]],
    words: w('Last, vote a mate into the moat. Pick the goose, and the orcs win. Pick wrong, and you have drowned a friend.', 0, 0.96, 1.4, 1.52, 2, 2.32, 2.48, 3.36, 3.6, 3.76, 4.48, 4.6, 4.8, 5.28, 6.83, 6.96, 7.76, 7.92, 8.08, 8.24, 8.72, 9.08),
    screens: [7, 14, 22],
  },
};

/** The sections, in order. The first has no button: it's the overture. */
export const PARTS = [
  { id: 'flag', label: 'The flag' },
  { id: 'lot', label: 'You lot' },
  { id: 'goose', label: 'The goose' },
  { id: 'crisis', label: 'The crisis' },
  { id: 'chair', label: 'The Chair' },
  { id: 'law', label: 'The law' },
  { id: 'moat', label: 'The moat' },
];
