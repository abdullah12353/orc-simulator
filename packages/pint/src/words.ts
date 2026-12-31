// Everything that gets said in A Pint Too Farage (./herald.ts has the paper). Barry's the one out of Where's Barry? and his
// film (video/barry/script.mjs): sixty-three, dead proud, means every word of it. The joke's that he's certain. It's never
// on Susan, who's right. Nearly all of it's out loud, because nobody reads anything in a pub.
import type { MiniId } from './mini.ts';

export type Speaker = 'barry' | 'skagrot' | 'krug' | 'mudgut' | 'snarlbottom' | 'grizzock' | 'vorgash';
/** `clip` is the recording, as folder/name under /audio. */
export interface Said {
  who: Speaker;
  line: string;
  clip: string;
}
/** `said-` is one that was recorded for this game (voices/pint.json). The rest belong to the other two. */
const ours = (clip: string) => clip.startsWith('said-');
const barry = (line: string, clip: string): Said => ({ who: 'barry', line, clip: ours(clip) ? `pint/${clip}` : `barry/${clip}` });
const orc = (who: Speaker, line: string, clip: string): Said => ({ who, line, clip: ours(clip) ? `pint/${who}-${clip}` : `party/${who}-${clip}` });

/** How long he takes to say it, near enough, and so how long it's up for. */
export const sayingIt = ({ line }: Said): number => Math.max(2_100, 1_100 + line.length * 80);

/** One thing to do, and one thing to mind. If it won't go in a line each, it's too complicated. */
export interface About {
  title: string;
  does: string;
  but: string;
}
export const GAMES: Readonly<Record<MiniId, About>> = {
  milk: { title: 'Milkshake Mayhem', does: 'Tap the politicians', but: 'Not Susan' },
  drink: { title: 'Down in One', does: 'Hold to drink', but: 'Let go when Susan looks' },
  find: { title: 'Find Barry', does: 'Find Barry', but: 'He can’t shut up' },
  order: { title: 'Order! Order!', does: 'Tap like mad', but: 'Stop when he shouts ORDER' },
};

/** What to do, shouted at you by a man who isn't doing it. `again` is the second time round, when he's had a few. */
export const CALLS: Readonly<Record<MiniId, { first: readonly Said[]; again: readonly Said[] }>> = {
  milk: {
    first: [barry('Politicians! In MY pub! Get ’em! Not Susan!', 'said-call-milk'), barry('Milkshakes out, lads! Hit the politicians! Do NOT hit Susan!', 'said-call-shakes')],
    again: [barry('Same again! There’s two of everybody now! Hit both!', 'said-again-both'), barry('They’re back! They’re always back! Get ’em again!', 'said-again-back')],
  },
  drink: {
    first: [barry('Get it down you! If Susan looks, let go!', 'said-call-down'), barry('Drink! Drink! Drink! Not when she’s LOOKING!', 'said-call-drink')],
    again: [barry('Same again! Faster! I can’t feel me chin!', 'said-again-chin'), barry('Another one! Quick! Before I remember where I live!', 'said-again-live')],
  },
  find: {
    first: [barry('I’m hiding! Come and find me! Don’t tell me where I am!', 'said-call-hiding'), barry('Find me! You’ll never do it! I’m silent as a cat!', 'said-call-cat')],
    again: [barry('I’ve hid again! I’ve forgot where! Somebody find me!', 'said-again-hid'), barry('Find me again! Quick! I think I’m in a drawer!', 'said-again-drawer')],
  },
  order: {
    first: [barry('Shout for your stool! And when I say ORDER, shut up!', 'said-call-stool'), barry('Tap like you mean it! When I say ORDER, stop!', 'said-call-tap')],
    again: [barry('Same again, but louder! I’ve lost me notes, and me trousers!', 'said-again-louder'), barry('Round two! I’ve been Speaker ten minutes, and I’m mad with power!', 'said-again-power')],
  },
};

/** What he shouts when you've got to stop. */
export const ORDERS: readonly Said[] = [barry('ORDER!', 'said-order'), barry('ORDEEEEER!', 'said-order-long'), barry('ORDER! ORDER!', 'said-order-twice'), barry('OI! ORDER!', 'said-order-oi')];
/** And when you haven't. */
export const NEARLY: readonly Said[] = [
  barry('BORDER! We need one! Round me chips!', 'said-border'),
  barry('HOARDER! Look at his shed!', 'said-hoarder'),
  barry('LAWNMOWER! Sorry. Thinking out loud!', 'said-lawnmower'),
  barry('WARDER! Let me out!', 'said-warder'),
  barry('DAUGHTER! I haven’t got one! Just checking!', 'said-daughter'),
  barry('WARDROBE! No. What’s the word?', 'said-wardrobe'),
];

