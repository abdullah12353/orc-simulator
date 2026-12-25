// Where Barry's supposed to be (#89). One of these is the story for the whole night: whoever answers Susan's
// first call picks it, and every lie after that has to fit. The players are orcs, so `orcs` is what they
// think the place is. Nobody at the table needs to know anything about it, and it's better if they don't.

/** Something Susan's asked about. What she was told, only the room remembers. */
export interface Lie {
  /** "His lunch". */
  label: string;
  /** How she asks it. */
  ask: string;
  /** What she's been told, to go after "Barry would know": "what he had for his lunch". */
  told: string;
  /** If it proves something was there that shouldn't have been, what: "a goose". The paper prints it. */
  thing?: string;
  /** Which player it's about, if it's about one of them. She asks somebody else. */
  about?: string;
}

export interface Cover {
  id: string;
  /** On the button, and on the stamp: "At the dentist". */
  at: string;
  /** What the orcs think that is. */
  orcs: string;
  /** Whoever's in charge there, for when she wants a word with him: "the dentist". */
  boss: string;
  asks: readonly [Lie, Lie, Lie, Lie];
  /** Noises that fit, to make with your mouth. */
  noises: readonly string[];
}

export const COVERS: readonly Cover[] = [
  {
    id: 'dentist',
    at: 'At the dentist',
    orcs: 'You pay a man to hurt your teeth. Skagrot does it for nothing.',
    boss: 'the dentist',
    asks: [
      { label: 'Which tooth', ask: 'Which tooth is it?', told: 'which tooth it was' },
      { label: 'What he’s having done', ask: 'He had them all out for his fiftieth. So what’s he having done?', told: 'what he’s having done' },
      { label: 'What sort of dentist', ask: 'What sort of dentist’s open at this time?', told: 'what sort of dentist it is' },
      { label: 'What the dentist said', ask: 'What did the dentist say when he looked in?', told: 'what the dentist said' },
    ],
    noises: ['You’re the drill.', 'You’re the man in the next chair.', 'You’re the spit sink.', 'You’re the sucky tube.', 'You’re the fish tank.', 'You’re Barry, being a brave boy.'],
  },
  {
    id: 'jury',
    at: 'On jury service',
    orcs: 'Twelve strangers decide if you did it. We just smell him.',
    boss: 'the judge',
    asks: [
      { label: 'What the man did', ask: 'What’s the man supposed to have done?', told: 'what the man’s supposed to have done' },
      { label: 'What he shouted at the judge', ask: 'What did Barry shout at the judge?', told: 'what he shouted at the judge' },
      { label: 'Whether he did it', ask: 'Well? Did he do it?', told: 'whether the man did it' },
      { label: 'The other eleven', ask: 'Where are the other eleven?', told: 'where the other eleven are' },
    ],
    noises: ['You’re the judge. Nobody’s listening.', 'You’re a witness, in tears.', 'You’re the murder weapon.', 'You’re eleven people sighing.', 'You’re the man who did it, whistling.', 'You’re the big doors.'],
  },
  {
    id: 'garden',
    at: 'At the garden centre',
    orcs: 'It’s outside, but they’ve put a roof on it and charged you for a scone.',
    boss: 'the manager',
    asks: [
      { label: 'What he wants in there', ask: 'We’ve not got a garden. What does he want in there?', told: 'what he wants with a garden centre' },
      { label: 'The gnome', ask: 'What did he say to the gnome?', told: 'what he said to the gnome' },
      { label: 'The greenhouse', ask: 'How did he get stuck in a greenhouse?', told: 'how he got stuck in the greenhouse' },
      { label: 'The trolley', ask: 'What’s he got on the trolley?', told: 'what he’s got on the trolley' },
    ],
    noises: ['You’re a strimmer.', 'You’re a water feature.', 'You’re a trolley with one bad wheel.', 'You’re a wind chime.', 'You’re a big bag of gravel, tipped out.', 'You’re a robin who’s seen too much.'],
  },
  {
    id: 'tip',
    at: 'At the tip',
    orcs: 'You drive your rubbish to a man, and he tells you it’s the wrong rubbish.',
    boss: 'the man in the hi-vis',
    asks: [
      { label: 'What he’s throwing away', ask: 'What’s he throwing away?', told: 'what he’s throwing away' },
      { label: 'What was in the skip', ask: 'What did he find in the big skip?', told: 'what he found in the big skip' },
      { label: 'Her good chair', ask: 'Where’s my good chair?', told: 'where my good chair is' },
      { label: 'The man in the hi-vis', ask: 'What’s the man in the hi-vis so upset about?', told: 'what the man in the hi-vis was upset about' },
    ],
    noises: ['You’re a skip.', 'You’re a lot of glass, going in the glass one.', 'You’re a van, reversing.', 'You’re a man in a hi-vis, saying no.', 'You’re a seagull with a nappy.', 'You’re a fridge, giving up.'],
  },
  {
    id: 'carpet',
    at: 'At the carpet warehouse',
    orcs: 'It’s a fortress, but soft.',
    boss: 'the salesman',
    asks: [
      { label: 'The colour', ask: 'What colour’s he gone for?', told: 'what colour he’s gone for' },
      { label: 'Which room it’s for', ask: 'We’ve got wood floors. Which room’s it for?', told: 'which room it’s for' },
      { label: 'The roll', ask: 'How long’s he been stuck in the roll?', told: 'how long he was stuck in the roll' },
      { label: 'The salesman', ask: 'What’s the salesman called? He always gets their names.', told: 'what the salesman’s called' },
    ],
    noises: ['You’re a carpet, being unrolled.', 'You’re a salesman who can smell money.', 'You’re a tape measure, snapping shut.', 'You’re a forklift.', 'You’re a staple gun.', 'You’re a man feeling a really good rug.'],
  },
  {
    id: 'christening',
    at: 'At a christening',
    orcs: 'They put a baby in the water, then they take it out again. Nobody’s told us why.',
    boss: 'the vicar',
    asks: [
      { label: 'Whose baby', ask: 'Whose baby is it?', told: 'whose baby it is' },
      { label: 'The baby’s name', ask: 'What are they calling it?', told: 'what they’ve called the baby' },
      { label: 'What he gave the baby', ask: 'What did Barry give it?', told: 'what he gave the baby' },
      { label: 'Who dropped it', ask: 'Who dropped it?', told: 'who dropped it' },
    ],
    noises: ['You’re the baby.', 'You’re the baby’s other end.', 'You’re the organ.', 'You’re the vicar, losing his place.', 'You’re an aunt, sniffing.', 'You’re a pew.'],
  },
  {
    id: 'van',
    at: 'Getting the van looked at',
    orcs: 'A man looks underneath and breathes in through his teeth. Then you give him your money.',
    boss: 'the mechanic',
    asks: [
      { label: 'What’s wrong with the van', ask: 'What’s wrong with it?', told: 'what’s wrong with the van' },
      { label: 'How much he wants', ask: 'How much does the man want for it?', told: 'how much the man wants for it' },
      { label: 'What was in the back', ask: 'What did they find in the back?', told: 'what they found in the back of the van' },
      { label: 'Whose van', ask: 'He sold that van in the spring. Whose is it?', told: 'whose van it is' },
    ],
    noises: ['You’re the van. You won’t start.', 'You’re a mechanic, breathing in through his teeth.', 'You’re a wheel, leaving.', 'You’re the radio. It’s stuck.', 'You’re a spanner, dropped down somewhere important.', 'You’re an exhaust with a hole in it.'],
  },
  {
    id: 'speed',
    at: 'On a speed awareness course',
    orcs: 'You go too fast, so they make you sit still for four hours.',
    boss: 'the instructor',
    asks: [
      { label: 'How fast', ask: 'How fast was he going?', told: 'how fast he was going' },
      { label: 'What he was driving', ask: 'He’s not got a licence. What was he driving?', told: 'what he was driving' },
      { label: 'The hurry', ask: 'What was the hurry?', told: 'what the hurry was' },
      { label: 'The whiteboard', ask: 'What’s he drawn on the whiteboard?', told: 'what he drew on the whiteboard' },
    ],
    noises: ['You’re a speed camera.', 'You’re a man reading out every word on the slide.', 'You’re the projector.', 'You’re eleven men, sulking.', 'You’re a plastic chair, scraping.', 'You’re a moped, going past the window.'],
  },
  {
    id: 'library',
    at: 'At the library',
    orcs: 'You take the books, but you’ve got to bring them back. So it isn’t looting. We checked.',
    boss: 'the librarian',
    asks: [
      { label: 'The book', ask: 'Which book’s he got?', told: 'which book he’s got' },
      { label: 'The fine', ask: 'How much does he owe them?', told: 'how much he owes the library' },
      { label: 'Why they want him to leave', ask: 'Why have they asked him to leave?', told: 'why they’ve asked him to leave' },
      { label: 'The margin', ask: 'What did he write in the margin?', told: 'what he wrote in the margin' },
    ],
    noises: ['You’re somebody saying shush.', 'You’re somebody else saying shush, louder.', 'You’re a man eating crisps as quietly as he can.', 'You’re a printer that’s had enough.', 'You’re a very old man, asleep.', 'You’re a big book, falling off the top shelf.'],
  },
  {
    id: 'zoo',
    at: 'At the zoo',
    orcs: 'It’s a prison for things that haven’t done anything.',
    boss: 'the zookeeper',
    asks: [
      { label: 'Which one he upset', ask: 'Which one’s he upset?', told: 'which animal he upset' },
      { label: 'What he fed them', ask: 'What’s he been feeding them?', told: 'what he’s been feeding them' },
      { label: 'The penguins', ask: 'How did he get in with the penguins?', told: 'how he got in with the penguins' },
      { label: 'One too many', ask: 'The zoo’s rung me. What do they mean, “one too many”?', told: 'what the zoo meant by “one too many”' },
    ],
    noises: ['You’re a lion, but it’s raining.', 'You’re a penguin, falling over.', 'You’re a monkey with somebody’s phone.', 'You’re a flamingo. Do your best.', 'You’re a zookeeper, running.', 'You’re an elephant who’s remembered something.'],
  },
  {
    id: 'baths',
    at: 'At the swimming baths',
    orcs: 'It’s a moat, but it’s warm and you’re meant to go in.',
    boss: 'the lifeguard',
    asks: [
      { label: 'What he’s swimming in', ask: 'What’s he wearing?', told: 'what he’s wearing to swim in' },
      { label: 'What he’s doing in there', ask: 'He can’t swim. What’s he doing in there?', told: 'what he’s doing in the pool' },
      { label: 'The whistle', ask: 'What’s the whistle for?', told: 'what the whistle was for' },
      { label: 'What they fished out', ask: 'What have they had to fish out?', told: 'what they had to fish out' },
    ],
    noises: ['You’re a whistle.', 'You’re a belly flop.', 'You’re a man running on a wet floor. Then you’re not.', 'You’re the wave machine.', 'You’re an echo. Echo. Echo.', 'You’re an armband, going down.'],
  },
  {
    id: 'opera',
    at: 'At the opera',
    orcs: 'A big man gets stabbed, and sings about it for an hour instead of lying down.',
    boss: 'the big singer',
    asks: [
      { label: 'What it’s about', ask: 'What’s it about?', told: 'what the opera was about' },
      { label: 'Who he went with', ask: 'Who’s he gone to the opera with?', told: 'who he went to the opera with' },
      { label: 'The stage', ask: 'How did he end up on the stage?', told: 'how he ended up on the stage' },
      { label: 'What he threw', ask: 'What did he throw?', told: 'what he threw' },
    ],
    noises: ['You’re the big singer, and you’ve been stabbed.', 'You’re a man unwrapping a sweet.', 'You’re a cello.', 'You’re the chorus. You’re all angry about something.', 'You’re the cymbals. You’ve waited two hours for this.', 'You’re a chandelier, coming loose.'],
  },
  {
    id: 'spa',
    at: 'At a spa',
    orcs: 'They boil you, and put vegetables on your eyes. It’s how you’d do a goblin.',
    boss: 'the beautician',
    asks: [
      { label: 'What he had waxed', ask: 'What’s he had waxed?', told: 'what he’s had waxed' },
      { label: 'The cucumber', ask: 'Where did he put the cucumber?', told: 'where he put the cucumber' },
      { label: 'Who’s paying', ask: 'Who’s paying for this?', told: 'who’s paying for the spa' },
      { label: 'What he smells of', ask: 'What does he smell of now?', told: 'what he smells of now' },
    ],
    noises: ['You’re a whale, singing.', 'You’re the pan pipes.', 'You’re a man being massaged too hard.', 'You’re bubbles.', 'You’re somebody whispering “relax”. He isn’t.', 'You’re a hot stone, going on.'],
  },
  {
    id: 'calais',
    at: 'Stuck at Calais',
    orcs: 'It’s the same sea as ours, but now you need a form for it.',
    boss: 'the man on passports',
    asks: [
      { label: 'What he was doing there', ask: 'What was he doing in Calais?', told: 'what he was doing in Calais' },
      { label: 'The sandwiches', ask: 'What was wrong with his sandwiches?', told: 'what was wrong with his sandwiches' },
      { label: 'The form', ask: 'Which form did he fill in wrong?', told: 'which form he filled in wrong' },
      { label: 'The queue', ask: 'He voted for that queue. What’s he shouting about?', told: 'what he was shouting at the queue' },
    ],
    noises: ['You’re a ferry, leaving without him.', 'You’re a man stamping passports.', 'You’re a four-mile queue.', 'You’re a sniffer dog. You’ve found the cheese.', 'You’re a lorry, letting its brakes off.', 'You’re a seagull with his sandwich.'],
  },
  {
    id: 'retreat',
    at: 'On a silent retreat',
    orcs: 'They pay to be quiet. We’ve offered Grizzock money for that.',
    boss: 'the head monk',
    asks: [
      { label: 'How long he lasted', ask: 'Barry? How long did he last?', told: 'how long he lasted' },
      { label: 'What he said when he cracked', ask: 'What did he say when he cracked?', told: 'what he said when he cracked' },
      { label: 'Who she’s talking to', ask: 'If it’s silent, who am I talking to?', told: 'who I was talking to' },
      { label: 'His hands', ask: 'What’s he been doing with his hands?', told: 'what he’s been doing with his hands' },
    ],
    noises: ['You’re a gong.', 'You’re a monk, tutting.', 'You’re a stomach. It’s been six hours.', 'You’re a bee.', 'You’re a man trying so hard not to laugh.', 'You’re a very small bell.'],
  },
  {
    id: 'marathon',
    at: 'Running a marathon',
    orcs: 'It’s running away, but nobody’s after you.',
    boss: 'the first-aider',
    asks: [
      { label: 'How far he got', ask: 'How far’s he got?', told: 'how far he got' },
      { label: 'What he’s dressed as', ask: 'What’s he dressed as?', told: 'what he’s dressed as' },
      { label: 'Who it’s in aid of', ask: 'Who’s it in aid of?', told: 'who it’s in aid of' },
      { label: 'Who’s carrying him', ask: 'Who’s carrying him?', told: 'who’s carrying him' },
    ],
    noises: ['You’re Barry’s knees.', 'You’re a starting pistol.', 'You’re a crowd, being kind.', 'You’re a man dressed as a rhino.', 'You’re a brass band, doing its best.', 'You’re an ambulance, going very slowly.'],
  },
  {
    id: 'funeral',
    at: 'At a funeral',
    orcs: 'The dead one gets the best seat, and then there’s ham.',
    boss: 'the undertaker',
    asks: [
      { label: 'Whose funeral', ask: 'Whose?', told: 'whose funeral it was' },
      { label: 'The speech', ask: 'What did he say in his speech?', told: 'what he said in his speech' },
      { label: 'What he dropped in the hole', ask: 'What did he drop in the hole?', told: 'what he dropped in the hole' },
      { label: 'Why everybody was laughing', ask: 'Why’s everybody laughing?', told: 'why everybody was laughing' },
    ],
    noises: ['You’re the organ. You’ve never been played before.', 'You’re a man crying who didn’t know him.', 'You’re a hearse that won’t start.', 'You’re a crow with perfect timing.', 'You’re a sausage roll, going in whole.', 'You’re the deceased. Keep it subtle.'],
  },
  {
    id: 'cakes',
    at: 'Judging a cake competition',
    orcs: 'You eat somebody’s best work in front of them, and tell them it’s dry.',
    boss: 'the runner-up',
    asks: [
      { label: 'Which cake won', ask: 'Which one won?', told: 'which cake won' },
      { label: 'The lemon drizzle', ask: 'What did he say about the lemon drizzle?', told: 'what he said about the lemon drizzle' },
      { label: 'What was in the trifle', ask: 'What did he find in the trifle?', told: 'what he found in the trifle' },
      { label: 'Who he made cry', ask: 'Who’s he made cry?', told: 'who he made cry' },
    ],
    noises: ['You’re a whisk.', 'You’re an oven timer, and nobody’s coming.', 'You’re a cake, dropped.', 'You’re whoever came second.', 'You’re a wasp in the jam.', 'You’re a man with his mouth full, being polite.'],
  },
  {
    id: 'driving',
    at: 'Taking his driving test',
    orcs: 'You drive round with a man who’s frightened of you, and he writes it all down.',
    boss: 'the examiner',
    asks: [
      { label: 'How many tests', ask: 'How many’s that now?', told: 'how many tests that makes' },
      { label: 'What he hit', ask: 'What did he hit?', told: 'what he hit' },
      { label: 'The examiner', ask: 'Where’s the examiner?', told: 'where the examiner is' },
      { label: 'Whose car', ask: 'Whose car is it?', told: 'whose car it is' },
    ],
    noises: ['You’re the gears.', 'You’re the examiner, praying.', 'You’re a lollipop man, jumping.', 'You’re the wipers. It isn’t raining.', 'You’re a horn that won’t stop.', 'You’re a wheelie bin, hit.'],
  },
  {
    id: 'blood',
    at: 'Giving blood',
    orcs: 'He’s just handing it over. Nobody even hit him.',
    boss: 'the nurse',
    asks: [
      { label: 'How much they took', ask: 'How much have they taken?', told: 'how much blood they took' },
      { label: 'The biscuit', ask: 'Which biscuit did he have?', told: 'which biscuit he had' },
      { label: 'What was in his blood', ask: 'What did they find in it?', told: 'what they found in his blood' },
      { label: 'Who caught him', ask: 'Who caught him when he went?', told: 'who caught him when he fainted' },
    ],
    noises: ['You’re a drip.', 'You’re a machine that goes ping.', 'You’re a nurse, looking for the vein.', 'You’re a man going down like a wardrobe.', 'You’re a biscuit tin, opening.', 'You’re Barry, and you’ve just seen the needle.'],
  },
  {
    id: 'choir',
    at: 'At choir practice',
    orcs: 'It’s a war cry, but they’ve all agreed on it.',
    boss: 'the choirmaster',
    asks: [
      { label: 'What they’re singing', ask: 'What are they singing?', told: 'what the choir was singing' },
      { label: 'High or low', ask: 'Is he one of the high ones or one of the low ones?', told: 'whether he’s high or low' },
      { label: 'What the choirmaster threw', ask: 'What did the choirmaster throw at him?', told: 'what the choirmaster threw at him' },
      { label: 'What they’ve got him wearing', ask: 'What have they got him wearing?', told: 'what they’ve got him wearing' },
    ],
    noises: ['You’re the high ones. All of them.', 'You’re the low ones. There’s only you.', 'You’re the one who came in early.', 'You’re a tuning fork.', 'You’re a piano, being hit.', 'You’re somebody’s nan, a beat behind.'],
  },
  {
    id: 'museum',
    at: 'At the museum',
    orcs: 'It’s loot, but they’ve put little signs on it.',
    boss: 'the guard',
    asks: [
      { label: 'What he broke', ask: 'What’s he broken?', told: 'what he broke' },
      { label: 'How old it was', ask: 'How old was it?', told: 'how old it was' },
      { label: 'The glass case', ask: 'What’s he doing in the glass case?', told: 'what he was doing in the glass case' },
      { label: 'The gift shop', ask: 'What’s he got from the gift shop?', told: 'what he got from the gift shop' },
    ],
    noises: ['You’re the alarm.', 'You’re a dinosaur. You’re only bones, but still.', 'You’re a vase. Then you’re not.', 'You’re a guard with squeaky shoes.', 'You’re a mummy who’s just been woken up.', 'You’re a school trip, licking things.'],
  },
  {
    id: 'boat',
    at: 'On a boat',
    orcs: 'It’s a floor, but you can’t trust it.',
    boss: 'the captain',
    asks: [
      { label: 'Whose boat', ask: 'Whose boat is it?', told: 'whose boat it is' },
      { label: 'Where it’s going', ask: 'Where’s it going?', told: 'where the boat’s going' },
      { label: 'The captain', ask: 'What’s he done with the captain?', told: 'what he’s done with the captain' },
      { label: 'What he caught', ask: 'What’s he caught?', told: 'what he caught' },
    ],
    noises: ['You’re the engine. You’re not well.', 'You’re a foghorn.', 'You’re somebody being sick, politely.', 'You’re a seagull with an opinion.', 'You’re a rope, creaking.', 'You’re Barry, over the side.'],
  },
  {
    id: 'wedding',
    at: 'At a wedding',
    orcs: 'Two people promise to be annoyed by each other, and then there’s a buffet.',
    boss: 'the groom',
    asks: [
      { label: 'Whose wedding', ask: 'Whose wedding?', told: 'whose wedding it is' },
      { label: 'What he shouted', ask: 'What did he shout when the vicar asked if anybody objected?', told: 'what he shouted when the vicar asked' },
      { label: 'The present', ask: 'What did he get them?', told: 'what he got them for a present' },
      { label: 'The cake', ask: 'What did he do to the cake?', told: 'what he did to the cake' },
    ],
    noises: ['You’re the bells.', 'You’re the DJ. This one’s for the lovers.', 'You’re an uncle, dancing.', 'You’re the best man’s microphone.', 'You’re a cork.', 'You’re somebody’s ex, at the back.'],
  },
  {
    id: 'boot',
    at: 'At a car boot sale',
    orcs: 'You sell a man your rubbish, buy his rubbish, and drive home happy.',
    boss: 'the man on the next table',
    asks: [
      { label: 'What he sold', ask: 'What’s he sold?', told: 'what he’s sold' },
      { label: 'Her sewing machine', ask: 'How much did he get for my sewing machine?', told: 'how much he got for my sewing machine' },
      { label: 'What he bought', ask: 'What’s he bought that we’ve already got?', told: 'what he bought that we’ve already got' },
      { label: 'The fight', ask: 'Who’s he had a fight with?', told: 'who he had a fight with' },
    ],
    noises: ['You’re a man who’ll give you a pound for it.', 'You’re a toy that won’t stop talking.', 'You’re a burger van.', 'You’re a folding table, folding.', 'You’re a box of broken clocks.', 'You’re somebody’s nan, haggling.'],
  },
  {
    id: 'pottery',
    at: 'At a pottery class',
    orcs: 'You make a bowl with a wonky side, and they say well done.',
    boss: 'the teacher',
    asks: [
      { label: 'What he made', ask: 'What’s he made?', told: 'what he’s made' },
      { label: 'The model', ask: 'Who’s the model?', told: 'who the model was' },
      { label: 'What exploded', ask: 'What’s exploded?', told: 'what exploded in the kiln' },
      { label: 'What it looked like', ask: 'What did the teacher say it looked like?', told: 'what the teacher said it looked like' },
    ],
    noises: ['You’re the wheel.', 'You’re wet clay, going wrong.', 'You’re a pot, exploding.', 'You’re the teacher, being kind.', 'You’re the kiln.', 'You’re Barry, getting it all over himself.'],
  },
  {
    id: 'toe',
    at: 'In A and E with his toe',
    orcs: 'They ask how it happened, and write it on a board so everybody can enjoy it.',
    boss: 'the doctor',
    asks: [
      { label: 'What he dropped on it', ask: 'What did he drop on it?', told: 'what he dropped on his toe' },
      { label: 'Which toe', ask: 'Which toe?', told: 'which toe it was' },
      { label: 'The wait', ask: 'How long have they told him to wait?', told: 'how long they told him to wait' },
      { label: 'The nurses', ask: 'What are the nurses laughing at?', told: 'what the nurses were laughing at' },
    ],
    noises: ['You’re the toe.', 'You’re a number being called. It isn’t his.', 'You’re a trolley, going past fast.', 'You’re a man with a saucepan on his head.', 'You’re a vending machine, keeping somebody’s pound.', 'You’re a doctor, saying “oh dear”.'],
  },
  {
    id: 'balloon',
    at: 'In a hot air balloon',
    orcs: 'They’ve set fire to a bag, and they’re stood underneath it.',
    boss: 'the pilot',
    asks: [
      { label: 'The rope', ask: 'Who let him hold the rope?', told: 'who let him hold the rope' },
      { label: 'What he threw out', ask: 'What did he throw out to go higher?', told: 'what he threw out to go higher' },
      { label: 'Where it came down', ask: 'Where’s it coming down?', told: 'where it came down' },
      { label: 'What he can see', ask: 'What can he see?', told: 'what he can see from up there' },
    ],
    noises: ['You’re the burner.', 'You’re a man who’s just looked down.', 'You’re a cow, getting nearer.', 'You’re a basket, creaking.', 'You’re the wind. You’ve got plans.', 'You’re a phone, going over the side.'],
  },
  {
    id: 'shop',
    at: 'Locked in the supermarket',
    orcs: 'It’s a building full of food, and the only guard’s called Josh.',
    boss: 'the security guard',
    asks: [
      { label: 'How he got locked in', ask: 'How did he get locked in?', told: 'how he got locked in' },
      { label: 'Which aisle', ask: 'Which aisle’s he sleeping in?', told: 'which aisle he’s sleeping in' },
      { label: 'What he’s eaten', ask: 'What’s he eaten?', told: 'what he’s eaten in there' },
      { label: 'The tannoy', ask: 'What did he say over the tannoy?', told: 'what he said over the tannoy' },
    ],
    noises: ['You’re a freezer.', 'You’re the till. There’s something in the bagging area.', 'You’re Barry on the tannoy.', 'You’re a shutter, coming down.', 'You’re forty tins, falling over.', 'You’re a floor polisher nobody’s holding.'],
  },
  {
    id: 'caravan',
    at: 'On a caravan holiday',
    orcs: 'It’s a house, but worse, and you drag it.',
    boss: 'the man next door',
    asks: [
      { label: 'Whose caravan', ask: 'Whose caravan?', told: 'whose caravan it is' },
      { label: 'The bit that folds out', ask: 'Who’s sleeping on the bit that folds out?', told: 'who’s sleeping on the bit that folds out' },
      { label: 'The toilet', ask: 'What’s he blocked the toilet with?', told: 'what he blocked the toilet with' },
      { label: 'What he reversed into', ask: 'What’s he reversed into?', told: 'what he reversed into' },
    ],
    noises: ['You’re rain on a thin roof.', 'You’re an awning, leaving.', 'You’re a kettle that’ll be twenty minutes.', 'You’re the man next door, who can hear everything.', 'You’re a gas bottle, hissing.', 'You’re a door that only shuts if you kick it.'],
  },
  {
    id: 'count',
    at: 'Counting votes in a sports hall',
    orcs: 'They pick a chief by writing it down. It takes all night, and nobody gets hit.',
    boss: 'the returning officer',
    asks: [
      { label: 'What they voted on', ask: 'What are they voting on?', told: 'what they were voting on' },
      { label: 'Who won', ask: 'Who won?', told: 'who won' },
      { label: 'What somebody drew', ask: 'What’s somebody drawn on theirs?', told: 'what somebody drew on theirs' },
      { label: 'Starting again', ask: 'How many times has he had to start again?', told: 'how many times he’s had to start again' },
    ],
    noises: ['You’re a big box of paper, tipped out.', 'You’re a man who’s lost count.', 'You’re eight hundred people, delighted.', 'You’re eight hundred people, not delighted.', 'You’re a microphone that’s too close.', 'You’re a basketball nobody’s put away.'],
  },
];
