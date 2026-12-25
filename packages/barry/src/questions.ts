// What Susan says (#89). She's never seen and never heard: her words go up on the phones and the orcs do
// the rest. She's quick, she's dry and she writes everything down. The joke is never on her.
import type { Lie } from './covers.ts';

/** Her first call. */
export const FIRST_WORDS = 'It’s Susan. Where’s Barry?';

/** Every call after that. */
export const OPENERS: readonly string[] = [
  'It’s me again.',
  'Don’t hang up. I know you’re there.',
  'I’ve got a pen this time.',
  'Which one are you?',
  'I’ve put the kettle on, so you’ve got four minutes.',
  'Did you just say “it’s her”?',
  'You answered that very quickly.',
  'I can hear you thinking.',
  'You sound different. Are you the one with the teeth?',
  'Don’t you “Hello, Susan” me.',
  'I’ve had a sit down and a think.',
  'Right. I’ve been through my notes.',
  'Is that you breathing, or the line?',
  'I’ve already spoken to the others.',
  'I’m not cross. I’m just writing.',
  'You’re on speaker. The cat’s listening.',
  'I was going to leave it. Then I didn’t.',
  'You’ve been told what to say, haven’t you?',
  'That was nine rings. Where were you?',
  'I’ve had a biscuit, and I’ve still got questions.',
  'Go on, then. Which of you drew the short straw?',
  'Take your hand off the phone. I can still hear you.',
];