/** What Barry comes out with when he's supposed to be hiding. Anything else he thinks of will do as well. */
export const HIDING: readonly Said[] = [
  barry('There’s nobody in here!', 'said-hide-nobody'),
  barry('Don’t look in here! I’m a coat!', 'said-hide-coat'),
  barry('It’s not half dark in here!', 'said-hide-dark'),
  barry('I’ll give you a clue! I’m in this one!', 'said-hide-clue'),
  barry('Ooh, I’ve found a sandwich!', 'said-hide-sandwich'),
  barry('I’m not here! I’ve never been here!', 'ring-3'),
  barry('Is that Susan? I’m not here!', 'not-here'),
  barry('Has anybody got a hat I can live in?', 'wince-3'),
];
/** Skagrot's hiding in one of the others, and he's helping. */
export const NOT_HIM: readonly Said[] = [orc('skagrot', 'I’M BARRY, ME! I LOVE PIES AND ENGLAND!', 'said-barry-pies'), orc('skagrot', 'IT’S ME, BARRY! I’VE GOT A WIFE AND EVERYTHING!', 'said-barry-wife'), orc('skagrot', 'BARRY HERE! DEFINITELY NOT A ORC!', 'said-barry-orc')];

/** What gets shouted about what you've just done. */
export type Cue = 'hit' | 'susan' | 'shirt' | 'looking' | 'fake' | 'caught' | 'done' | 'cold' | 'occupied' | 'found' | 'thrown' | 'hurry';
export const REACT: Readonly<Record<Cue, readonly Said[]>> = {
  // A politician's had it.
  hit: [
    barry('Right in the manifesto!', 'said-hit-manifesto'),
    barry('That’s banana, that is!', 'said-hit-banana'),
    barry('Get him again! He likes it!', 'said-hit-again'),
    barry('That’s gone straight up the polls!', 'said-hit-polls'),
    orc('skagrot', 'HE’S MOIST! WE’VE MADE HIM MOIST!', 'said-moist'),
    barry('That’s not littering. That’s free speech, with a straw.', 'said-straw'),
    barry('I’ve met him, you know. Shook me hand. Never got it back.', 'said-hand'),
  ],
  // Oh no.
  susan: [barry('That was SUSAN! We’re dead! We’re all dead!', 'said-susan-dead'), barry('Not the coat! She’s only just had that coat cleaned!', 'said-susan-coat'), barry('Everybody stay calm. Where’s the back door?', 'wince-4')],
  // He was only stood there.
  shirt: [barry('OI! That’s ME!', 'said-shirt-me'), barry('Ooh. Is that vanilla?', 'said-shirt-vanilla'), barry('Mind me shirt. It’s me going-home shirt. Nine years I’ve been saving it.', 'said-shirt')],
  // She's at the window.
  looking: [barry('If that’s Susan, I’ve just left!', 'ring-2'), barry('Right. Somebody put a coat over me.', 'wince-6'), barry('Tell her I’m on me way! I’m always on me way!', 'ring-5'), barry('Nobody panic! Act natural! Not THAT natural!', 'ring-6')],
  // It isn't her at all.
  fake: [barry('That’s not Susan! Keep drinking!', 'said-fake-keep'), barry('False alarm! It’s only me reflection!', 'said-fake-reflection')],
  // She saw you.
  caught: [barry('She SAW you! Act like a plant!', 'said-caught-plant'), barry('Put it down! She can hear swallowing!', 'said-caught-swallow'), orc('skagrot', 'HE’S BEEN SEEN! EAT THE GLASS!', 'said-glass'), barry('Has she gone? Same again, lads?', 'gone')],
  done: [barry('DOWN IN ONE! Somebody ring the King!', 'said-done-king'), barry('Not a drop left! I’m welling up!', 'said-done-drop')],
  // Not in there.
  cold: [barry('Cold! Freezing! You’re in Norway, mate!', 'said-cold-norway'), barry('Not in there! That’s me other trousers!', 'said-cold-trousers'), orc('skagrot', 'He’s lyin’! Look at his ears!', 'heckle-2')],
  // Skagrot's in there.
  occupied: [orc('skagrot', 'OCCUPIED!', 'said-occupied'), orc('skagrot', 'SHUT THE DOOR! I’M BEING BARRY!', 'said-being')],
  found: [barry('You found me! How’d you know? Was it the shouting?', 'said-found-shouting'), barry('Betrayed! By me own knees!', 'said-found-knees'), barry('As I was saying. Free man.', 'said-free')],
  thrown: [barry('You’re barred! From DEMOCRACY!', 'said-thrown-barred'), barry('Get out! And take your vowels with you!', 'said-thrown-vowels'), orc('skagrot', 'IT’S MY STOOL! I LICKED IT!', 'said-licked')],
  hurry: [barry('Hurry up! I’ve got a pie in!', 'said-hurry-pie'), barry('Five seconds! I can’t count, but it’s about five!', 'said-hurry-five')],
};

