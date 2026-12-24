// The rest of Moat Means Moat's words (#83): how each orc carries himself, the Cabinet jobs, what people
// whisper, the laws the players build and the last edition's lines. Rude, not vulgar. Nothing here asks
// anyone to put on an accent, touch anybody, drink, or leave his seat for long.

/** The orcs with a portrait and a voice. A game deals these first, and the rest only when they run out. */
export const FIRST_CAST: readonly string[] = ['krug', 'snarlbottom', 'mudgut', 'skagrot', 'grizzock', 'vorgash'];

/** How to play each orc, by cast id. A manner, never an accent. */
export const MANNERS: Readonly<Record<string, string>> = {
  krug: 'Like a big boy whose mum is waiting in the car',
  vrakk: 'Like you’re being held back by four mates. You aren’t',
  pudsack: 'Like you’re reading a menu out loud to someone you fancy',
  brogg: 'Like you’re on the telly, and everyone else is the audience',
  snukk: 'Like you’ve just been asked where you were last night',
  snarlbottom: 'Like you’ve found a hair in every sentence',
  toadcrumb: 'Like you’ve been told a secret and it’s wrong',
  vulgash: 'Like there’s a mirror behind whoever you’re talking to',
  glorrak: 'Like someone’s about to borrow something',
  krottak: 'Like you’ve just walked under a ladder with a cat on it',
  mudgut: 'Like you’re telling a story to a dog by a fire',
  durg: 'Like you’ve just been woken up. Every time',
  grolk: 'Like you’re warming up for a fight with a cupboard',
  gubbak: 'Like it’s the best news you’ve ever heard',
  thrugg: 'Like you’re guarding a gate that isn’t there',
  skagrot: 'Like you saw something in the woods and nobody believes you',
  skarnak: 'Like you’re fine. Honestly. You’re fine',
  snagbak: 'Like you invented whatever anybody just mentioned',
  glakk: 'Like you’ve just been robbed by a referee',
  krumbak: 'Like you’ve got your mouth full',
  grizzock: 'Like you’re returning a kettle without a receipt',
  wartneck: 'Like you heard someone laugh and you think it was at you',
  kragnak: 'Like you’re making a formal complaint',
  skrund: 'Like you’re telling the whole pub to be quiet',
  glumrot: 'Like you’ve been asked to do the washing-up',
  vorgash: 'Like you’re accepting an award',
  snorgash: 'Like you were definitely listening',
  vrognak: 'Like you’re selling a horse you don’t own',
  grubnak: 'Like you’re making a very important speech and dinner’s ready',
  gristleback: 'Like somebody’s just said something about your mum',
};

/** Pointless Cabinet jobs. "You're the …" */
export const JOBS: readonly string[] = [
  'Minister for Damp',
  'Secretary of State for the Other Moat',
  'Chancellor of the Biscuit Tin',
  'Minister for Shouting at Birds',
  'Keeper of the Big Spoon',
  'Minister for Things That Were Better Before',
  'Undersecretary for Overreacting',
  'Minister for Looking at Maps and Nodding',
  'Lord High Bucket',
  'Minister Without Trousers',
  'Head of Goose Affairs',
  'Minister for Doors, Open',
  'Minister for Doors, Shut',
  'Secretary of State for Next Tuesday',
  'Minister for Pointing',
  'Ambassador to the Shed',
  'Chief Whip (it’s an actual whip)',
  'Minister for Elf Prevention',
  'Minister for Saying “Let’s Be Honest”',
  'Secretary of State for Gravy',
  'Minister for Not Being Told What To Do',
  'Shadow Minister for Actual Shadows',
  'Minister for Flags, Large',
  'Attorney General of the Car Park',
  'Minister for Losing the Paperwork',
  'Minister for Our Boys (There Are Four)',
  'Secretary of State for Mud, Domestic',
  'Minister for Suspicious Cheese',
  'Minister for Having a Word',
  'Deputy Warlord (Sundays Only)',
];