/** Questions that fit wherever he's meant to be. */
export const ASKS: readonly Lie[] = [
  { label: 'His lunch', ask: 'What did he have for his lunch?', told: 'what he had for his lunch' },
  { label: 'His trousers', ask: 'Which trousers has he got on?', told: 'which trousers he’s got on' },
  { label: 'Who drove him', ask: 'He’s not got the car. Who drove him?', told: 'who drove him there' },
  { label: 'What he’s bringing her', ask: 'What’s he bringing me back?', told: 'what he’s bringing me back' },
  { label: 'The big bag', ask: 'What was in the big bag?', told: 'what was in the big bag' },
  { label: 'The pond', ask: 'Why’s his van in a pond?', told: 'why his van’s in a pond' },
  { label: 'His other shoe', ask: 'I’ve found one of his shoes. Where’s the other one?', told: 'where his other shoe is' },
  { label: 'What he signed', ask: 'He’s signed something, hasn’t he? What’s he signed?', told: 'what he’s signed' },
  { label: 'What his head’s stuck in', ask: 'What’s he got his head stuck in this time?', told: 'what he got his head stuck in' },
  { label: 'What he was singing', ask: 'What was he singing when he left?', told: 'what he was singing' },
  { label: 'How he’s paying', ask: 'I’ve got his wallet here. How’s he paying for it all?', told: 'how he’s paying for it all' },
  { label: 'Where the dog is', ask: 'Where’s the dog?', told: 'where the dog is' },
  { label: 'Her good scissors', ask: 'What does he want with my good scissors?', told: 'what he wants with my good scissors' },
  { label: 'His allergy', ask: 'What’s he allergic to now?', told: 'what he’s allergic to now' },
  { label: 'Her mother', ask: 'What’s he been saying about my mother?', told: 'what he said about my mother' },
  { label: 'What’s on his head', ask: 'What’s he wearing on his head?', told: 'what he’s got on his head' },
  { label: 'What Keith knows', ask: 'He’s left me a note. It just says “Keith knows”. What does Keith know?', told: 'what Keith knows' },
  { label: 'The horse', ask: 'There’s a horse on my drive. Whose is it?', told: 'whose horse it is' },
  { label: 'The skip', ask: 'There’s a skip outside my house. What’s it for?', told: 'what the skip’s for' },
  { label: 'The circus', ask: 'I’ve had a letter from a circus. What do they want back?', told: 'what the circus wants back' },
  { label: 'The man in the garden', ask: 'There’s a man in my garden who says Barry sent him. What for?', told: 'what the man in my garden’s for' },
  { label: 'The wardrobe', ask: 'Somebody’s delivered a wardrobe, and it’s knocking. What’s in it?', told: 'what’s in the wardrobe' },
  { label: 'The new tattoo', ask: 'What’s the new tattoo of?', told: 'what the new tattoo’s of' },
  { label: 'What the bank rang about', ask: 'The bank’s rung. What’s he bought?', told: 'what he’s bought' },
  { label: 'The hole in the lawn', ask: 'Who dug the hole in my lawn?', told: 'who dug the hole in my lawn' },
  { label: 'His passport', ask: 'Why’s he taken his passport?', told: 'why he’s taken his passport' },
  { label: 'His false name', ask: 'He never gives his real name. Who’s he said he is?', told: 'who he’s said he is' },
  { label: 'The key', ask: 'I’ve found a key in his coat. What does it open?', told: 'what the key opens' },
  { label: 'The smell', ask: 'What’s that smell in his van?', told: 'what the smell in his van is' },
  { label: 'The foot', ask: 'He’s sent me a photo, and it’s just a foot. Whose foot?', told: 'whose foot it was' },
  { label: 'Big Trevor', ask: 'Who’s this Big Trevor he keeps on about?', told: 'who Big Trevor is' },
  { label: 'What set him off crying', ask: 'What set him off crying?', told: 'what set him off crying' },
  { label: 'His haircut', ask: 'Who cut his hair?', told: 'who cut his hair' },
  { label: 'What he borrowed', ask: 'Next door want it back. What’s he borrowed?', told: 'what he borrowed off next door' },
  { label: 'The ice cream van', ask: 'Why’s there an ice cream van outside with his name on it?', told: 'why there’s an ice cream van with his name on it' },
  { label: 'What he said to the vicar', ask: 'The vicar won’t look at me. What did Barry say to him?', told: 'what he said to the vicar' },
  { label: 'The bees', ask: 'I’ve been told there’s bees. How many bees?', told: 'how many bees there are' },
  { label: 'The telly', ask: 'The telly’s gone. What’s he swapped it for?', told: 'what he swapped the telly for' },
  { label: 'Doctor’s orders', ask: 'What did the doctor tell him to stop doing?', told: 'what the doctor told him to stop doing' },
  { label: 'The bad leg', ask: 'Which leg’s the bad one this week?', told: 'which leg’s the bad one' },
  { label: 'Skegness', ask: 'What really happened in Skegness?', told: 'what really happened in Skegness' },
  { label: 'What he’s invented', ask: 'What’s he invented now?', told: 'what he’s invented' },
  { label: 'What’s in the bath', ask: 'There’s something in my bath. What is it?', told: 'what’s in my bath' },
  { label: 'The ladder', ask: 'There’s a ladder up my house. Whose is it?', told: 'whose ladder it is' },
  { label: 'How old he says he is', ask: 'How old’s he telling people he is?', told: 'how old he’s telling people he is' },
  { label: 'Next door’s hedge', ask: 'What’s he done to next door’s hedge?', told: 'what he did to next door’s hedge' },
  { label: 'What he’s banned from', ask: 'What’s he been banned from now?', told: 'what he’s been banned from' },
  { label: 'The helmet', ask: 'Why did he need the helmet?', told: 'why he needed the helmet' },
  { label: 'The forty chairs', ask: 'Why’s he ordered forty chairs?', told: 'why he’s ordered forty chairs' },
  { label: 'His own phone', ask: 'Why can’t he answer his own phone?', told: 'why he can’t answer his own phone' },
  { label: 'Where he slept', ask: 'Where did he sleep last night?', told: 'where he slept last night' },
  { label: 'The swan', ask: 'What did he say to the swan?', told: 'what he said to the swan' },
  { label: 'The Admiral', ask: 'Why do they all call him “the Admiral”?', told: 'why they call him the Admiral' },
  { label: 'The oven gloves', ask: 'Why’s he taken my oven gloves?', told: 'why he’s taken my oven gloves' },
  { label: 'The statue', ask: 'They want to put up a statue of him. What for?', told: 'what the statue’s for' },
  { label: 'The trifle', ask: 'Who’s eaten the middle out of my trifle?', told: 'who ate the middle out of my trifle' },
  { label: 'The bishop', ask: 'He’s been seen dressed as a bishop. Why?', told: 'why he was dressed as a bishop' },
  { label: 'The bucket', ask: 'What’s the bucket for?', told: 'what the bucket’s for' },
  { label: 'What time he’s back', ask: 'What time’s he back?', told: 'what time he’ll be back' },
  { label: 'The local news', ask: 'He’s been on the local news. What for?', told: 'what he was on the news for' },
  { label: 'The lawnmower', ask: 'He’s raced my lawnmower. Where did it come?', told: 'where my lawnmower came in the race' },
  { label: 'Linda', ask: 'There’s a goat in my kitchen called Linda. Whose is she?', told: 'whose goat Linda is' },
  { label: 'His job', ask: 'What’s he told them he does for a living?', told: 'what he’s told them he does for a living' },
  { label: 'The turkey', ask: 'What did he do with the turkey?', told: 'what he did with the turkey' },
  { label: 'How the fire started', ask: 'How did the fire start?', told: 'how the fire started' },
  { label: 'The cat', ask: 'Why’s the cat frightened of him now?', told: 'why the cat’s frightened of him' },
  { label: 'The password', ask: 'He’s changed the password on the telly. What is it?', told: 'what the password is' },
  { label: 'The canoe', ask: 'Why’s there a canoe on the stairs?', told: 'why there’s a canoe on the stairs' },
  { label: 'The medal', ask: 'He’s come home with a medal before. What’s this one for?', told: 'what the medal’s for' },
  { label: 'The eleven sausages', ask: 'I bought twelve sausages. Where are the other eleven?', told: 'where the other eleven sausages are' },
];

