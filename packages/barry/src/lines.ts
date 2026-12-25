// Everything else that gets said (#89): Barry from the bar, what Susan makes of it, the twists, and the
// morning paper. The Herald never swears.
import type { Lie } from './covers.ts';

/** Something Barry says. `clip` is his recording, if there is one: /audio/barry/<clip>.mp3. */
export interface BarryLine {
  clip: string;
  line: string;
}

/** What he shouts across the bar in the middle of a call, and what she asks about it. */
export interface Shout extends BarryLine, Lie {
  thing: string;
}

export const SHOUTS: readonly Shout[] = [
  { clip: 'hello', line: 'Tell her I said hello!', label: 'Who said hello', ask: 'Who said hello?', told: 'who said hello', thing: 'somebody saying hello' },
  { clip: 'goat', line: 'Don’t tell her about the goat!', label: 'The goat', ask: 'What goat?', told: 'what the business with the goat was', thing: 'a goat nobody’s to mention' },
  { clip: 'egg', line: 'Who’s had my egg?', label: 'The egg', ask: 'Who’s had whose egg?', told: 'who had whose egg', thing: 'a missing egg' },
  { clip: 'not-here', line: 'Is that Susan? I’m not here!', label: 'Who wasn’t there', ask: 'Who just said he wasn’t there?', told: 'who it was who wasn’t there', thing: 'a man who said he wasn’t there' },
  { clip: 'sausage', line: 'Look at the size of that sausage!', label: 'The sausage', ask: 'What’s the sausage for?', told: 'what the sausage was for', thing: 'an enormous sausage' },
  { clip: 'country', line: 'Best country in the world, this!', label: 'Which country he’s in', ask: 'Which country’s he in?', told: 'which country he’s in', thing: 'a lot of patriotism' },
  { clip: 'scar', line: 'Who wants to see my scar?', label: 'The scar', ask: 'How did he get a scar?', told: 'how he got the scar', thing: 'a scar' },
  { clip: 'raffle', line: 'I’ve won the meat raffle!', label: 'The meat', ask: 'How much meat has he won?', told: 'how much meat he won', thing: 'a meat raffle' },
  { clip: 'heat', line: 'Lovely bit of heat off that!', label: 'What’s on fire', ask: 'What’s on fire?', told: 'what was on fire', thing: 'a fire' },
  { clip: 'pie', line: 'That’s not a hat, that’s a pie!', label: 'Who wore the pie', ask: 'Who’s wearing a pie?', told: 'who was wearing the pie', thing: 'a man wearing a pie' },
  { clip: 'brussels', line: 'You can’t get that in Brussels!', label: 'What you can’t get in Brussels', ask: 'Can’t get what in Brussels?', told: 'what you can’t get in Brussels', thing: 'something you can’t get in Brussels' },
  { clip: 'cage', line: 'Put it back in the cage!', label: 'What was in the cage', ask: 'Put what back in the cage?', told: 'what was in the cage', thing: 'an empty cage' },
  { clip: 'knighted', line: 'I’ve been knighted!', label: 'The knighthood', ask: 'Knighted? What for?', told: 'what he was knighted for', thing: 'a knighthood' },
  { clip: 'bloke', line: 'It’s fine, I know the bloke!', label: 'The bloke he knows', ask: 'Which bloke does he know?', told: 'which bloke he knows', thing: 'a bloke he knows' },
  { clip: 'ogre', line: 'I’ll have what the ogre’s having!', label: 'What the ogre had', ask: 'What’s the ogre having?', told: 'what the ogre was having', thing: 'an ogre' },
  { clip: 'trousers', line: 'Trousers are optional, lads!', label: 'Where his trousers are', ask: 'Where are his trousers?', told: 'where his trousers are', thing: 'no trousers' },
  { clip: 'crocodile', line: 'Mind the crocodile!', label: 'The crocodile', ask: 'What’s he doing with a crocodile?', told: 'what he was doing with a crocodile', thing: 'a crocodile' },
  { clip: 'photo', line: 'Somebody get a photo of this!', label: 'What needed a photo', ask: 'A photo of what?', told: 'what he wanted a photo of', thing: 'something worth a photo' },
  { clip: 'stand-back', line: 'Stand back, lads! I’ve seen this done!', label: 'What he’s seen done', ask: 'What’s he about to do?', told: 'what he was about to do', thing: 'a man telling everyone to stand back' },
  { clip: 'lick', line: 'Don’t lick it!', label: 'What not to lick', ask: 'Don’t lick what?', told: 'what nobody should lick', thing: 'something you shouldn’t lick' },
  { clip: 'spoons', line: 'I can do that with two spoons!', label: 'The two spoons', ask: 'What can he do with two spoons?', told: 'what he can do with two spoons', thing: 'two spoons' },
  { clip: 'deal', line: 'No deal! No deal! …Go on, then!', label: 'The deal', ask: 'What’s he just agreed to?', told: 'what he agreed to', thing: 'a deal' },
];