/** The introductions: "I voted Leave because…", with a nudge to finish. */
export const REASONS: readonly string[] = [
  'I voted Leave because of what a goblin once did to my wheelbarrow. He…',
  'I voted Leave because the elves think they’re better than us, and last week I found out they…',
  'I voted Leave because I want my country back. I last saw it…',
  'I voted Leave because I thought the vote was about…',
  'I voted Leave because my nan always said…',
  'I voted Leave because a goose looked at me and I knew what it meant. It meant…',
  'I voted Leave because it said on the side of a cart that…',
  'I voted Leave because there’s one thing I won’t be told, and it’s…',
  'I voted Leave because you can’t even say ____ any more. What I say is…',
  'I voted Leave because in the next valley they eat…',
  'I voted Leave because I was promised a…',
  'I voted Leave because of the queue at…',
  'I voted Leave because I’ve got nothing against goblins, but…',
  'I voted Leave because the last elf who came round here fixed my…',
  'I voted Leave because it used to be a proper fortress. Back then you could leave your…',
  'I voted Leave because I went to the next valley once, and the toilets…',
  'I voted Leave because my horse did. My horse reckons…',
  'I voted Leave because I’ve always wanted a moat. I’m going to fill it with…',
  'I voted Leave because everyone at the pub was, and then the landlord…',
  'I didn’t vote. I was in the toilet for the whole thing. What happened was…',
];

/** Words to slip into the row. */
export const WORDS: readonly string[] = [
  'trombone',
  'my ex-wife’s caravan',
  'moist',
  'the good scissors',
  'a slightly damp vicar',
  'badger insurance',
  'like a wasp in a bagpipe',
  'big Susan',
  'the incident at the zoo',
  'a sensible lasagne',
  'my cousin’s trampoline',
  'a man of my width',
  'as my dentist says',
  'emergency trousers',
  'in the shower',
  'Clive the horse',
  'thigh',
  'a tactical nap',
  'a very legal pie',
  'swan money',
  'the wrong kind of ham',
  'my second-best elbow',
  'it’s what the bees would want',
  'off-brand yoghurt',
];

/** Something daft to do during the row. */
export const ACTS: readonly string[] = [
  'Act as guilty as you possibly can. You’ve done nothing.',
  'Take everything personally.',
  'Blame everything on the elves. Everything.',
  'You’ve had a brilliant idea and nobody’s letting you say it. You haven’t got an idea.',
  'Start agreeing with someone, and end up furious with them.',
  'Say “I’m not being funny, but” before everything. Then don’t be funny.',
  'Keep bringing it back to your bad knee.',
  'You’re certain you’ve seen this exact crisis before. It ended in fire.',
  'Demand a vote on something that doesn’t matter.',
  'Whisper everything, as if you’re being watched.',
  'Get someone’s name wrong all the way through.',
  'Defend the geese a bit too much.',
  'You can’t remember what the crisis is. Don’t let on.',
  'Resign, loudly. Then come back.',
  'Compliment somebody in a way that worries them.',
  'Quote a wise saying that means nothing. Repeat it when they ask.',
  'Insist it’s all in the small print. Refuse to say which print.',
  'You’re owed eleven turnips by someone at this table. Get them back.',
  'Pretend you’ve got a plan C. Look very pleased about it.',
  'You think you’re the Chair. Behave accordingly.',
  'Every time somebody says a number, say a higher one.',
  'You’ve got to leave in five minutes. Keep mentioning it. Don’t leave.',
  'Talk about the next valley as if you miss her.',
  'Accuse the furniture.',
  'You’re the only one who’s read the report. There is no report.',
];

/** Whispers about somebody at the table. `{who}` is his orc name. */
export const PUPPETS: readonly string[] = [
  'Agree with absolutely everything {who} says.',
  'Disagree with everything {who} says, even if it’s what you want.',
  'You’re madly impressed by {who}. Let it show.',
  'Hint that you know something about {who}. You don’t.',
  'Get {who} to say sorry. For anything.',
  'Finish {who}’s sentences for him. Get them wrong.',
  'Treat {who} as if he’s about to cry.',
  'Do whatever {who} does with his hands.',
];