/** Everybody answers at once. Short answers, and no chance of agreeing. */
export const ALL_ASKS: readonly Lie[] = [
  { label: 'His coat', ask: 'What colour’s his coat?', told: 'what colour his coat is' },
  { label: 'What he’s eating', ask: 'What’s he eating?', told: 'what he was eating' },
  { label: 'The bloke in charge', ask: 'What’s the bloke in charge called?', told: 'what the bloke in charge is called' },
  { label: 'His feet', ask: 'What size are his feet?', told: 'what size his feet are' },
  { label: 'The animal', ask: 'There was an animal. What sort of animal?', told: 'what sort of animal it was' },
  { label: 'What the van’s called', ask: 'What’s his van called?', told: 'what his van’s called' },
  { label: 'How he got there', ask: 'How did he get there?', told: 'how he got there' },
  { label: 'The weather', ask: 'What’s the weather doing there?', told: 'what the weather was doing' },
  { label: 'What’s in his hand', ask: 'What’s he got in his hand?', told: 'what he’s got in his hand' },
  { label: 'What it smells of', ask: 'What does it smell of there?', told: 'what it smells of there' },
  { label: 'What he’s sat on', ask: 'What’s he sat on?', told: 'what he’s sat on' },
  { label: 'The hat', ask: 'What sort of hat?', told: 'what sort of hat it is' },
  { label: 'What it cost', ask: 'How much did it cost?', told: 'how much it cost' },
  { label: 'What day he thinks it is', ask: 'What day does he think it is?', told: 'what day he thinks it is' },
  { label: 'The song', ask: 'What are you all singing? Sing it.', told: 'what you were all singing' },
  { label: 'The dog’s name', ask: 'What’s he called the new dog?', told: 'what he’s called the new dog' },
  { label: 'How many', ask: 'How many of you are there?', told: 'how many of you there are' },
  { label: 'The first word', ask: 'What was his first word? He’s told everyone but me.', told: 'what his first word was' },
];
/** Then she picks on whoever's got the phone. */
export const ALL_AFTER: readonly string[] = [
  'That was about four answers. Which is it?',
  'One at a time. You. Which is it?',
  'I’m sure somebody said “otter”. Which is it?',
  'You’ve not agreed this, have you? Which is it?',
  'I’ve written them all down. Which one do I underline?',
  'I asked for an answer, not a zoo. Which is it?',
  'I’ll pretend I didn’t hear that. Which is it?',
  'I’ve heard clearer farms. Which is it?',
];