/** What he shouts when a phone goes. */
export const RINGS: readonly BarryLine[] = [
  { clip: 'ring-1', line: 'Oi oi! Dog and bone!' },
  { clip: 'ring-2', line: 'If that’s Susan, I’ve just left!' },
  { clip: 'ring-3', line: 'I’m not here! I’ve never been here!' },
  { clip: 'ring-4', line: 'Somebody get that! Not me!' },
  { clip: 'ring-5', line: 'Tell her I’m on my way! I’m always on my way!' },
  { clip: 'ring-6', line: 'Nobody panic! Act natural! Not that natural!' },
  { clip: 'ring-7', line: 'Is that the phone, or is that my knee?' },
  { clip: 'ring-8', line: 'Go on, my son! Lie like a rug!' },
];
/** When she's bought it. */
export const CHEERS: readonly BarryLine[] = [
  { clip: 'cheer-1', line: 'Beautiful! Straight down the middle!' },
  { clip: 'cheer-2', line: 'That’s why I love this place!' },
  { clip: 'cheer-3', line: 'Pork scratchings for that orc!' },
  { clip: 'cheer-4', line: 'Get in! I’ve never been so proud!' },
];
/** When she hasn't. */
export const WINCES: readonly BarryLine[] = [
  { clip: 'wince-1', line: 'Oh, she’s good. She’s very good.' },
  { clip: 'wince-2', line: 'That’s my wife, that is. Sharp as you like.' },
  { clip: 'wince-3', line: 'Has anybody got a hat I can live in?' },
  { clip: 'wince-4', line: 'Everybody stay calm. Where’s the back door?' },
];
export const HANDBRAKE: BarryLine = { clip: 'handbrake', line: 'That’s her handbrake. I’d know that handbrake anywhere.' };
export const ONE_MORE_YEAR: BarryLine = { clip: 'stays', line: 'One more year! One more year!' };
export const HAS_SHE_GONE: BarryLine = { clip: 'gone', line: 'Has she gone? Same again, lads?' };

/** She's having it. */
export const BOUGHT: readonly string[] = [
  'Right. Well. Tell him his tea’s in the bin.',
  'That does sound like him.',
  'Fine. But I’ve written that down.',
  'I don’t believe you, but I’m tired.',
  'Nobody could make that up. Not you lot, anyway.',
  'Poor thing. I’ll put a plate over it.',
  'That explains the smell, at least.',
  'You know, that’s so stupid I think it’s true.',
  'Good. I was worried it’d be something daft.',
  'You’re a good friend to him. I’ve written that down as well.',
  'Well, at least he’s getting some fresh air.',
  'All right. But I want a receipt.',
];
/** She isn't. */
export const DOUBTED: readonly string[] = [
  'No.',
  'You said that like somebody reading it off a phone.',
  'I was with you right up until you spoke.',
  'That’s the worst one yet, and I’ve kept a list.',
  'I asked a simple question and I got a musical.',
  'I’ve just crossed all of that out.',
  'The cat’s left the room.',
  'I’ve been married to him for thirty years. Try harder.',
  'You’ve gone very high-pitched.',
  'I’ve heard better lies from the oven.',
  'Say that again, but this time listen to it.',
  'I’m not angry. I’m putting my shoes on.',
];

/** How far she's got, in the order she gets there. */
export const PLACES = {
  coat: { at: 'Big coat on', says: ['I’m getting my big coat.', 'I’ve got my big coat on. You know the one.'] },
  car: { at: 'In the car', says: ['I’m in the car. I’ve not got my glasses, but I’m in the car.', 'I’m in the car, and I’ve moved the seat.'] },
  lights: { at: 'At the lights', says: ['I’m at the lights. They’re red. So am I.', 'I’m at the lights. I’ve gone through them.'] },
  park: { at: 'In the car park', says: ['I’m in a car park. There’s a goat in the next space.', 'I’m in a car park. There’s an ogre waving me in.'] },
  door: { at: 'At the door', says: ['I’m outside.', 'Look out of the window.'] },
} as const;
export type PlaceId = keyof typeof PLACES;

