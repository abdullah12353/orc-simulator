// Everything that gets said in A Pint Too Farage that isn't part of a rule (./topics.ts has the promises, ./herald.ts the
// paper). Barry's the one out of Where's Barry? and his film (video/barry/script.mjs): sixty-three, dead proud, means
// every word of it. The joke's that he's certain. It's never on Susan, who's right.
import type { MiniId } from './mini.ts';

export type Speaker = 'barry' | 'skagrot' | 'krug' | 'mudgut' | 'snarlbottom' | 'grizzock' | 'vorgash' | 'nigel' | 'boris' | 'rishi';
/** `clip` is a recording that already exists, as folder/name under /audio. Without one, it's only on the screen. */
export interface Said {
  who: Speaker;
  line: string;
  clip?: string;
}
/** `said-` is one that was recorded for this game (voices/pint.json). The rest belong to the other two. */
const ours = (clip: string) => clip.startsWith('said-');
const barry = (line: string, clip: string): Said => ({ who: 'barry', line, clip: ours(clip) ? `pint/${clip}` : `barry/${clip}` });
const orc = (who: Speaker, line: string, clip: string): Said => ({ who, line, clip: ours(clip) ? `pint/${who}-${clip}` : `party/${who}-${clip}` });

/** How long he takes to say it, near enough, and so how long it's up for. */
export const sayingIt = ({ line }: Said): number => Math.max(3_600, 900 + line.length * 80);

export interface About {
  title: string;
  /** The whole of it, in one breath. */
  brief: string;
  how: readonly string[];
  twists: Readonly<Record<string, { name: string; line: string }>>;
}
export const GAMES: Readonly<Record<MiniId, About>> = {
  milk: {
    title: 'Milkshake Mayhem',
    brief: 'There are politicians in the pub. You’ve got milkshakes.',
    how: ['Tap or flick at them. It takes a moment to land.', 'Wait for Rishi’s umbrella and Boris’s door.', 'Not Barry. And never, ever Susan.', 'Three hits, and you can throw one at a mate.'],
    twists: {
      thick: { name: 'Extra thick', line: 'They’ve gone a bit solid. They take twice as long to land.' },
      resigning: { name: 'Nigel’s resigned', line: 'Again. So he’s everywhere.' },
    },
  },
  pour: {
    title: 'Pull Yourself Together',
    brief: 'Pull the best pints, and as many as you can.',
    how: ['Drag the pump down. Hard’s fast and frothy, soft’s slow and proper.', 'Fill to the lines, then serve it.', 'A good pint gets you a dirty trick.'],
    twists: {
      krug: { name: 'It’s Krúg’s round', line: 'He only wants the bubbles. All of them.' },
      leak: { name: 'There’s a hole', line: 'In every glass. Barry drilled them, for ventilation.' },
    },
  },
  spin: {
    title: 'Spin or Sink',
    brief: 'You’re a minister. Say something. It might even be true.',
    how: ['Pick the truth, some spin or a whopper. Whoppers pay best.', 'Then catch your mate out. The Herald’s had a leak.', 'Remember what you said. You’ll be asked.'],
    twists: { drunk: { name: 'Unreliable sources', line: 'Everybody who’s leaked anything has been in here since noon.' } },
  },
  harbour: {
    title: 'Taking Back Control',
    brief: 'You run the harbour. The rules make no sense. Obey them.',
    how: ['Swipe right to let it in, left to send it back.', 'The newest rule wins. Always.', 'Swipe up for the Rwanda scheme. It’ll be back.', 'Barry’s boat always gets in. First to spot it gets three.'],
    twists: {
      tide: { name: 'Emergency legislation', line: 'The rules are changing twice as fast. Nobody’s read them.' },
      botes: { name: 'Skagrot’s got a fleet', line: 'He says he’s Barry. All of him.' },
    },
  },
  hide: {
    title: 'Hide Barry!',
    brief: 'Susan’s outside. One of you’s got him, and the rest are looking.',
    how: ['Hiding: shove him next door when they get close. Shush him when he’s about to speak.', 'Looking: tap to open things. Listen for creaking.', 'You all get a go. Longest hidden wins, and finding him’s worth four seconds.'],
    twists: {
      nine: { name: 'He’s had nine', line: 'He can’t stop talking. God help whoever’s got him.' },
      grass: { name: 'Skagrot’s helping Susan', line: 'He knows exactly where Barry is. Half the time.' },
    },
  },
  roll: {
    title: 'The Sausage Roll Index',
    brief: 'Rishi’s put a sausage roll on the market. Sell it before the mini-budget.',
    how: ['The price goes up until it’s worth nothing.', 'Sell in time and the money’s yours.', 'If you’ve sold, panic the market on your mate.', 'Keep an eye on the lettuce.'],
    twists: {
      lettuce: { name: 'The lettuce is unwell', line: 'It’s drooping at everything. It’s had a hard year.' },
      boom: { name: 'A boom', line: 'It’s going up twice as fast. This always ends well.' },
    },
  },
  order: {
    title: 'Order! Order!',
    brief: 'Two orcs, one bar stool, and it’s gone to Parliament.',
    how: ['Shout IT’S and MINE, one after the other, as fast as you can.', 'When the Speaker says ORDER, shut up.', 'You’ve got a point of order. Use it when he’s mid-shout.'],
    twists: {
      points: { name: 'Three points of order', line: 'Each. It’s democracy.' },
      krug: { name: 'Krúg’s found his voice', line: 'He’s waited his whole life to shout that word.' },
    },
  },
};