/** "Put him on." */
export const PUT_HIM_ON: readonly string[] = ['Put him on.', 'Right. Put him on. I can hear him breathing.', 'If he’s there, put him on.', 'Let me talk to him.', 'Put Barry on. Now, please.', 'I want to hear it from him. Put him on.'];
/** For whoever has to be Barry. */
export const BARRY_ASKS: readonly Lie[] = [
  { label: 'Her middle name', ask: 'If you’re Barry, what’s my middle name?', told: 'what my middle name is' },
  { label: 'What he promised her', ask: 'What did you promise me?', told: 'what he promised me' },
  { label: 'What he calls her', ask: 'What do you call me when it’s just us?', told: 'what he calls me when it’s just us' },
  { label: 'Their first dance', ask: 'What was our first dance to?', told: 'what our first dance was to' },
  { label: 'The conservatory', ask: 'What did you do to my mother’s conservatory?', told: 'what he did to my mother’s conservatory' },
  { label: 'Where he proposed', ask: 'Where did you propose?', told: 'where he proposed' },
  { label: 'What he wants for his tea', ask: 'What do you want for your tea?', told: 'what he wants for his tea' },
  { label: 'The hole in the shed', ask: 'What’s the hole in the shed for?', told: 'what the hole in the shed’s for' },
  { label: 'The alarm code', ask: 'What’s the code for the burglar alarm? It’s going off.', told: 'what the alarm code is' },
  { label: 'Cornwall', ask: 'What did we row about in Cornwall?', told: 'what we rowed about in Cornwall' },
  { label: 'The voice', ask: 'Do the voice. You know the voice.', told: 'how the voice goes' },
  { label: 'Their song', ask: 'Sing me our song.', told: 'how our song goes' },
  { label: 'His old tattoo', ask: 'What’s that tattoo of yours say?', told: 'what his old tattoo says' },
  { label: 'What he whispered', ask: 'What did you whisper to me at the wedding?', told: 'what he whispered to me at the wedding' },
  { label: 'What he can’t cook', ask: 'What’s the one thing you’re not allowed to cook?', told: 'what he’s not allowed to cook' },
  { label: 'The loft', ask: 'What’s in the loft?', told: 'what’s in the loft' },
  { label: 'The mate she can’t stand', ask: 'Which one of your mates can’t I stand? Say it in front of him.', told: 'which of his mates I can’t stand' },
  { label: 'The clever one', ask: 'Which one of them’s the clever one?', told: 'which of his mates is the clever one' },
  { label: 'His laugh', ask: 'Do your laugh. I’d know it anywhere.', told: 'how his laugh goes' },
  { label: 'Something only he’d say', ask: 'Say something only Barry would say.', told: 'what only Barry would say' },
  { label: 'Her sugars', ask: 'How many sugars do I have?', told: 'how many sugars I have' },
  { label: 'The anniversary', ask: 'What did you get me for our anniversary?', told: 'what he got me for our anniversary' },
  { label: 'What he’s sorry for', ask: 'Say sorry. You know what for.', told: 'what he’s sorry for' },
  { label: 'What he misses', ask: 'What do you miss most about home?', told: 'what he misses most about home' },
];

/** "Put the dentist on." */
export const PUT_BOSS_ON: readonly string[] = ['Put {boss} on.', 'Let me talk to {boss}.', 'I want a word with {boss}.', 'Is {boss} there? Good. Hand me over.'];
/** For whoever has to be the dentist, or the judge, or the man in the hi-vis. */
export const BOSS_ASKS: readonly Lie[] = [
  { label: 'How he’s been', ask: 'How’s he been?', told: 'how he’s been behaving' },
  { label: 'The worst thing he’s done', ask: 'What’s the worst thing he’s done today?', told: 'what the worst thing he’s done is' },
  { label: 'What she owes', ask: 'What do I owe you?', told: 'how much I owe them' },
  { label: 'The qualifications', ask: 'What are your qualifications?', told: 'what the qualifications were' },
  { label: 'Why he can’t go back', ask: 'Why can’t he come back again?', told: 'why he can’t go back there' },
  { label: 'What went in writing', ask: 'I’ll want that in writing. What are you going to put?', told: 'what’s going in writing' },
  { label: 'What to do with him', ask: 'What do I do with him when he gets home?', told: 'what I’ve got to do with him when he’s home' },
  { label: 'What he looks like', ask: 'Describe him to me. Go on.', told: 'what he’s supposed to look like' },
  { label: 'The policy on Barrys', ask: 'What’s your policy on Barrys?', told: 'what the policy on Barrys is' },
  { label: 'The last job', ask: 'What did you do before this?', told: 'what the last job was' },
  { label: 'What he’s broken', ask: 'What’s he broken?', told: 'what he’s broken' },
  { label: 'The nickname', ask: 'What do you all call him there?', told: 'what they call him there' },
  { label: 'The advice', ask: 'You deal with Barrys all day. What’s your advice?', told: 'what the advice was' },
  { label: 'The complaint', ask: 'Who’s complained about him?', told: 'who’s complained about him' },
];