/** What Barry's mouthing across the bar when somebody gets stuck. It's one or the other. */
export const MOUTHS: readonly (readonly [string, string])[] = [
  ['custard', 'custody'], ['sausage', 'hostage'], ['piano', 'piranha'], ['barrister', 'banister'], ['coffin', 'coughing'], ['weasels', 'measles'],
  ['kettle', 'cattle'], ['goats', 'coats'], ['trifle', 'rifle'], ['gravy', 'navy'], ['fudge', 'judge'], ['trout', 'gout'], ['candle', 'scandal'],
  ['ointment', 'appointment'], ['treacle', 'treason'], ['a moose', 'a mousse'], ['bowels', 'vowels'], ['hamster', 'gangster'], ['bingo', 'flamingo'],
  ['nurse', 'hearse'], ['jelly', 'telly'], ['chutney', 'chimney'], ['whale', 'jail'], ['liver', 'river'], ['cousin', 'cushion'], ['mutton', 'button'],
  ['soup', 'soap'], ['wig', 'pig'], ['eels', 'heels'], ['dungeon', 'luncheon'], ['kidney', 'kidnap'], ['badger', 'lodger'], ['canoe', 'kangaroo'],
  ['owl', 'towel'], ['marrow', 'sparrow'], ['ferret', 'carrot'], ['bishop', 'fish shop'], ['bucket', 'budget'], ['bride', 'bribe'], ['ham', 'pram'],
  ['castle', 'parcel'], ['ladder', 'bladder'], ['helmet', 'omelette'], ['mattress', 'actress'], ['his vest', 'arrest'], ['oven', 'coven'],
  ['tractor', 'doctor'], ['toast', 'ghost'], ['leg', 'egg'], ['wedding', 'bedding'], ['sherry', 'ferry'], ['beans', 'jeans'], ['pilot', 'toilet'],
  ['tortoise', 'porpoise'], ['lion', 'iron'], ['walrus', 'waitress'], ['spoon', 'baboon'], ['a gnome', 'Rome'], ['cabbage', 'baggage'],
  ['butter', 'butler'], ['squid', 'quid'], ['llama', 'drama'], ['raffle', 'waffle'], ['a raft', 'a giraffe'], ['kilt', 'guilt'], ['a monk', 'a monkey'],
  ['pasty', 'nasty'], ['bees', 'knees'], ['tank', 'bank'], ['cement', 'the tent'],
];

export type TwistId = 'drunk' | 'notes' | 'early' | 'hurry' | 'grass' | 'loud' | 'noisy' | 'swap' | 'headache' | 'duke';

/** From the second game in a pub, tonight's different. Somebody reads it out. */
export const TWISTS: Readonly<Record<TwistId, { title: string; text: string; /** A rule on every call, for everybody. */ house?: string }>> = {
  drunk: { title: 'Barry’s in a very good mood', text: 'He’s found a hat and he can’t keep his voice down. He’ll be joining in with every call.' },
  notes: { title: 'She’s got a notebook', text: 'It’s got tabs in it. Tonight she’ll check everything twice, so listen to each other’s lies for once.' },
  early: { title: 'She’s already got her coat on', text: 'Nobody’s even picked up yet and she’s got her coat on. She starts one step closer.' },
  hurry: { title: 'She’s got a cake in the oven', text: 'So she’s in a hurry. You’ve got half as long to answer. Don’t think. You weren’t going to anyway.' },
  grass: { title: 'There’s a grass in the pub', text: 'One of you has promised Susan that Barry’ll be home tonight, and he’s been paid for it. Look round the table. It’s whoever’s smiling.' },
  loud: { title: 'Everybody’s helping', text: 'Word’s got round that Barry’s in trouble, and the whole pub wants to help. When she asks, you’ll all be answering.' },
  noisy: { title: 'Nobody was listening', text: 'The story’s been explained to the whole pub, twice, slowly. Expect twice as many wrong noises, on every single call.' },
  swap: { title: 'She wants to speak to somebody else', text: 'She’s had enough of the lot of you. On every call tonight, she’ll want somebody put on.' },
  headache: { title: 'The landlord’s got a headache', text: 'So every call tonight’s in a whisper. The noises can be as loud as you like. He’s a complicated man.', house: 'Whisper. The landlord’s got a headache.' },
  duke: { title: 'There’s a duke in', text: 'He’s sat at the bar and we’d like him to like us. Whoever’s on the phone tonight is posh.', house: 'Be posh. There’s a duke in.' },
};

/** Read out by the host, the first time. */
export const BRIEF: readonly string[] = [
  'This is Barry. He told his wife he’d be home for his tea. That was {years} years ago.',
  'Tonight she’s ringing round. If your phone rings, it’s Susan. Pick it up and lie.',
  'Whatever you tell her is true all night. She writes it down, so listen to each other.',
  'You’re orcs. You’ve never seen a dentist. Do your best.',
];

/** The door's opened. */
export const AT_THE_DOOR = 'Which one of you is Barry?';

