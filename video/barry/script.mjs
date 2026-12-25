// The script of Barry's film (#92): what he says at each stop of his day, which bit of a recording that is, what's
// on the sign underneath, and what else you hear. audio.mjs turns it into the soundtrack and the timeline.
//
// The recordings are ElevenLabs masters in lines/ (model eleven_v4, one take each). They're the only thing here
// that cost anything, so change a line and that whole take has to be paid for again.
const BARRY = 'ga5RMF50FQgHO45flCJg';
const PROUD = '[raspy, dead proud, strong Cockney accent]';
const ROAR = '[roaring] BAAAAARRYYY! [pause] [shouting proudly] I’m Barry!';
export const TAKES = {
  'barry-1': { voice: BARRY, said: `${PROUD} Day in the life of a free man. [pause] Voted Leave. Never looked baaack. [pause] Me lads. Finest minds in the valley. [pause] Phone goes. It’s only Suuusan. [pause] Took back control. [pause] One o’ me lads ’as a quiet word. [pause] First one says where I am. Nice an’ believable. [pause] What ’e says is gospel. All night. [pause] Next one’s been listenin’. Course ’e ’as.` },
  'barry-2': { voice: BARRY, said: `${PROUD} Bit of advice first. Sixty-free years o’ wisdom. [pause] Works every time. [pause] Nobody grasses. Not in ’ere. [pause] Proper quiet little boozer. [pause] Not a peep out o’ me. [pause] Lad gets stuck? Say me name.` },
  'barry-3': { voice: BARRY, said: `${PROUD} Then it’s a vote. Never lost one. [pause] She’s not bovvered. [pause] She’s not cross. [pause] She’s not comin’. [pause] Closin’ time. Got our story straight. [pause] She gets in? Stand up an’ be counted. [pause] Owned up. Like a man. [pause] She gets ’er ’usband back. ’Appy days.` },
  krug: { voice: 'LtrS1mmXOYYyj3ps9tFN', said: `[bellowing] NEVER HEARD OF HIM! [pause] ${ROAR}` },
  skagrot: { voice: '0qC8I8r0yuV4C824ARx4', said: `[delighted, shouting] HIM! It was HIM! [pause] ${ROAR}` },
  grizzock: { voice: 'KLtxYHifbSess3Epp9Ed', said: ROAR },
  snarlbottom: { voice: 'ATlL1d0QHpBisAjA6y29', said: ROAR },
  mudgut: { voice: 'ubh3ZCo8XZQZL6NUdsJP', said: ROAR },
  vorgash: { voice: '3Nb7jFBewgxiEQxpftTB', said: ROAR },
};
/** Where each orc shouts his name, and where he says it’s him, in seconds into the take. */
export const NAME = { krug: [2.82, 4.12], skagrot: [2.2, 3.46], grizzock: [0.08, 1.84], snarlbottom: [0.18, 1.98], mudgut: [0.16, 1.8], vorgash: [0.12, 1.56] };
export const IS_BARRY = { krug: [4.57, 5.78], skagrot: [3.82, 4.98], grizzock: [2.58, 3.78], snarlbottom: [2.41, 3.95], mudgut: [2.31, 3.65], vorgash: [2.37, 3.75] };

const OUT = 'Barry went out for one. That was nine years ago.';
const RING = 'One of your phones rings. It’s his wife, Susan.';
const ADVICE = 'Barry gives you advice first. You’ve got to do it.';
const SHOUT = 'Barry shouts things, and she hears them.';
const NEARER = 'If she wouldn’t, she’s a step nearer.';
const ALL = 'If she gets in, you’re all Barry.';

/**
 * Every stop, in order.
 * - `says`: his line as it’s written on the picture, with a | wherever it breaks.
 * - `line`: the take it’s in, then each sentence’s start and end.
 * - `then`: what comes after the line: [sound, seconds after it finishes (or before), how loud, what turns up, from, to].
 *   A sound’s one of the game’s own clips, `lines/…`, or a crowd: `name` or `barry`.
 * - `under`: what’s going on meanwhile: [sound, seconds after the cut, how loud, to].
 * - `hold`: how long the picture’s left up once everybody’s finished, at least. Less than nothing, and the end of
 *   the noise is still going when the picture changes.
 */