/** What gets shouted when something goes wrong with the pub (./nonsense.ts). */
export const MISHAPS = {
  wall: orc('skagrot', 'I DIDN’T SEE THE DOOR! I SAW THE WALL!', 'said-wall'),
  dark: orc('skagrot', 'I’VE BEAT THE FRUIT MACHINE! WHO TURNED ME OFF?', 'said-dark'),
  pm: orc('skagrot', 'I’M PRIME MINISTER NOW! YOU’RE ALL CALLED KEITH!', 'said-keith'),
  door: barry('He’s stuck in the revolving door! Leave him! He’s happy!', 'said-revolving'),
  geese: barry('Who let the geese in? Get them a drink!', 'said-geese'),
  clock: barry('Krúg’s eaten the clock! It’s no o’clock!', 'said-clock'),
} as const satisfies Record<string, Said>;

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
  orc('skagrot', 'HE CHEATED! I SAW HIM BEING GOOD AT IT!', 'said-cheated'),
  orc('skagrot', 'I COULD’VE WON THAT! I WAS EATING!', 'said-eating'),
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

/** Unsolicited wisdom. It helps nobody. He comes out with it when it's quiet, when he's hiding, and whenever he's tapped. */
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
  orc('skagrot', 'WHO’S HAD ME CRISPS? THIS MEANS WAR! …They’re in me hand. THE WAR’S STILL ON!', 'said-crisps'),
  orc('skagrot', 'I’ve ate somebody’s beer mat. Bit dry. Seven out of ten.', 'said-mat'),
  orc('skagrot', 'TREASON! …Dunno. Just felt like there was some.', 'said-treason'),
  barry('Forty years I’ve been drinking pints. I could pull one asleep. I have.', 'said-asleep'),
  barry('It’s all in the wrist. And the elbow. And me doctor says the liver.', 'said-wrist'),
  barry('You can’t get that in Brussels!', 'brussels'),
  barry('I’d make a lovely minister. I’ve never told a lie, and that’s me first one.', 'said-minister'),
  barry('Never trust a politician. Trust me. I’ve got no idea.', 'said-trust'),
  barry('You should be in Parliament, my son!', 'cheer-6'),
  barry('I had a boat. Beautiful, she was. I took back control of her and she sank.', 'said-sank'),
  barry('What we want’s less rules. And a rule that says so.', 'said-rule'),
  barry('Put it back in the cage!', 'cage'),
  barry('I’m not frightened of her. I’m just more comfortable in a barrel.', 'said-barrel'),
  barry('I put all me savings in a sausage roll once. Best nine minutes of me life.', 'said-savings'),
  barry('Economics is easy. You have a pound, and then you’ve got a pint.', 'said-economics'),
  barry('Look at the size of that sausage!', 'sausage'),
  barry('That’s my stool, as it goes. But I respect the process.', 'said-stool'),
  barry('This is how we ran an empire. Shouting, and somebody else’s chair.', 'said-empire'),
  barry('Never even noticed her. What? No, that’s condensation.', 'said-condensation'),
  orc('krug', 'My mum could do better than that!', 'heckle-4'),
];

/** What everybody's called while Skagrot's Prime Minister. */
export const RENAMED: readonly string[] = ['Keith', 'Other Keith', 'Definitely Barry', 'The Accused', 'Turnip', 'Lord Crisps', 'Him', 'Not Him', 'Lady Keith'];

/** Barry's honours, at the end. They're each worth a pint, and nobody can appeal. */
export const HONOURS: Readonly<Record<string, { title: string; why: string }>> = {
  'milk-susan': { title: 'The Posthumous Cross', why: 'for hitting Susan {n} and still being here' },
  'milk-barry': { title: 'The Laundry Medal', why: 'for getting Barry’s shirt {n}' },
  'milk-missed': { title: 'Defender of the Wall', why: 'for milkshaking a wall {n}' },
  'drink-caught': { title: 'The Potted Plant', why: 'for being seen by Susan {n}' },
  'find-wrong': { title: 'Order of the Wrong Fridge', why: 'for opening the wrong thing {n}' },
  'find-skagrot': { title: 'The Close Enough Medal', why: 'for thinking Skagrot was Barry {n}' },
  'order-thrown': { title: 'Father of the House', why: 'for being thrown out of it {n}' },
  last: { title: 'The Barry', why: 'for coming last and being proud of it' },
};
export const times = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

// ---- the players' own orcs, between rounds