/** The crow knows who's a goose. The crow is right about two times in three. */
export const CROW_GOOSE: readonly string[] = ['A crow landed by you and said, “{who}’s a goose, mate.”', 'A crow saw {who} eating grass. Off the floor. Happily.', 'A crow swears {who} hissed at a child.'];
export const CROW_ORC: readonly string[] = ['A crow says {who}’s all right. No feathers.', 'A crow followed {who} home. He’s an orc. A sad one, but an orc.', 'A crow checked {who}’s feet. Not webbed. Not clean, but not webbed.'];

/** A bribe. Only the orc offered it ever sees it, until the last edition. */
export const BRIBES: readonly string[] = [
  'A goblin in a big coat leans in. “Get yourself sent, wreck it, and there’s two turnips in it for you.”',
  'An elf slides a note under your chair. “Two turnips if you’re sent and it all goes horribly wrong.”',
  'The next valley’s ambassador winks. “Be on that delegation. Break something. Two turnips. We never spoke.”',
  'There’s a note in your boot. “Go along. Wreck it. Two turnips behind the bins.”',
];

export interface Law {
  trigger: string;
  penalty: string;
}

/** One is in force from the start, so everybody learns to snitch. */
export const FOUNDING_LAWS: readonly Law[] = [
  { trigger: 'says the word “goose”', penalty: 'honk' },
  { trigger: 'calls anyone by his real name', penalty: 'apologise to the moat' },
  { trigger: 'says “to be fair”', penalty: 'say “but life isn’t” and look out of the window' },
  { trigger: 'says the word “valley”', penalty: 'spit on the floor, but politely, and only pretend' },
  { trigger: 'says “no”', penalty: 'say “I mean yes, my lord” to the Chair' },
  { trigger: 'points at somebody', penalty: 'point at himself and say “and me”' },
];

/** Law blanks: "Anyone who …" */
export const TRIGGERS: readonly string[] = [
  'laughs at his own joke',
  'touches his own face',
  'interrupts the Chair',
  'says “honestly”',
  'crosses his arms',
  'looks at the time',
  'says the word “goblin”',
  'says “I think”',
  'shouts',
  'says “what?”',
  'scratches anything',
  'says “sorry”',
  'leans back in his chair',
  'has something to drink',
  'eats anything',
  'swears',
  'says “I’m not the goose”',
  'yawns',
  'says a number',
  'goes quiet for too long',
  'winks, or does something that looks like a wink',
  'says “basically”',
  'puts his phone face down',
  'says “obviously”',
  'laughs at someone else getting caught',
  'says “literally”',
  'agrees with anybody',
  'says “trust me”',
  'stands up without a good reason',
  'says “mate”, “lad” or “bruv”',
];

/** "… must …" */
export const PENALTIES: readonly string[] = [
  'honk, with feeling',
  'salute the nearest door',
  'speak in questions until the next crisis',
  'keep one hand on his head until somebody else breaks a law',
  'say something nice about the goblins',
  'sing the next thing he says',
  'call the player on his left “Your Majesty” for a round',
  'apologise to his own shoes',
  'do his best impression of the player who caught him',
  'give a five-second speech called “My Shame”',
  'talk in a very posh voice until he’s caught again',
  'announce his own name every time he speaks',
  'swear loyalty to a piece of furniture',
  'explain to the room what a moat is',
  'hum the anthem until somebody begs him to stop',
  'flap, twice, slowly, in silence',
  'refer to himself as “this idiot” for a round',
  'ask permission before he next speaks',
  'compliment everyone at the table, one after another',
  'whisper until the next crisis',
  'say “order, order” and bang the table',
  'hold up his glass and toast the next valley',
  'confess to something he didn’t do',
  'say “I’ve let the fortress down” to each player, with eye contact',
  'nod solemnly at everything until the next crisis',
  'do his evil laugh',
  'describe the last thing he ate as if he misses it',
  'do a slow clap for whoever caught him',
  'end every sentence with “and I’d do it again”',
  'blame a wizard',
];