export const STOPS = [
  { id: 'poster', says: 'Day in the life|of a free man.', rule: OUT, line: ['barry-1', [0.04, 2.45]], hold: 0 },
  { id: 'stool', says: 'Voted Leave.|Never looked back.', rule: OUT, line: ['barry-1', [2.8, 3.78], [3.94, 5.42]], hold: 0 },
  { id: 'lads', says: 'My lads. Finest minds|in the valley.', rule: 'You’re his mates. You’re all orcs.', line: ['barry-1', [5.76, 6.5], [6.6, 8.55]], hold: 0 },

  { id: 'phone', says: 'Phone goes.|It’s only Susan.', rule: RING, line: ['barry-1', [8.96, 9.8], [9.9, 11.55]], under: [['barry/ring', 0, 0.75]], hold: 0, lead: 0.4 },
  { id: 'curtain', says: 'Took back control.', rule: RING, line: ['barry-1', [11.83, 13.26]], then: [['barry/ring-3', -0.08, 1, 'shout']], hold: 0 },
  { id: 'quiet', says: 'One of my lads|has a quiet word.', rule: 'Pick it up and lie. Out loud.', line: ['barry-1', [13.68, 15.58]], then: [['lines/krug', -0.05, 1, 'shout', 0.03, 1.56]], hold: 0 },

  { id: 'covers', says: 'First one says where I am.|Nice and believable.', rule: 'The first one picks where he is.', line: ['barry-1', [15.92, 17.5], [17.66, 18.88]], hold: 0.05 },
  { id: 'gospel', says: 'What he says is gospel.|All night.', rule: 'Whatever you tell her is true all night.', line: ['barry-1', [19.12, 20.76], [20.92, 21.97]], hold: 0.45 },
  { id: 'listening', says: 'Next one’s been listening.|Course he has.', rule: 'She’ll ask the next one about it.', line: ['barry-1', [22.25, 23.64], [23.88, 24.9]], hold: 0.55 },

  { id: 'advice', says: 'Bit of advice first.|Sixty-three years of wisdom.', rule: ADVICE, line: ['barry-2', [0.02, 1.4], [1.55, 3.74]], hold: 0 },
  { id: 'shoe', says: 'Works every time.', rule: ADVICE, line: ['barry-2', [4.11, 5.37]], hold: 0.4 },
  { id: 'grassed', says: 'Nobody grasses.|Not in here.', rule: 'Forget, and two mates can catch you.', line: ['barry-2', [5.71, 7.08], [7.24, 8.06]], then: [['lines/skagrot', -0.12, 1, 'shout', 0, 1.86]], marks: { again: 0.64, caught: 1.15 }, hold: 0 },

  { id: 'boozer', says: 'Proper quiet|little boozer.', rule: 'Everybody else does the background noise.', line: ['barry-2', [8.44, 10.22]], then: [['party/goose', 0, 0.9, 'honk', 1.68, 2.17]], under: [['party/goose', 0.02, 0.35, 0.42], ['barry/creak', 0.5, 0.22, 1.5]], hold: 0.1 },
  { id: 'goat', says: 'Not a peep out of me.', rule: SHOUT, line: ['barry-2', [10.54, 11.87]], then: [['barry/goat', 0.05, 1, 'shout']], hold: 0 },
  { id: 'what', says: '', rule: SHOUT, atLeast: 1.35 },
  { id: 'roar', says: 'Lad gets stuck?|Say my name.', rule: 'Shout it to save a mate. One each a night.', line: ['barry-2', [12.24, 13.19], [13.35, 14.32]], then: [['name', 0, 1, 'shout']], hold: -0.3 },

  { id: 'vote', says: 'Then it’s a vote.|Never lost one.', rule: 'The rest of you vote. Would she buy that?', line: ['barry-3', [0.04, 1.15], [1.27, 2.44]], then: [['barry/buzzer', 0, 0.8, 'busted']], hold: 0 },
  { id: 'coat', says: 'She’s not bothered.', rule: NEARER, line: ['barry-3', [2.93, 4.03]], under: [['barry/zip', 0.35, 0.6]], hold: 0.25 },
  { id: 'car', says: 'She’s not cross.', rule: NEARER, line: ['barry-3', [4.4, 5.41]], under: [['barry/engine', 0, 0.55, 2.1]], hold: 0.25 },
  { id: 'park', says: 'She’s not coming.', rule: NEARER, line: ['barry-3', [5.81, 6.85]], under: [['barry/gravel', 0, 0.55, 1.75]], then: [['barry/brake', -0.1, 0.6]], hold: -0.45 },
  { id: 'knock', says: '', rule: NEARER, under: [['barry/knock', 0.12, 1, 2]], marks: { one: 0.12, two: 0.4, three: 0.72 }, atLeast: 1.3 },

  { id: 'story', says: 'Closing time.|Got our story straight.', rule: 'At closing time, tell her the whole story again.', line: ['barry-3', [7.26, 8.19], [8.4, 9.92]], then: [['party/groan', 0.15, 0.7, 'wrong', 0.28, 1.1]], hold: -0.15 },
  { id: 'barrys', says: 'She gets in?|Stand up and be counted.', rule: ALL, line: ['barry-3', [10.2, 11], [11.12, 13.01]], then: [['barry', 0, 1, 'shout']], hold: -0.3 },
  { id: 'coats', says: 'Owned up. Like a man.', rule: ALL, line: ['barry-3', [13.3, 14.01], [14.12, 15.31]], hold: 0.1 },
  { id: 'home', says: 'She gets her husband back.|Happy days.', rule: 'The best Barry goes home with her.', line: ['barry-3', [15.62, 17.01], [17.2, 18.28]], under: [['barry/drive-off', 0.1, 0.5, 3.2]], hold: 0 },
  { id: 'plate', says: 'Has she gone?|Same again, lads?', then: [['barry/gone', 0.12, 1]], hold: 1.6 },
];

/** The strut: from the cut to one stop until the cut to another. It stops dead, because that’s Susan. */
export const STRUT = [
  { from: 'poster', to: 'phone' },
  { from: 'curtain', to: 'what' },
  // One of them stops playing for every step she takes.
  { from: 'roar', to: 'knock', gone: { coat: 'w', car: 'b', park: 'c' } },
  { from: 'story' },
];

/** The buttons underneath it. What’s before the first is just the way in. */
export const PARTS = [
  { label: 'The phone', from: 'phone' },
  { label: 'The story', from: 'covers' },
  { label: 'His advice', from: 'advice' },
  { label: 'Trouble', from: 'boozer' },
  { label: 'The vote', from: 'vote' },
  { label: 'Closing time', from: 'story' },
];
