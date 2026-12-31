// Every word in Where's Barry? (#89, #104). Susan's never seen and never heard: her words go up on the phones. She's quick, she's
// dry, and the joke's never on her. Barry's are all recorded: /audio/barry/<clip>.mp3.

export interface BarryLine {
  clip: string;
  line: string;
}

/** What she asks. One of these, out of nowhere, and he's got to have an answer. */
export const ASKS: readonly string[] = [
  'What did he have for his lunch?',
  'Which trousers has he got on?',
  'He’s not got the car. Who drove him?',
  'What’s he bringing me back?',
  'What was in the big bag?',
  'Why’s his van in a pond?',
  'I’ve found one of his shoes. Where’s the other one?',
  'He’s signed something, hasn’t he? What’s he signed?',
  'What’s he got his head stuck in this time?',
  'What was he singing when he left?',
  'I’ve got his wallet here. How’s he paying for it all?',
  'Where’s the dog?',
  'What does he want with my good scissors?',
  'What’s he allergic to now?',
  'What’s he been saying about my mother?',
  'What’s he wearing on his head?',
  'He’s left me a note. It just says “Keith knows”. What does Keith know?',
  'There’s a horse on my drive. Whose is it?',
  'There’s a skip outside my house. What’s it for?',
  'I’ve had a letter from a circus. What do they want back?',
  'There’s a man in my garden who says Barry sent him. What for?',
  'Somebody’s delivered a wardrobe, and it’s knocking. What’s in it?',
  'What’s the new tattoo of?',
  'The bank’s rung. What’s he bought?',
  'Who dug the hole in my lawn?',
  'Why’s he taken his passport?',
  'He never gives his real name. Who’s he said he is?',
  'I’ve found a key in his coat. What does it open?',
  'What’s that smell in his van?',
  'He’s sent me a photo, and it’s just a foot. Whose foot?',
  'Who’s this Big Trevor he keeps on about?',
  'What set him off crying?',
  'Who cut his hair?',
  'Next door want it back. What’s he borrowed?',
  'Why’s there an ice cream van outside with his name on it?',
  'The vicar won’t look at me. What did Barry say to him?',
  'I’ve been told there’s bees. How many bees?',
  'The telly’s gone. What’s he swapped it for?',
  'What did the doctor tell him to stop doing?',
  'Which leg’s the bad one this week?',
  'What really happened in Skegness?',
  'What’s he invented now?',
  'There’s something in my bath. What is it?',
  'There’s a ladder up my house. Whose is it?',
  'How old’s he telling people he is?',
  'What’s he done to next door’s hedge?',
  'What’s he been banned from now?',
  'Why did he need the helmet?',
  'Why’s he ordered forty chairs?',
  'Why can’t he answer his own phone?',
  'Where did he sleep last night?',
  'What did he say to the swan?',
  'Why do they all call him “the Admiral”?',
  'Why’s he taken my oven gloves?',
  'They want to put up a statue of him. What for?',
  'Who’s eaten the middle out of my trifle?',
  'He’s been seen dressed as a bishop. Why?',
  'What’s the bucket for?',
  'What time’s he back?',
  'He’s been on the local news. What for?',
  'He’s raced my lawnmower. Where did it come?',
  'There’s a goat in my kitchen called Linda. Whose is she?',
  'What’s he told them he does for a living?',
  'What did he do with the turkey?',
  'How did the fire start?',
  'Why’s the cat frightened of him now?',
  'He’s changed the password on the telly. What is it?',
  'Why’s there a canoe on the stairs?',
  'He’s come home with a medal before. What’s this one for?',
  'I bought twelve sausages. Where are the other eleven?',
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
/** And when somebody's in the middle of lying for him. It never helps. */
export const SHOUTS: readonly BarryLine[] = [
  { clip: 'hello', line: 'Tell her I said hello!' },
  { clip: 'goat', line: 'Don’t tell her about the goat!' },
  { clip: 'egg', line: 'Who’s had my egg?' },
  { clip: 'not-here', line: 'Is that Susan? I’m not here!' },
  { clip: 'sausage', line: 'Look at the size of that sausage!' },
  { clip: 'country', line: 'Best country in the world, this!' },
  { clip: 'scar', line: 'Who wants to see my scar?' },
  { clip: 'raffle', line: 'I’ve won the meat raffle!' },
  { clip: 'heat', line: 'Lovely bit of heat off that!' },
  { clip: 'pie', line: 'That’s not a hat, that’s a pie!' },
  { clip: 'brussels', line: 'You can’t get that in Brussels!' },
  { clip: 'cage', line: 'Put it back in the cage!' },
  { clip: 'knighted', line: 'I’ve been knighted!' },
  { clip: 'bloke', line: 'It’s fine, I know the bloke!' },
  { clip: 'ogre', line: 'I’ll have what the ogre’s having!' },
  { clip: 'trousers', line: 'Trousers are optional, lads!' },
  { clip: 'crocodile', line: 'Mind the crocodile!' },
  { clip: 'photo', line: 'Somebody get a photo of this!' },
  { clip: 'stand-back', line: 'Stand back, lads! I’ve seen this done!' },
  { clip: 'lick', line: 'Don’t lick it!' },
  { clip: 'spoons', line: 'I can do that with two spoons!' },
  { clip: 'deal', line: 'No deal! No deal! Go on, then!' },
];
/** When she's bought it. */
export const CHEERS: readonly BarryLine[] = [
  { clip: 'cheer-1', line: 'Beautiful! Straight down the middle!' },
  { clip: 'cheer-2', line: 'That’s why I love this place!' },
  { clip: 'cheer-3', line: 'Pork scratchings for that orc!' },
  { clip: 'cheer-4', line: 'Get in! I’ve never been so proud!' },
  { clip: 'cheer-5', line: 'She’s bought it! I’d have bought it!' },
  { clip: 'cheer-6', line: 'You should be in Parliament, my son!' },
];
/** When she hasn't. */
export const WINCES: readonly BarryLine[] = [
  { clip: 'wince-1', line: 'Oh, she’s good. She’s very good.' },
  { clip: 'wince-2', line: 'That’s my wife, that is. Sharp as you like.' },
  { clip: 'wince-3', line: 'Has anybody got a hat I can live in?' },
  { clip: 'wince-4', line: 'Everybody stay calm. Where’s the back door?' },
  { clip: 'wince-5', line: 'Thirty years, and I’ve never got one past her.' },
  { clip: 'wince-6', line: 'Right. Somebody put a coat over me.' },
];
export const HANDBRAKE: BarryLine = { clip: 'handbrake', line: 'That’s her handbrake. I’d know that handbrake anywhere.' };
export const ONE_MORE_YEAR: BarryLine = { clip: 'stays', line: 'One more year! One more year!' };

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

/** How far she's got, after each one she doesn't believe. */
export const STEPS: readonly { at: string; says: string }[] = [
  { at: 'Big coat on', says: 'I’m getting my big coat.' },
  { at: 'In the car', says: 'I’m in the car. I’ve not got my glasses, but I’m in the car.' },
  { at: 'At the door', says: 'Look out of the window.' },
];