/** What Barry says while everybody's reading the rules. */
export const BEFORE: Readonly<Record<MiniId, readonly Said[]>> = {
  milk: [barry('That’s not littering. That’s free speech, with a straw.', 'said-straw'), barry('I’ve met him, you know. Shook me hand. Never got it back.', 'said-hand'), barry('Mind me shirt. It’s me going-home shirt. Nine years I’ve been saving it.', 'said-shirt')],
  pour: [barry('Forty years I’ve been drinking pints. I could pull one asleep. I have.', 'said-asleep'), barry('It’s all in the wrist. And the elbow. And me doctor says the liver.', 'said-wrist'), barry('You can’t get that in Brussels!', 'brussels')],
  spin: [barry('I’d make a lovely minister. I’ve never told a lie, and that’s me first one.', 'said-minister'), barry('Never trust a politician. Trust me. I’ve got no idea.', 'said-trust'), barry('You should be in Parliament, my son!', 'cheer-6')],
  harbour: [barry('I had a boat. Beautiful, she was. I took back control of her and she sank.', 'said-sank'), barry('What we want’s less rules. And a rule that says so.', 'said-rule'), barry('Put it back in the cage!', 'cage')],
  hide: [barry('Is that Susan? I’m not here!', 'not-here'), barry('I’m not frightened of her. I’m just more comfortable in a barrel.', 'said-barrel'), barry('Has anybody got a hat I can live in?', 'wince-3')],
  roll: [barry('I put all me savings in a sausage roll once. Best nine minutes of me life.', 'said-savings'), barry('Economics is easy. You have a pound, and then you’ve got a pint.', 'said-economics'), barry('Look at the size of that sausage!', 'sausage')],
  order: [barry('That’s my stool, as it goes. But I respect the process.', 'said-stool'), barry('This is how we ran an empire. Shouting, and somebody else’s chair.', 'said-empire'), orc('krug', 'My mum could do better than that!', 'heckle-4')],
};