/** Rubbing it in, making excuses, or telling somebody else to give it a rest. */
export type Mood = 'gloat' | 'excuse' | 'back';
/** What's on the button. */
export const HECKLE: Readonly<Record<Mood, string>> = { gloat: 'Rub it in', excuse: 'Make excuses', back: 'Answer back' };
const his = (who: Exclude<Speaker, 'barry'>, lines: Readonly<Record<Mood, readonly (readonly [clip: string, line: string])[]>>): Readonly<Record<Mood, readonly Said[]>> => ({
  gloat: lines.gloat.map(([clip, line]) => orc(who, line, clip)),
  excuse: lines.excuse.map(([clip, line]) => orc(who, line, clip)),
  back: lines.back.map(([clip, line]) => orc(who, line, clip)),
});
/** They were recorded for Moat Means Moat, and it turns out orcs say the same things wherever they are. */
export const HECKLES: Readonly<Record<string, Readonly<Record<Mood, readonly Said[]>>>> = {
  krug: his('krug', {
    gloat: [['heckle-4', 'My mum could do better than that!'], ['heckle-3', 'You what? You WHAT?'], ['heckle-1', 'Oi! Speak up!']],
    excuse: [['caught-1', 'Weren’t me! It was like that when I got ’ere!'], ['caught-3', 'That ain’t fair! He done it first!'], ['caught-4', 'I never! Awright, I did. But I NEVER!'], ['caught-2', 'Leave it aht! I’m tellin’ me mum!'], ['heckle-2', 'That’s well out of order, that!']],
    back: [['reply-1', 'Give it a rest, will ya?'], ['reply-2', 'You finished, mate?']],
  }),
  grizzock: his('grizzock', {
    gloat: [['heckle-2', 'Sit doon, ya numpty!'], ['heckle-3', 'Away an’ boil yer heid!'], ['heckle-1', 'Yer talkin’ mince!']],
    excuse: [['caught-4', 'Pure daylight robbery, this.'], ['heckle-4', 'I want tae see the manager!'], ['caught-3', 'I’ll be wantin’ a receipt for that!']],
    back: [['reply-1', 'Wheesht, you!'], ['reply-2', 'Naebody asked ye!']],
  }),
  skagrot: his('skagrot', {
    gloat: [['heckle-3', 'You’re havin’ a laugh, lad!'], ['heckle-1', 'Behave, will ya!'], ['heckle-4', 'Don’t trust him! He blinked!']],
    excuse: [['caught-3', 'It wasn’t me! It was the thing from the woods!'], ['caught-4', 'That’s a stitch-up, that! I’ve been set up!'], ['caught-1', 'Eh? EH? I never done nothin’, lad!']],
    back: [['reply-1', 'Keep your voice down, lad!'], ['reply-2', 'Ah, give over, will ya.'], ['heckle-2', 'He’s lyin’! Look at his ears!']],
  }),
  mudgut: his('mudgut', {
    gloat: [['heckle-4', 'Boooo! Rubbish!'], ['heckle-3', 'We tried that in my day! Everyone died!'], ['heckle-2', 'Ha! That won’t work!']],
    excuse: [['caught-1', 'Wasn’t me. I was eatin’.'], ['caught-2', 'Fair enough. Was worth it, mind.']],
    back: [['reply-2', 'Eh? What? Is it dinner?'], ['reply-1', 'Hush now. I’m tryin’ to digest.'], ['heckle-1', 'Speak up! I’m eatin’!']],
  }),
  snarlbottom: his('snarlbottom', {
    gloat: [['heckle-1', 'Oh, DO sit down!'], ['heckle-3', 'Guards! Remove him!'], ['heckle-4', 'Ha. Ha. Ha. No.']],
    excuse: [['caught-2', 'How dare you. Do you know who my mummy is?'], ['caught-4', 'Send the fine to my butler.'], ['heckle-2', 'What a perfectly ghastly idea.']],
    back: [['reply-1', 'Must you?'], ['reply-2', 'Nobody cares. Least of all me.']],
  }),
  vorgash: his('vorgash', {
    gloat: [['heckle-3', 'Look at ME when you’re talking!'], ['caught-4', 'Guilty! And still the best-looking orc in this room!'], ['heckle-1', 'Boring! Where is the wine?']],
    excuse: [['caught-1', 'Of course I did it! I would do it again, with my trousers OFF!'], ['caught-2', 'Arrest me, then! But mind the TUSKS!'], ['caught-3', 'Again? Put it on my tab, baby.']],
    back: [['reply-1', 'Shhh. You’re hurting my hair.'], ['reply-2', 'Tell it again! But shorter!'], ['heckle-2', 'It’s terrible! I love it!']],
  }),
};
/** What that comes out as, from him. */
export const heckleOf = (orcId: string, mood: Mood, n: number): Said | null => {
  const bank = HECKLES[orcId]?.[mood];
  return bank ? bank[n % bank.length]! : null;
};
