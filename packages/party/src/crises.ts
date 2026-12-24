// The crises of Moat Means Moat (#83). Each is read out loud by one player, so they're written to be
// heard: short sentences, the daft bit last. `{crew}` is the delegation's orc names ("Krúg and Vrakk";
// always two or more). The bigotry is the orcs' and it's about the next valley, goblins, elves and geese:
// the joke is always on the orc saying it. No real peoples, nations or politicians.

export interface Plan {
  /** What the Chair picks, as an order. */
  label: string;
  /** Nobody wrecked it. */
  sorted: string;
  /** Somebody did. Never says who. */
  disaster: string;
}

export interface Crisis {
  id: string;
  headline: string;
  text: string;
  plans: [Plan, Plan];
}

export const CRISES: readonly Crisis[] = [
  {
    id: 'turnips',
    headline: 'Turnips stuck outside our own gate',
    text: 'Bad news, Cabinet. We’ve left the valley, and it turns out the valley is where the turnips were. Four hundred carts are queuing at the drawbridge. We can’t let them in, because we voted not to let things in. The queue is now so long it’s got its own mayor.',
    plans: [
      {
        label: 'Sneak the turnips in at night, when nobody’s feeling patriotic',
        sorted: 'Under cover of darkness, {crew} got all four hundred carts in. Officially these are fortress turnips. They were born here. They’ve got papers.',
        disaster: 'All going lovely, until somebody lit a lamp, sang the anthem and raised the drawbridge with six carts still on it. There’s turnip in the moat. There’s a mayor in the moat.',
      },
      {
        label: 'Grow our own. How hard can a turnip be?',
        sorted: 'After a hard week, {crew} have grown one turnip. It’s the size of a thumb. It’s been given a medal and a bodyguard.',
        disaster: 'Somebody planted them upside down. They’re coming up in the next valley, who are absolutely thrilled.',
      },
    ],
  },
  {
    id: 'passports',
    headline: 'New passports are the wrong colour',
    text: 'We promised every orc a proud new passport in fortress green. They’ve come back brown. They were green when we dipped them. Now the guards won’t let anyone in with a brown one, which would be fine, but the guards all popped out for a wee and they’ve got brown ones.',
    plans: [
      {
        label: 'Declare that brown is the new green',
        sorted: '{crew} went door to door telling orcs that grass is brown and always has been. By teatime people were crying about how green the mud looked.',
        disaster: 'Somebody also declared that left is the new right. Every cart in the fortress crashed by noon, in perfect patriotic order.',
      },
      {
        label: 'Paint them again, properly this time',
        sorted: 'Every passport is green. So are {crew}, the table, the dog and most of the soup. It’s the proudest soup we’ve ever had.',
        disaster: 'Somebody used invisible paint. We’ve issued nine hundred official pieces of nothing. The guards are still outside. It’s starting to rain.',
      },
    ],
  },
  {
    id: 'moat-left',
    headline: 'The moat has left',
    text: 'At dawn the moat was gone. There’s a wet patch, some boots, and a note that says, ‘You’re not the only one who can leave.’ Cabinet, the moat was the whole idea. Without a moat we’re just some lads in a building.',
    plans: [
      {
        label: 'Find the moat and say sorry to it',
        sorted: '{crew} found it sulking in a field and had a proper heart-to-heart with it. The moat’s back. It wants Thursdays off and to be called “Sir”.',
        disaster: 'It was going so well. Then somebody told the moat it had put on weight. The moat has moved in with the goblins and it’s never looked better.',
      },
      {
        label: 'Dig a new moat with a better attitude',
        sorted: '{crew} dug all night. The new moat’s only a foot deep, but it’s loyal, and it’s ours, and it’s mostly not wee.',
        disaster: 'Somebody drew the plans from memory. We’ve now got a moat on the inside. The bedrooms are lost. The fish seem happy.',
      },
    ],
  },
  {
    id: 'geese-landing',
    headline: 'Geese land in broad daylight',
    text: 'They came over at noon, in a V, which means somebody’s organising them. There are forty on the lawn. Coming over here. Laying our eggs. Hissing in a language that is, frankly, just hissing. One of them has already got a job at the bakery, and I’m told he’s very good.',
    plans: [
      {
        label: 'Send in a delegation to be very firm with them',
        sorted: '{crew} stood on the lawn and were firm for six hours. The geese left. Nobody’s mentioning that it was going-south season anyway.',
        disaster: 'Somebody brought bread. There are now nine thousand geese. They’ve elected a council. The bins have never been collected so promptly.',
      },
      {
        label: 'Disguise ourselves as a bigger goose',
        sorted: '{crew} in one enormous goose suit. The geese took one look and fled. The suit’s now third in line to the throne.',
        disaster: 'The back half of the goose went one way and the front half went the other. The geese watched it all. They’ve started doing impressions of us.',
      },
    ],
  },
  {
    id: 'elf-plumber',
    headline: 'Elf fixes every toilet, Cabinet furious',
    text: 'Last month an elf called Fenwillow fixed every toilet in the fortress. On time. Under budget. Wiped his feet. So obviously we threw him out, on principle. Cabinet, the big one’s blocked. The big one. You can hear it from the gate. It’s started to talk.',
    plans: [
      {
        label: 'Get the elf back without anyone saying sorry',
        sorted: '{crew} told Fenwillow he’d won a competition, and the prize was our toilet. He’s fixed it. He knew. He charged us double. Fair play to him.',
        disaster: 'Somebody told him it was “your lot’s” fault. He fixed the toilet, all right. It now flushes upwards.',
      },
      {
        label: 'Use a good honest orc plumber',
        sorted: '{crew} held Big Keith by the ankles while he did what had to be done. The big one runs clear. Keith’s seen things. Keith doesn’t speak now.',
        disaster: 'Somebody let go of Keith.',
      },
    ],
  },
  {
    id: 'goblins-happy',
    headline: 'Goblins next door having a lovely time',
    text: 'Reports from the wall. The goblins have got a cheese night. There’s bunting. There’s a little band. They’ve got a pond with a swan in it, and the swan’s happy. They were supposed to be sorry when we left. Cabinet, they haven’t noticed.',
    plans: [
      {
        label: 'Spy on the cheese night',
        sorted: '{crew} went in under a tablecloth and came back with everything: their plans, their secrets and about nine pounds of a really decent brie.',
        disaster: 'Somebody joined the band. He’s got a solo. The goblins have asked if we’d like to come again next week, and it was meant so kindly that three guards cried.',
      },
      {
        label: 'Have our own lovely time. Attendance is compulsory',
        sorted: '{crew} ran a festival with one balloon and a strict finish at half eight. Nobody died until the raffle. A triumph.',
        disaster: 'Somebody invited the bees. There’s no bunting left. There’s no eyebrows left. The goblins sent over a card.',
      },
    ],
  },
  {
    id: 'pies-on-cart',
    headline: 'Promise on side of cart was a promise',
    text: 'You’ll remember that during the campaign we painted a big cart. It said that if we left the valley, every orc would get three hundred and fifty pies a week. It was only a cart. But they’ve turned up, Cabinet. All of them. With plates.',
    plans: [
      {
        label: 'Say it was three hundred and fifty pies in total',
        sorted: '{crew} explained it slowly, with a chart upside down. The crowd did the sums, couldn’t, and went home full of pride and nothing else.',
        disaster: 'Somebody shouted, “And there’ll be gravy!” There isn’t any gravy, Cabinet. They’ve started looking at us the way they look at pies.',
      },
      {
        label: 'Find the pies. Do not ask what’s in the pies',
        sorted: '{crew} got the pies out on time. The crowd’s calling them the best pies in history. Four pigeons, one hat and a saddle are still missing.',
        disaster: 'Somebody asked what was in the pies. Then somebody answered.',
      },
    ],
  },
  {
    id: 'time',
    headline: 'Nobody knows what time it is',
    text: 'It turns out the clock belonged to the valley. We gave it back, on principle, with a rude note. Now nobody knows when anything is. The night watch has been on for four days. I’ve had breakfast six times. The baker’s just gone to bed forever.',
    plans: [
      {
        label: 'Launch Fortress Time. It’s always lunchtime',
        sorted: '{crew} painted both hands on twelve and nailed them down. Productivity’s gone, but nobody has ever been happier or wider.',
        disaster: 'Somebody nailed it at five to three in the morning. It’s been the worst part of the night for a week, and everybody’s thinking about their dad.',
      },
      {
        label: 'Steal the clock back',
        sorted: '{crew} got it home on a donkey. It bonged the whole way. Every guard in the valley politely pretended not to hear.',
        disaster: 'Somebody stole a sundial. We’ve put a lamp next to it. It says whatever time you’re standing in.',
      },
    ],
  },
  {
    id: 'helmet',
    headline: 'Warlord stuck in souvenir helmet',
    text: 'The Warlord tried on a souvenir independence helmet, and it won’t come off. It’s a child’s one. It plays the anthem. It’s got a little flag that goes up and down. He’s due to address the troops in an hour, and he’s asked me to say that he’s ‘fine’ and that he ‘can’t feel his chin’.',
    plans: [
      {
        label: 'Butter him',
        sorted: '{crew} used eleven pounds of butter and a run-up. It came off with a pop you could hear in the valley. He’s asked for the butter to be left on.',
        disaster: 'Somebody said butter, and somebody else heard glue. He’s now wearing the helmet, a tray, a curtain and most of a chair.',
      },
      {
        label: 'Make everybody wear one, so it looks deliberate',
        sorted: 'By noon {crew} had the whole army in tiny helmets. Nine hundred little flags going up and down together. The enemy’s surrendered. They were crying.',
        disaster: 'Nobody checked they came off. Nobody’s came off. All of them play the anthem. None of them start it at the same time.',
      },
    ],
  },
  {
    id: 'bucket-deal',
    headline: 'First trade deal is with a man with a bucket',
    text: 'After eleven months of talks, we’ve got our first trade deal. It’s with a man on a hill. He gets all our iron. In return, we get to look in his bucket. Now some orcs are asking whether it’s a good deal, and what’s in the bucket, and nobody here wrote it down.',
    plans: [
      {
        label: 'Go and look in the bucket. We’ve paid for it',
        sorted: '{crew} looked in the bucket for a full minute each. They won’t say what it was. They’ve all rung their mums.',
        disaster: 'Somebody looked in the bucket twice, without paying. We’re in a trade war with a man on a hill, and he’s got all our iron.',
      },
      {
        label: 'Renegotiate. We’re very good at this',
        sorted: '{crew} walked out four times and came back five. We’ve now got the bucket as well. It’s being toured round the schools.',
        disaster: 'Somebody blinked. The man now owns the west tower, all of our Wednesdays and a “share in the lads”.',
      },
    ],
  },
  {
    id: 'dragon-papers',
    headline: 'Dragon has no paperwork',
    text: 'There’s a dragon in the cellar. He’s lived here four hundred years. He’s on our flag. But he never filled in the form, so by our own rules he’s got to go home, and he says he is home, and he says it with quite a lot of fire.',
    plans: [
      {
        label: 'Help him fill in the form',
        sorted: '{crew} did it with him, one box at a time. Occupation: dragon. Hobbies: dragon. He cried when it was stamped. The desk’s gone, but it was a lovely moment.',
        disaster: 'Somebody told him to use capital letters and a black pen or start again. That was the west wing. We used to have a west wing.',
      },
      {
        label: 'Ask him to leave, very politely, from a distance',
        sorted: '{crew} shouted it through a pipe from two fields away. He’s agreed to go “for a bit”. He’ll be back for his birthday, and we’ve got to act surprised.',
        disaster: 'Somebody opened with, “Listen, lizard.” The flag’s been updated. It’s now just a picture of some smoke.',
      },
    ],
  },
  {
    id: 'citizen-test',
    headline: 'Whole fortress fails its own citizenship test',
    text: 'To keep the wrong sort out, we wrote a citizenship test. Question one: how many stones are in the wall? Question two: hum the second verse. As a formality, we all sat it ourselves. Cabinet, everybody failed. By law we’ve got to throw out the entire fortress by six o’clock.',
    plans: [
      {
        label: 'Make the test easier',
        sorted: 'The test’s now one question: “Orc?” {crew} marked them all by hand. We’ve got a pass rate of nearly two thirds.',
        disaster: 'Somebody made it harder. There’s a practical. The only one who’s passed is a goose, and he’s asking when he can start.',
      },
      {
        label: 'Steal the answers. From ourselves',
        sorted: '{crew} broke into our own safe with our own key and copied out every answer. We’re all citizens again. Nobody’s ever felt more at home.',
        disaster: 'Somebody got caught by our own guards, who are the best in the world and would not listen to reason. That’s half the Cabinet deported to the car park.',
      },
    ],
  },
  {
    id: 'anthem',
    headline: 'Our anthem turns out to be a goblin one',
    text: 'A scholar’s looked into our beloved anthem. The tune’s goblin. The words are goblin. It’s about a goblin called Pip who loves his wife. We’ve been crying at it for three hundred years. There’s a big ceremony tonight, and the band only knows the one song.',
    plans: [
      {
        label: 'Write a better one by tonight',
        sorted: '{crew} wrote “Oi, Fortress, Oi”. It’s got two words, sung nineteen times. There wasn’t a dry eye, or an unbroken window.',
        disaster: 'Somebody rhymed “fortress” with something that will haunt the ceremony forever. There were children there. There was a vicar.',
      },
      {
        label: 'Sing the old one, but angrily',
        sorted: '{crew} led it with fists clenched and veins out. It’s now about how much we hate Pip and his lovely wife. It’s never sounded better.',
        disaster: 'Somebody sang it beautifully. All four verses, in goblin. Pip was in the audience. He’s ninety. He says thank you.',
      },
    ],
  },
  {
    id: 'pub-dry',
    headline: 'The last pub runs dry',
    text: 'I need everyone to stay calm. The pub’s run out of beer. It turns out beer is made from hops, and hops come from the next valley, and we told the next valley to stick its hops up its arse. That was a very popular speech. People clapped. Those same people are now outside.',
    plans: [
      {
        label: 'Brew our own from whatever’s lying about',
        sorted: '{crew} made it out of moss, boots and hope. It’s called Old Sovereign. It tastes like a wet gate, and they’ve already ordered a second barrel.',
        disaster: 'Somebody used moat. The whole pub’s gone very quiet, and then very loud, and then very quiet again. Do not go in there.',
      },
      {
        label: 'Raid the valley’s brewery',
        sorted: '{crew} rolled eleven barrels home and only drank seven. The Warlord’s called it our finest hour. It took nine.',
        disaster: 'Somebody stopped to try a half. They’re still there. They’ve joined the quiz team. They’re top of the league.',
      },
    ],
  },
  {
    id: 'wall-inside-out',
    headline: 'Great new wall built inside out',
    text: 'The wall’s finished, and it’s magnificent. Forty feet high. Spikes all along it. The spikes point at us. The ladder’s on their side, the lock’s on their side, and there’s a small sign facing in that says ‘No Orcs’. The builder’s been paid, and he was in a hurry.',
    plans: [
      {
        label: 'Turn the fortress round to match',
        sorted: 'Everybody grabbed a corner. {crew} shouted “to me, to you” for nine hours. We’re now facing the other way and we can finally see the sea.',
        disaster: 'Somebody let go on the stairs. The fortress is upside down. The dungeon’s got a lovely view.',
      },
      {
        label: 'Say we meant it. It’s to keep us in, where it’s good',
        sorted: '{crew} sold it so well that there’s now a waiting list to be locked in. The next valley’s asking if we do weekends.',
        disaster: 'Somebody asked, out loud, “So are we in prison?” It’s gone right round the fortress. They’re digging a tunnel. It’s a good tunnel. We’re all in it.',
      },
    ],
  },
  {
    id: 'expert',
    headline: 'Expert found alive in cupboard',
    text: 'We thought we’d had enough of experts, and we thought we’d got rid of them all. But there was one in the cupboard, living on crackers. He says the big tower’s going to fall down on Thursday. He’s got drawings. He’s got a little model. Cabinet, I don’t want to panic anyone. It’s Thursday.',
    plans: [
      {
        label: 'Do exactly what the expert says',
        sorted: '{crew} followed every instruction and the tower’s still up. We’ve thanked him and put him back in the cupboard with better crackers.',
        disaster: 'Somebody held the drawings upside down. The tower’s perfectly safe. It’s everything else that’s fallen down.',
      },
      {
        label: 'Tell the tower to believe in itself',
        sorted: '{crew} stood underneath and clapped until dawn. It wobbled. It thought about it. It stayed. The expert’s having a lie-down.',
        disaster: 'Somebody leaned on it, to look casual. It fell towards the pub. It fell on the pub. The expert’s been very decent about it, which is worse.',
      },
    ],
  },
  {
    id: 'grans-kitchen',
    headline: 'New border goes through Gran’s kitchen',
    text: 'The new border’s been drawn, and there’s a problem. It goes through Gran’s kitchen. Her kettle’s in the fortress. Her teabags are in the next valley. She’s had to declare every biscuit since Tuesday. She’s now holding a rolling pin, and she’s asked for you by name.',
    plans: [
      {
        label: 'Move the border',
        sorted: '{crew} rubbed out the line and drew it round her. Gran’s kitchen is now an independent nation. She’s got an army. It’s us. We get a biscuit.',
        disaster: 'Somebody sneezed with the pencil in his hand. The border now goes round Gran, twice round the pond and straight through the Warlord’s bath.',
      },
      {
        label: 'Move Gran',
        sorted: '{crew} carried her across, still in the chair, still pouring. She said it was the nicest day out she’s had since the siege.',
        disaster: 'Somebody told her she was “being difficult”. We’ve lost two good lads and the use of the kitchen. She’s advancing on the gate.',
      },
    ],
  },
  {
    id: 'duck',
    headline: 'Duck arrested for being a small goose',
    text: 'The guards have made an arrest. They say it’s a goose. He says he’s a duck. He’s got a wife, he’s got a pond, he’s been here years. But that’s exactly what a goose would say. There’s a crowd outside. Half of them want him freed and the other half want him with orange sauce.',
    plans: [
      {
        label: 'Hold a fair trial',
        sorted: '{crew} heard all the evidence. He quacked. The court wept. He’s free, he’s had an apology, and he’s now the only one of us with a clean record.',
        disaster: 'Somebody shouted “HONK” to see what would happen. The judge honked. It turns out the judge is a goose. That’s eleven years of rulings.',
      },
      {
        label: 'Let him go and say it was a training exercise',
        sorted: '{crew} shook his wing and gave him a certificate. He’s framed it. He’s asked if there are any vacancies in the guard. He starts Monday.',
        disaster: 'Somebody had already started the sauce.',
      },
    ],
  },
  {
    id: 'fish',
    headline: 'We have taken back our fish. Both of them',
    text: 'We were promised that if we left, we’d get our fish back. We’ve got them back. There’s two. One’s called Graham. Graham isn’t well. Meanwhile, the whole fortress has put its best trousers on and come down to the moat for the Great Fish Supper.',
    plans: [
      {
        label: 'Make two fish feed nine hundred',
        sorted: '{crew} did it with batter. Mostly batter. All batter. Both fish are fine, and Graham did a speech.',
        disaster: 'Somebody told the crowd that Graham was “just resting”. They’ve started a vigil. There are candles. There’s a song about Graham. We can’t eat Graham now.',
      },
      {
        label: 'Charge them to look at the fish instead',
        sorted: '{crew} put up a rope and a sign saying “Majestic”. We’ve made more in a day than in a year of fishing. Graham’s got an agent.',
        disaster: 'Somebody tapped on the glass. There wasn’t any glass. It was Graham.',
      },
    ],
  },
  {
    id: 'sausage',
    headline: 'Next valley bans our sausage',
    text: 'The next valley’s banned the Fortress Sausage. They say that a sausage has got to have some meat in it. It’s bureaucracy gone mad. That sausage has been in this fortress for generations. That one there. That exact one. Nobody’s ever finished it.',
    plans: [
      {
        label: 'Put some meat in the sausage',
        sorted: '{crew} found some meat. It was tense, but it was meat. The valley’s ordered nine thousand. We’re going to need to find some more meat.',
        disaster: 'Somebody put a whole cow in one sausage. It’s the size of a corridor. It’s in the corridor. It’s blocking the corridor.',
      },
      {
        label: 'Call it something else and sell it anyway',
        sorted: 'It’s now called a “Heritage Tube”. {crew} have sold out twice. Posh people are putting it on little boards.',
        disaster: 'Somebody called it a “Moist Lad”. Nobody’s bought one. Nobody will look at us. We’ve had a letter from the word “moist”.',
      },
    ],
  },
  {
    id: 'west-wing',
    headline: 'West wing votes to leave the fortress',
    text: 'The west wing’s had a vote. They’re leaving. They say they’re sick of being told what to do by some distant lot in a different corridor. They want their own moat. We’d laugh, Cabinet, but the west wing’s where we keep the kitchen, and the beds, and the only door.',
    plans: [
      {
        label: 'Beg them to stay, but in a tough voice',
        sorted: '{crew} growled “please” for two hours. The west wing’s staying. They get their own flag, a small moat and first go on the bath.',
        disaster: 'Somebody said “You’ll be back” and slammed the door. It’s their door. We’re outside. We’re all outside.',
      },
      {
        label: 'Leave them first, so it looks like our idea',
        sorted: '{crew} announced it at dawn. The west wing panicked and rejoined by lunch. Nobody’s quite sure who’s left what, but there’s a bank holiday.',
        disaster: 'Now the kitchen’s left the west wing, and the oven’s left the kitchen. Somebody told them all it was “brilliant, honestly, go for it”.',
      },
    ],
  },
  {
    id: 'ghost-king',
    headline: 'Old king’s ghost says he’d have voted Stay',
    text: 'The ghost of the old king has turned up, and he’s livid. He built this fortress to be nearer the next valley. He liked them. He had a timeshare there. He’s floating through every meeting going ‘told you so’, and he’s right about most of it, and it’s really bringing the mood down.',
    plans: [
      {
        label: 'Get an exorcist in',
        sorted: '{crew} found one who does ghosts and gutters. The old king’s gone to a better place. It’s the timeshare. The gutters are immaculate.',
        disaster: 'Somebody read the spell backwards. All the old kings are here now. There’s eleven of them. They’ve formed a committee.',
      },
      {
        label: 'Convince him he voted Leave and forgot',
        sorted: '{crew} kept at it all night. By morning he was shouting about the goblins and asking where his bus was. He’s one of us now.',
        disaster: 'Somebody told him what the pies cost these days. He’s screaming, Cabinet. He won’t stop screaming. He’s in the walls.',
      },
    ],
  },
  {
    id: 'soap',
    headline: 'Valley will only trade with us if we wash',
    text: 'The next valley’s sent its terms. They’ll buy our iron, they’ll sell us their cheese, and all they ask is that we wash. They’ve sent a bar of soap. It’s been arrested. It’s in a cell. It smells of lavender, and two of the guards have had to be sent home.',
    plans: [
      {
        label: 'Wash one orc, on behalf of everybody',
        sorted: '{crew} drew lots, then drew a bath. He came up pink. He’s a different orc. He’s got cheekbones. The cheese arrives Friday.',
        disaster: 'Somebody dropped the soap in the moat. It’s all bubbles. It’s forty foot of bubbles. It’s through the gate. It’s so clean out there. We’re so scared.',
      },
      {
        label: 'Eat the soap, to show them who’s boss',
        sorted: '{crew} looked them dead in the eye and finished the lot. The valley’s signed. It was mainly pity, but a signature’s a signature.',
        disaster: 'Somebody had seconds. He’s been hiccuping bubbles into the peace talks. They’ve taken the cheese away. They’ve taken all the cheese away.',
      },
    ],
  },
  {
    id: 'rain',
    headline: 'Foreign rain falling on fortress roofs',
    text: 'It’s been brought to my attention that all our rain comes from the next valley. It comes over that hill, it lands on our roofs, it doesn’t knock, and it’s gone by morning. We voted for our own weather, Cabinet. What we’ve got is their weather, second-hand, and a damp patch shaped like a goblin.',
    plans: [
      {
        label: 'Blow it back over the hill',
        sorted: '{crew} got nine hundred orcs on the wall and counted to three. It worked. It’s raining on the goblins. We’re all quite light-headed.',
        disaster: 'Somebody sucked. That’s all the weather now, Cabinet. That’s everybody’s weather. That’s a cow.',
      },
      {
        label: 'Build one big roof over the lot',
        sorted: '{crew} did it with doors. It’s dry, it’s dark, and it’s ours. There’s no doors anywhere now, but you can’t have everything.',
        disaster: 'Somebody used the good umbrella and a “can-do attitude”. The can-do attitude came down on the market at about ten past two.',
      },
    ],
  },
];