export type AimId =
  | 'home'
  | 'keen'
  | 'crook'
  | 'saint'
  | 'grass'
  | 'suspect'
  | 'lawmaker'
  | 'gloom'
  | 'sunny'
  | 'punter'
  | 'grudge'
  | 'mate'
  | 'set-up';

/** A private aim for everyone who isn't a goose. `{who}` is another player's orc. */
export const AIMS: Readonly<Record<AimId, { aim: string; needsLaws?: true; aboutSomeone?: true }>> = {
  home: { aim: 'Don’t get sent on more than one delegation. You’ve got a thing on.' },
  keen: { aim: 'Get sent on at least two delegations. You love a day out.' },
  crook: { aim: 'Get caught breaking the law at least three times.' },
  saint: { aim: 'Never get caught breaking a law. Not once.' },
  grass: { aim: 'Catch other orcs breaking the law at least three times.' },
  suspect: { aim: 'Get at least one vote for being the goose at the end. You’re not one. Probably.' },
  lawmaker: { aim: 'Get a law of yours passed.' },
  gloom: { aim: 'You said it’d never work. See at least two crises go wrong.' },
  sunny: { aim: 'You told everyone it’d be fine. See at least two crises sorted.' },
  punter: { aim: 'Win at least one side bet.' },
  grudge: { aim: 'Get {who} thrown in the moat. He knows what he did.', aboutSomeone: true },
  mate: { aim: 'Get sent on a delegation with {who}. You think he’s lovely.', aboutSomeone: true },
  'set-up': { aim: 'See {who} caught breaking the law at least twice.', aboutSomeone: true },
};

export type TwistId = 'crows' | 'bribes' | 'short' | 'strict';

/** From the second game on, a game can come with one of these, announced to everyone. */
export const TWISTS: Readonly<Record<TwistId, { title: string; text: string }>> = {
  crows: { title: 'The crows are back', text: 'There are crows on every windowsill tonight, and they’re all talking. Crows are right about two times in three.' },
  bribes: { title: 'The money’s in town', text: 'The next valley has sent more goblins in bigger coats. Expect a lot of bribes.' },
  short: { title: 'The Warlord’s in a hurry', text: 'He’s got a bath running. Every row tonight is half as long.' },
  strict: { title: 'Law and order', text: 'The fortress has had enough. We start with two laws in force instead of one.' },
};

/** The last edition's lead, by how many crises went wrong. The last one covers that many or more. */
export const FATES: readonly { headline: string; text: string }[] = [
  {
    headline: 'Moat meant moat',
    text: 'It worked. Every crisis sorted. The turnips are in, the moat’s full, and the goblins have asked if they can leave as well. Nobody in this Cabinet can explain it, and three of them have been seen taking credit in the pub.',
  },
  {
    headline: 'We’ve had worse',
    text: 'One disaster. For this fortress that’s a golden age. Orcs are dancing in the yard, or the bees are still loose. Either way there’s movement, and there’s singing, and only some of it’s screaming.',
  },
  {
    headline: 'It’s going very well, says man on fire',
    text: 'Two disasters, and the Cabinet wants you to know this was always the plan. The west tower’s for sale. The east tower’s in the west tower. The flag’s still up, mainly because nobody can reach it.',
  },
  {
    headline: 'Fortress to rejoin valley as a pond',
    text: 'Three disasters. There’s no roof, no pies and no Thursday. The next valley came round with soup and didn’t say a word, which was the cruellest thing anyone’s ever done to us.',
  },
  {
    headline: 'There’s no fortress',
    text: 'Every single crisis, wrecked. Where the fortress stood there’s a hole, and a sign that says “Under New Management”, and a goose in a little hat. He’s putting up bunting. He seems organised.',
  },
];