/** "Send me a photo." Everyone gets in it and freezes. */
export const PHOTO_WORDS: readonly string[] = ['Prove it. Send me a photo.', 'I want a picture. Now.', 'Go on, then. Photo.', 'Take a photo and send it me.', 'If he’s there, I want to see it. Photo.'];
/** Then she picks somebody out. `{who}` is one of the players. */
export const PHOTO_ASKS: readonly Lie[] = [
  { label: '{who} in the photo', ask: 'What’s {who} meant to be?', told: 'what {who} was meant to be in the photo' },
  { label: 'What {who} was doing', ask: 'I can see {who}. What’s {who} doing?', told: 'what {who} was doing in the photo' },
  { label: '{who}’s face', ask: 'What’s happened to {who}’s face?', told: 'what happened to {who}’s face' },
  { label: 'Why {who} stood like that', ask: 'Why’s {who} stood like that?', told: 'why {who} was stood like that' },
];

/** "Nobody make a sound." Then somebody's phone does. */
export const HUSH_WORDS: readonly string[] = ['Shush a minute. I want to listen.', 'Don’t say anything. I’m listening.', 'Nobody speak. I’ll know.', 'It’s gone quiet. Why’s it gone quiet?', 'Everybody shush.'];
export interface Gaffe extends Lie {
  /** One of game one's noises, and the same noise with the sound off. */
  clip: string;
  spelt: string;
  thing: string;
}
export const HUSHES: readonly Gaffe[] = [
  { clip: 'fart', spelt: 'PFFFRRRT', label: 'Who that was', ask: 'Who was that?', told: 'who that was', thing: 'a smell' },
  { clip: 'fart-2', spelt: 'BRRRAAAP', label: 'The furniture', ask: 'Is somebody moving furniture? What are they moving?', told: 'what was being moved', thing: 'furniture being moved' },
  { clip: 'burp', spelt: 'BUUURP', label: 'The frog', ask: 'Whose frog is that?', told: 'whose frog it was', thing: 'a frog' },
  { clip: 'burp-2', spelt: 'BWOOORP', label: 'The walrus', ask: 'Who let the walrus in?', told: 'who let the walrus in', thing: 'a walrus' },
  { clip: 'snore', spelt: 'ZZZGHHHKK', label: 'Who’s asleep', ask: 'Who’s asleep?', told: 'who was asleep', thing: 'somebody asleep' },
  { clip: 'goose', spelt: 'HONK', label: 'What the goose said', ask: 'That was a goose. What did it say?', told: 'what the goose said', thing: 'a goose' },
  { clip: 'crash', spelt: 'CRASH', label: 'What just broke', ask: 'What’s just broken?', told: 'what got broken', thing: 'an expensive crash' },
  { clip: 'splash', spelt: 'SPLOSH', label: 'What he fell in', ask: 'What’s he fallen in?', told: 'what he fell in', thing: 'a splash' },
  { clip: 'horn', spelt: 'PAAARP', label: 'Who’s going to war', ask: 'That was a horn. Who’s going to war?', told: 'who was going to war', thing: 'a war starting' },
  { clip: 'groan', spelt: 'UUURGH', label: 'Who’s in pain', ask: 'Who’s in pain?', told: 'who was in pain', thing: 'somebody in pain' },
  { clip: 'chew', spelt: 'CHOMP CHOMP', label: 'Who’s chewing', ask: 'Who’s chewing?', told: 'who was chewing', thing: 'chewing' },
  { clip: 'spit', spelt: 'HOCK-TOO', label: 'What somebody spat at', ask: 'What’s somebody just spat at?', told: 'what somebody spat at', thing: 'spitting' },
];