/** Somebody's won. `{who}`'s him. */
export const WON: readonly Said[] = [
  barry('Beautiful! Straight down the middle!', 'cheer-1'),
  barry('That’s why I love this place!', 'cheer-2'),
  barry('Pork scratchings for that orc!', 'cheer-3'),
  barry('Get in! I’ve never been so proud!', 'cheer-4'),
  barry('I taught {who} that. I taught him everything, and he’s forgotten most of it.', 'said-taught'),
  barry('That’s the greatest thing I’ve ever seen. I was facing the wrong way.', 'said-greatest'),
  barry('Ring the Palace. No, ring me mate Clive. He’ll know somebody at the Palace.', 'said-palace'),
  barry('{who}’s a genius. I’ve always said it. I said it about a dog once.', 'said-genius'),
  barry('That’s a victory for common sense! And for {who}, who hasn’t got any!', 'said-sense'),
];
/** Nobody has. He's thrilled anyway. */
export const DREW: readonly Said[] = [
  barry('Nobody won! That’s sovereignty, that is!', 'said-nobody'),
  barry('A draw! Last time this country had a draw, it had socks in it!', 'said-draw'),
  barry('No deal! No deal! Go on, then!', 'deal'),
];
/** It was a catastrophe, whoever won it. */
export const DREADFUL: readonly Said[] = [
  barry('That went exactly to plan. I’d show you the plan, but it was on that beer mat.', 'said-plan'),
  barry('This is Brussels, this is. They’ve got a man in here. He’s dressed as a fruit machine.', 'said-machine'),
  barry('Everything’s under control. That bit’s meant to be on fire.', 'said-fire'),
  barry('Everybody stay calm. Where’s the back door?', 'wince-4'),
  barry('It’s fine, I know the bloke!', 'bloke'),
];

/** Unsolicited wisdom. It interrupts, and it helps nobody. */
export const WISDOM: readonly Said[] = [
  barry('Best country in the world, this!', 'country'),
  barry('Lovely bit of heat off that!', 'heat'),
  barry('I can do that with two spoons!', 'spoons'),
  barry('Trousers are optional, lads!', 'trousers'),
  barry('Mind the crocodile!', 'crocodile'),
  barry('Stand back, lads! I’ve seen this done!', 'stand-back'),
  barry('Don’t lick it!', 'lick'),
  barry('I’ve been knighted!', 'knighted'),
  barry('Who’s had my egg?', 'egg'),
  barry('That’s not a hat, that’s a pie!', 'pie'),
  barry('I’ve won the meat raffle!', 'raffle'),
  barry('Who wants to see my scar?', 'scar'),
  barry('I’ll have what the ogre’s having!', 'ogre'),
  barry('Never wash a cup. That’s how you get foreign germs. Keep the British ones in.', 'said-germs'),
  barry('You know who didn’t have Wi-Fi? Nelson. And he was up a pole for two hundred years.', 'said-nelson'),
  barry('If you’re cold, put a flag on. If you’re still cold, it’s the wrong flag.', 'said-flag'),
  barry('Straight bananas? In MY day a banana had to earn its bend!', 'said-bend'),
  barry('I went abroad once. They’d moved it.', 'said-abroad'),
  barry('A man’s home is his castle. That’s why I’m in the pub.', 'said-castle'),
  barry('I don’t need a doctor. I’ve got a mate who’s watched one.', 'said-doctor'),
  barry('We won two world wars, and I’d have been at both if I’d been told.', 'said-wars'),
  barry('Three lions on me shirt! And a bit of egg! And I’m proud of the egg!', 'said-lions'),
  orc('krug', 'I’ve left the oven on, ain’t I. I ain’t even got an oven.', 'mutter-1'),
  orc('krug', 'Do I look clever? I’m doin’ me clever face.', 'mutter-2'),
  orc('mudgut', 'I could murder a badger.', 'mutter-4'),
  orc('mudgut', 'I’ve sat on somethin’. It were alive.', 'mutter-3'),
  orc('snarlbottom', 'Is this what poor people do all day?', 'mutter-2'),
  orc('snarlbottom', 'I’m surrounded by peasants, and one of them is moist.', 'mutter-3'),
  orc('grizzock', 'It’s freezin’ in here. Who’s payin’ for this draught?', 'mutter-2'),
  orc('grizzock', 'I want tae see the manager!', 'heckle-4'),
  orc('vorgash', 'I’ve lost a boot. And I’ve gained a chicken.', 'mutter-3'),
  orc('vorgash', 'I second that! What is it?', 'heckle-4'),
  orc('skagrot', 'Did you hear that? Somethin’s breathin’. Oh. It’s me.', 'mutter-1'),
  orc('skagrot', 'I fought a goose once, for charity. Goose won. Kept the money, an’ all.', 'banter-6'),
  orc('skagrot', 'He’s lyin’! Look at his ears!', 'heckle-2'),
  orc('skagrot', 'WHO’S HAD ME CRISPS? THIS MEANS WAR! …They’re in me hand. THE WAR’S STILL ON!', 'said-crisps'),
  orc('skagrot', 'I’ve ate somebody’s beer mat. Bit dry. Seven out of ten.', 'said-mat'),
  orc('skagrot', 'TREASON! …Dunno. Just felt like there was some.', 'said-treason'),
];

