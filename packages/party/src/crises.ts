// The crises in Moat Means Moat (#83, #104). There's a headline, one line about it, and two terrible plans. Whichever plan most of
// them go for is what happens, and it never goes well. The bigotry's the orcs' and it's about the next valley, goblins,
// elves and geese: the joke's always on the orc saying it. No real peoples, nations or politicians.

export interface Plan {
  /** On the button. */
  label: string;
  /** What came of it. */
  so: string;
}
export interface Crisis {
  id: string;
  headline: string;
  line: string;
  plans: readonly [Plan, Plan];
}

export const CRISES: readonly Crisis[] = [
  {
    id: 'turnips',
    headline: 'Turnips stuck outside our own gate',
    line: 'Four hundred carts of them, queuing at the drawbridge. The queue’s got its own mayor.',
    plans: [
      { label: 'Sneak the turnips in at night, when nobody’s feeling patriotic', so: 'All going lovely, until somebody lit a lamp, sang the anthem and raised the drawbridge with six carts still on it. There’s turnip in the moat. There’s a mayor in the moat.' },
      { label: 'Grow our own. How hard can a turnip be?', so: 'Somebody planted them upside down. They’re coming up in the next valley, who are absolutely thrilled.' },
    ],
  },
  {
    id: 'passports',
    headline: 'New passports are the wrong colour',
    line: 'We promised fortress green. They’ve come back brown. The guards have got brown ones as well.',
    plans: [
      { label: 'Declare that brown is the new green', so: 'Somebody also declared that left is the new right. Every cart in the fortress crashed by noon, in perfect patriotic order.' },
      { label: 'Paint them again, properly this time', so: 'Somebody used invisible paint. We’ve issued nine hundred official pieces of nothing. The guards are still outside. It’s starting to rain.' },
    ],
  },
  {
    id: 'moat-left',
    headline: 'The moat has left',
    line: 'It left a wet patch, some boots and a note. Without a moat we’re just some lads in a building.',
    plans: [
      { label: 'Find the moat and say sorry to it', so: 'It was going so well. Then somebody told the moat it had put on weight. The moat has moved in with the goblins and it’s never looked better.' },
      { label: 'Dig a new moat with a better attitude', so: 'Somebody drew the plans from memory. We’ve now got a moat on the inside. The bedrooms are lost. The fish seem happy.' },
    ],
  },
  {
    id: 'geese-landing',
    headline: 'Geese land in broad daylight',
    line: 'Forty of them, on the lawn, in a V. One’s already got a job at the bakery. He’s very good.',
    plans: [
      { label: 'Send in a delegation to be very firm with them', so: 'Somebody brought bread. There are now nine thousand geese. They’ve elected a council. The bins have never been collected so promptly.' },
      { label: 'Disguise ourselves as a bigger goose', so: 'The back half of the goose went one way and the front half went the other. The geese watched it all. They’ve started doing impressions of us.' },
    ],
  },
  {
    id: 'elf-plumber',
    headline: 'Elf fixes every toilet, Cabinet furious',
    line: 'So we threw him out, on principle. Now the big one’s blocked. It’s started to talk.',
    plans: [
      { label: 'Get the elf back without anyone saying sorry', so: 'Somebody told him it was “your lot’s” fault. He fixed the toilet, all right. It now flushes upwards.' },
      { label: 'Use a good honest orc plumber', so: 'Somebody let go of Keith.' },
    ],
  },
  {
    id: 'goblins-happy',
    headline: 'Goblins next door having a lovely time',
    line: 'They’ve got bunting. They’ve got a cheese night. They haven’t even noticed we left.',
    plans: [
      { label: 'Spy on the cheese night', so: 'Somebody joined the band. He’s got a solo. The goblins have asked if we’d like to come again next week, and it was meant so kindly that three guards cried.' },
      { label: 'Have our own lovely time. Attendance is compulsory', so: 'Somebody invited the bees. There’s no bunting left. There’s no eyebrows left. The goblins sent over a card.' },
    ],
  },
  {
    id: 'pies-on-cart',
    headline: 'Promise on side of cart was a promise',
    line: 'Three hundred and fifty pies a week, it said. Every orc in the fortress has turned up with a plate.',
    plans: [
      { label: 'Say it was three hundred and fifty pies in total', so: 'Somebody shouted, “And there’ll be gravy!” There isn’t any gravy, Cabinet. They’ve started looking at us the way they look at pies.' },
      { label: 'Find the pies. Do not ask what’s in the pies', so: 'Somebody asked what was in the pies. Then somebody answered.' },
    ],
  },
  {
    id: 'time',
    headline: 'Nobody knows what time it is',
    line: 'The clock belonged to the next valley. We gave it back. I’ve had breakfast six times.',
    plans: [
      { label: 'Launch Fortress Time. It’s always lunchtime', so: 'Somebody nailed it at five to three in the morning. It’s been the worst part of the night for a week, and everybody’s thinking about their dad.' },
      { label: 'Steal the clock back', so: 'Somebody stole a sundial. We’ve put a lamp next to it. It says whatever time you’re standing in.' },
    ],
  },
  {
    id: 'helmet',
    headline: 'Warlord stuck in souvenir helmet',
    line: 'It’s a child’s one. It plays the anthem. He says he’s fine, and he can’t feel his chin.',
    plans: [
      { label: 'Butter him', so: 'Somebody said butter, and somebody else heard glue. He’s now wearing the helmet, a tray, a curtain and most of a chair.' },
      { label: 'Make everybody wear one, so it looks deliberate', so: 'Nobody checked they came off. Nobody’s came off. All of them play the anthem. None of them start it at the same time.' },
    ],
  },
  {
    id: 'bucket-deal',
    headline: 'First trade deal is with a man with a bucket',
    line: 'He gets all our iron. We get to look in his bucket. Nobody wrote down what’s in it.',
    plans: [
      { label: 'Go and look in the bucket. We’ve paid for it', so: 'Somebody looked in the bucket twice, without paying. We’re in a trade war with a man on a hill, and he’s got all our iron.' },
      { label: 'Renegotiate. We’re very good at this', so: 'Somebody blinked. The man now owns the west tower, all of our Wednesdays and a “share in the lads”.' },
    ],
  },
  {
    id: 'dragon-papers',
    headline: 'Dragon has no paperwork',
    line: 'He’s lived in the cellar for four hundred years. He’s on the flag. He never filled in the form.',
    plans: [
      { label: 'Help him fill in the form', so: 'Somebody told him to use capital letters and a black pen or start again. That was the west wing. We used to have a west wing.' },
      { label: 'Ask him to leave, very politely, from a distance', so: 'Somebody opened with, “Listen, lizard.” The flag’s been updated. It’s now just a picture of some smoke.' },
    ],
  },
  {
    id: 'citizen-test',
    headline: 'Whole fortress fails its own citizenship test',
    line: 'We wrote it to keep the wrong sort out. By six o’clock we’ve got to throw out everybody.',
    plans: [
      { label: 'Make the test easier', so: 'Somebody made it harder. There’s a practical. The only one who’s passed is a goose, and he’s asking when he can start.' },
      { label: 'Steal the answers. From ourselves', so: 'Somebody got caught by our own guards, who are the best in the world and would not listen to reason. That’s half the Cabinet deported to the car park.' },
    ],
  },
  {
    id: 'anthem',
    headline: 'Our anthem turns out to be a goblin one',
    line: 'It’s about a goblin called Pip who loves his wife. We’ve been crying at it for three hundred years.',
    plans: [
      { label: 'Write a better one by tonight', so: 'Somebody rhymed “fortress” with something that will haunt the ceremony forever. There were children there. There was a vicar.' },
      { label: 'Sing the old one, but angrily', so: 'Somebody sang it beautifully. All four verses, in goblin. Pip was in the audience. He’s ninety. He says thank you.' },
    ],
  },
  {
    id: 'pub-dry',
    headline: 'The last pub runs dry',
    line: 'The hops came from the next valley. We told the next valley where to stick its hops.',
    plans: [
      { label: 'Brew our own from whatever’s lying about', so: 'Somebody used moat. The whole pub’s gone very quiet, and then very loud, and then very quiet again. Do not go in there.' },
      { label: 'Raid the valley’s brewery', so: 'Somebody stopped to try a half. They’re still there. They’ve joined the quiz team. They’re top of the league.' },
    ],
  },
  {
    id: 'wall-inside-out',
    headline: 'Great new wall built inside out',
    line: 'Forty feet high, and the spikes point at us. There’s a little sign that says “No Orcs”.',
    plans: [
      { label: 'Turn the fortress round to match', so: 'Somebody let go on the stairs. The fortress is upside down. The dungeon’s got a lovely view.' },
      { label: 'Say we meant it. It’s to keep us in, where it’s good', so: 'Somebody asked, out loud, “So are we in prison?” It’s gone right round the fortress. They’re digging a tunnel. It’s a good tunnel. We’re all in it.' },
    ],
  },
  {
    id: 'expert',
    headline: 'Expert found alive in cupboard',
    line: 'He says the big tower’s falling down on Thursday. He’s got drawings. It’s Thursday.',
    plans: [
      { label: 'Do exactly what the expert says', so: 'Somebody held the drawings upside down. The tower’s perfectly safe. It’s everything else that’s fallen down.' },
      { label: 'Tell the tower to believe in itself', so: 'Somebody leaned on it, to look casual. It fell towards the pub. It fell on the pub. The expert’s been very decent about it, which is worse.' },
    ],
  },
  {
    id: 'grans-kitchen',
    headline: 'New border goes through Gran’s kitchen',
    line: 'Her kettle’s here and her teabags are abroad. She’s got a rolling pin, and she’s asked for you by name.',
    plans: [
      { label: 'Move the border', so: 'Somebody sneezed with the pencil in his hand. The border now goes round Gran, twice round the pond and straight through the Warlord’s bath.' },
      { label: 'Move Gran', so: 'Somebody told her she was “being difficult”. We’ve lost two good lads and the use of the kitchen. She’s advancing on the gate.' },
    ],
  },
  {
    id: 'duck',
    headline: 'Duck arrested for being a small goose',
    line: 'He says he’s a duck. He’s got a wife and a pond. That’s exactly what a goose would say.',
    plans: [
      { label: 'Hold a fair trial', so: 'Somebody shouted “HONK” to see what would happen. The judge honked. It turns out the judge is a goose. That’s eleven years of rulings.' },
      { label: 'Let him go and say it was a training exercise', so: 'Somebody had already started the sauce.' },
    ],
  },
  {
    id: 'fish',
    headline: 'We have taken back our fish. Both of them',
    line: 'One’s called Graham. Graham isn’t well. Nine hundred orcs are here for the Great Fish Supper.',
    plans: [
      { label: 'Make two fish feed nine hundred', so: 'Somebody told the crowd that Graham was “just resting”. They’ve started a vigil. There are candles. There’s a song about Graham. We can’t eat Graham now.' },
      { label: 'Charge them to look at the fish instead', so: 'Somebody tapped on the glass. There wasn’t any glass. It was Graham.' },
    ],
  },
  {
    id: 'sausage',
    headline: 'Next valley bans our sausage',
    line: 'They say there’s got to be meat in it. That sausage has been in this fortress for generations.',
    plans: [
      { label: 'Put some meat in the sausage', so: 'Somebody put a whole cow in one sausage. It’s the size of a corridor. It’s in the corridor. It’s blocking the corridor.' },
      { label: 'Call it something else and sell it anyway', so: 'Somebody called it a “Moist Lad”. Nobody’s bought one. Nobody will look at us. We’ve had a letter from the word “moist”.' },
    ],
  },
  {
    id: 'west-wing',
    headline: 'West wing votes to leave the fortress',
    line: 'They want their own moat. It’s where we keep the kitchen, the beds and the only door.',
    plans: [
      { label: 'Beg them to stay, but in a tough voice', so: 'Somebody said “You’ll be back” and slammed the door. It’s their door. We’re outside. We’re all outside.' },
      { label: 'Leave them first, so it looks like our idea', so: 'Now the kitchen’s left the west wing, and the oven’s left the kitchen. Somebody told them all it was “brilliant, honestly, go for it”.' },
    ],
  },
  {
    id: 'ghost-king',
    headline: 'Old king’s ghost says he’d have voted Stay',
    line: 'He’s floating through every meeting going “told you so”. He had a timeshare over there.',
    plans: [
      { label: 'Get an exorcist in', so: 'Somebody read the spell backwards. All the old kings are here now. There’s eleven of them. They’ve formed a committee.' },
      { label: 'Convince him he voted Leave and forgot', so: 'Somebody told him what the pies cost these days. He’s screaming, Cabinet. He won’t stop screaming. He’s in the walls.' },
    ],
  },
  {
    id: 'soap',
    headline: 'Valley will only trade with us if we wash',
    line: 'They’ve sent a bar of it. It’s been arrested. Two of the guards have had to go home.',
    plans: [
      { label: 'Wash one orc, on behalf of everybody', so: 'Somebody dropped the soap in the moat. It’s all bubbles. It’s forty foot of bubbles. It’s through the gate. It’s so clean out there. We’re so scared.' },
      { label: 'Eat the soap, to show them who’s boss', so: 'Somebody had seconds. He’s been hiccuping bubbles into the peace talks. They’ve taken the cheese away. They’ve taken all the cheese away.' },
    ],
  },
  {
    id: 'rain',
    headline: 'Foreign rain falling on fortress roofs',
    line: 'It comes over the hill, it doesn’t knock, and it lands on our roofs. We voted for our own weather.',
    plans: [
      { label: 'Blow it back over the hill', so: 'Somebody sucked. That’s all the weather now, Cabinet. That’s everybody’s weather. That’s a cow.' },
      { label: 'Build one big roof over the lot', so: 'Somebody used the good umbrella and a “can-do attitude”. The can-do attitude came down on the market at about ten past two.' },
    ],
  },
];