/** "What's that noise?" Then everybody makes one. */
export const NOISE_WORDS: readonly string[] = ['What’s that noise?', 'What’s all that in the background?', 'Hold the phone up. I want to hear it.', 'What can I hear?', 'What’s going on behind you?'];

/** Somebody's shouted "BAAAARRY!" in the middle of a call. */
export const ROAR_ASKS: readonly Lie[] = [
  { label: 'Who shouted his name', ask: 'Who’s shouting his name?', told: 'who was shouting his name' },
  { label: 'What they cheered him for', ask: 'What are they cheering him for?', told: 'what they were cheering him for' },
  { label: 'How they know his name', ask: 'How does everybody there know his name?', told: 'how everybody there knows his name' },
  { label: 'The other Barry', ask: 'Oh, it’s a different Barry, is it? What does that one do?', told: 'what the other Barry does' },
  { label: 'What he’s stood on', ask: 'What’s he stood on?', told: 'what he was stood on' },
  { label: 'Where they’re carrying him', ask: 'Are they carrying him? Where to?', told: 'where they were carrying him' },
  { label: 'What he’d just done', ask: 'What’s he just done?', told: 'what he’d just done' },
  { label: 'What it means there', ask: 'I suppose “Barry” means something else there. What?', told: 'what “Barry” means there' },
  { label: 'Whether they do that a lot', ask: 'How often do they do that?', told: 'how often they do that' },
  { label: 'What they’re all drinking to', ask: 'What are they all celebrating?', told: 'what they were all celebrating' },
];

/** Closing time, and she starts with where he was. */
export const FROM_THE_TOP: readonly string[] = [
  'Start at the beginning. Where was he?',
  'From the top. Where was he?',
  'I’ve got a clean page. Where was he?',
  'Right. All of it, one more time. Where was he?',
];

/** Things she's already been told. `{who}` told her `{told}`, and now she's asking somebody else. */
export const CHECKS: readonly string[] = [
  '{who} told me {told}. Remind me.',
  '{who}’s already told me {told}. Now you tell me.',
  'I’ve written down {told}. What have I written?',
  'Let’s see if you and {who} agree on {told}.',
  'I asked {who} {told}. What was the answer?',
  'Let’s go back to {told}.',
];
/** Things she was told on another night. She doesn't throw a notebook away. */
export const OLD_NOTES: readonly string[] = [
  'This is out of the old notebook. {who} told me {told}. Remind me.',
  'I never throw a notebook away. {who} told me {told}. Say it again.',
  'You’ve all forgotten this one. I haven’t. {who} told me {told}. Go on.',
  'I’ve been reading my old notes in the bath. {who} told me {told}. What did I write?',
  'You thought I’d let this one go. {who} told me {told}. Well?',
];
/** The first thing in every old notebook. */
export const LAST_TIME: Lie = { label: 'Where he was last time', ask: 'Where was he last time?', told: 'where he was last time' };
/** The same, when it was somebody being Barry who told her. */
export const BARRY_SAID: readonly string[] = ['Barry told me himself {told}. Remind me.', 'I asked Barry {told}, and he told me. What did he say?'];
/** And when it's "Barry" she's asking. */
export const BARRY_WOULD_KNOW: readonly string[] = ['If you’re Barry, you’ll know {told}.', 'My Barry would know {told}.', 'The real Barry could tell me {told}.', 'Barry could tell me {told} in his sleep.'];
/** And when she's stood in front of him, and he's green. */
export const LINE_UP: readonly string[] = [
  'You’re very green, for a Barry. Tell me {told}.',
  'Barry hasn’t got tusks. Explain that, and then tell me {told}.',
  'Look me in the eye and tell me {told}.',
  'You’ve had your ears done. Tell me {told}.',
  'Is that a real moustache? Tell me {told}.',
  'You’ve got bigger hands than I remember. Tell me {told}.',
  'Barry can nearly spell his own name. Go on. Then tell me {told}.',
  'Barry walks with a limp. Let’s see it. Then tell me {told}.',
  'If you’re Barry, give us a kiss. No? Then tell me {told}.',
  'That’s Barry’s hat. Take it off, and tell me {told}.',
];