/** What each year out did to him. The last one covers every year after. */
export const FIRST_YEAR = 9;
export const YEARS: readonly string[] = [
  'The landlord’s stopped asking.',
  'He’s got his own key now. To a pub.',
  'His post comes here.',
  'The dent in his stool’s a listed building.',
  'His van’s been declared a nature reserve.',
  'There’s a bird nesting in his coat. He’s charging it rent.',
  'They’ve named a pie after him. It’s mostly crust.',
  'He’s on the pub sign now. In the picture, he’s holding the pub sign.',
  'He was in the census this year, under furniture.',
  'That’s eighteen. He’s finally old enough to be in here.',
  'A younger Barry’s started coming in. They don’t get on.',
  'Susan sent a card. It says “Twenty years”. That’s all it says.',
  'They gave him the key to the door. He’s never used the door.',
  'The carpet’s grown round his feet.',
  'Historians have asked him to stop answering their questions.',
  'He’s now the oldest thing in the valley that isn’t a hill.',
  'Silver jubilee. They’ve done a mug. It says “Barrel”.',
  'Nobody’s counting any more. Susan’s counting.',
];

export interface Lead {
  id: string;
  headline: string;
  text: string;
}

/** The Herald, when he's still in the pub. `{years}`, `{at}` ("at the dentist") and `{thing}` ("a goose"). */
export const STAYED: readonly Lead[] = [
  { id: 'means', headline: 'Leave means leave, says man who hasn’t', text: 'Barry, 63, spent last night where he’s spent every night for {years} years. Asked when he’s going home, he said the people had spoken. The people were in the pub.' },
  { id: 'remain', headline: 'Barry to remain', text: 'It’s official. After a long night on the phone, Barry’s stopping in the Leavers Arms for another year. Susan’s asked for that in writing. Nobody in the Leavers Arms can write. Talks go on.' },
  { id: 'extension', headline: 'Susan grants extension', text: 'It’s the last one, she says. She said that last year as well. Barry thanked her through the window, and then asked if somebody could shut the window.' },
  { id: 'tea', headline: 'No deal on tea', text: 'Barry’s tea was at six. That was {years} years ago. A man who’s seen it says it’s still on the table, it’s got a plate over it, and it’s started to hum.' },
  { id: 'rang', headline: 'Everything’s fine, says pub', text: 'The Leavers Arms has told Susan that Barry was {at} all night. The Herald rang to check. They’ve never heard of him, and they’d like to know who’s going to clean that up.' },
  { id: 'freedom', headline: 'Man celebrates freedom by not moving', text: 'Barry could’ve gone anywhere last night. He’s free. He’s said so for {years} years, usually from the same stool. He says it’s about having the choice.' },
];
/** The Herald, when somebody's gone home with her. `{who}`. */
export const TAKEN: readonly Lead[] = [
  { id: 'home', headline: 'Local man home for tea at last', text: 'It isn’t Barry. It’s {who}. He’s been told to wipe his feet and he’s got a cardigan on. Neighbours say he looks frightened, but well fed.' },
  { id: 'control', headline: 'Susan takes back control', text: 'At closing time she walked in, had a good look at everybody, and left with {who}. He isn’t her husband. She knows that. She says he’ll do.' },
  { id: 'wrong', headline: 'Wrong man leaves pub', text: '{who} put up a fight as far as the car, and then he asked what was for tea. It’s shepherd’s pie. He’s not coming back.' },
  { id: 'deal', headline: 'A deal at last', text: 'Susan gets a husband. Barry gets to stay. {who} gets a list of jobs and a clean vest. Nobody’s happy with it, which means it’s a proper deal.' },
  { id: 'coat', headline: 'Coat with feet questioned', text: 'Last night the Leavers Arms was full of men who said they were Barry, and one coat with feet. Susan looked at the coat for a very long time. Then she took {who} home, because he was nearer.' },
];

/** The best liar of the night: `{who}`. */
export const BEST_LIAR: readonly string[] = [
  'Nobody got more past Susan than {who}. It’s the face. It’s very honest, and there’s nothing behind it.',
  '{who} could sell a boat to a horse. If {who} ever tells you anything, sit down first and then ring somebody.',
  'Susan believed nearly every word out of {who}. So did {who}, which is how it’s done.',
];
/** The worst: `{who}`. */
export const WORST_LIAR: readonly string[] = [
  '{who} couldn’t lie to a hen. Susan’s asked if {who} is all right, and whether somebody could sit with him.',
  'Then there’s {who}, who had one job and did a different one. Barry’s asked for {who} to be kept away from phones.',
  '{who} went the colour of a ham and started again twice. It’s been framed.',
];
/** Whoever grassed most: `{who}` and `{times}`. */
export const GRASSED: readonly string[] = [
  '{who} caught his own mates out {times}, in front of Susan, for a pork scratching. He’ll be sat on his own from now on.',
  'Grass of the night’s {who}, who pointed at a friend {times} and enjoyed it. There’s a word for that, and it’s “Susan’s favourite”.',
];
export const NOBODY_GRASSED = 'Nobody grassed anybody up. That’s either loyalty, or not one of you was listening.';