/** She's at the window. He goes to pieces, and then he's straight back to normal. */
export const PANIC: readonly Said[] = [barry('If that’s Susan, I’ve just left!', 'ring-2'), barry('I’m not here! I’ve never been here!', 'ring-3'), barry('Right. Somebody put a coat over me.', 'wince-6'), barry('Tell her I’m on me way! I’m always on me way!', 'ring-5'), barry('Nobody panic! Act natural! Not THAT natural!', 'ring-6')];
export const GONE: readonly Said[] = [barry('Has she gone? Same again, lads?', 'gone'), barry('As I was saying. Free man.', 'said-free'), barry('Never even noticed her. What? No, that’s condensation.', 'said-condensation')];

/** What everybody's called while Skagrot's Prime Minister. */
export const RENAMED: readonly string[] = ['Keith', 'Other Keith', 'Definitely Barry', 'The Accused', 'Turnip', 'Lord Crisps', 'Him', 'Not Him', 'Lady Keith'];

/** Barry's honours, at the end. They're each worth a pint, and nobody can appeal. */
export const HONOURS: Readonly<Record<string, { title: string; why: string }>> = {
  turnips: { title: 'Order of the Golden Turnip', why: 'for {n} off a goose' },
  'milk-barry': { title: 'The Laundry Medal', why: 'for getting Barry’s shirt {n}' },
  'milk-susan': { title: 'The Posthumous Cross', why: 'for hitting Susan and still being here' },
  'milk-umbrella': { title: 'Knight Commander of the Wet Fringe', why: 'for being hit by his own milkshake {n}' },
  'pour-spilled': { title: 'Companion of the Damp Carpet', why: 'for pouring the most beer on the floor' },
  'pour-awful': { title: 'The Brewer’s Tears', why: 'for {n} that shouldn’t have been legal' },
  'spin-honest': { title: 'The Honesty Prize', why: 'for telling the truth and being called a liar' },
  'spin-uturn': { title: 'Master of the U-Turn', why: 'for forgetting his own policy' },
  'harbour-rwanda': { title: 'Order of the Grounded Plane', why: 'for spending £{n} million on nothing' },
  'harbour-bote': { title: 'Freeman of the Wrong Boat', why: 'for letting Skagrot in {n}' },
  'harbour-sank': { title: 'The Barry Maritime Medal', why: 'for sending Barry’s boat back out to sea' },
  'hide-blurted': { title: 'Librarian of the Year', why: 'for letting Barry shout {n}' },
  'roll-held': { title: 'The Kamikwasi Cup', why: 'for holding on to the end {n}' },
  'order-thrown': { title: 'Father of the House', why: 'for being thrown out of it {n}' },
  caught: { title: 'The Fidget Spinner', why: 'for moving in front of Susan {n}' },
  last: { title: 'The Barry', why: 'for coming last and being proud of it' },
};
export const times = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
