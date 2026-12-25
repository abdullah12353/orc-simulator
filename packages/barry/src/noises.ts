// Noises that shouldn't be there (#89). Everyone else in the pub does the background for whoever's on the
// phone, and one of them's been given one of these. She always hears that one.
import type { Lie } from './covers.ts';

export interface Noise extends Lie {
  id: string;
  /** What it says on the phone of whoever's got to make it. */
  card: string;
  thing: string;
  /** Covers where nobody would think twice about it. */
  fits?: readonly string[];
}

export const WRONG: readonly Noise[] = [
  { id: 'goose', card: 'You’re a goose, and you’re livid.', label: 'The goose', ask: 'Why’s there a goose?', told: 'why there was a goose', thing: 'a goose', fits: ['zoo'] },
  { id: 'darts', card: 'You’re a man who’s just won at darts.', label: 'The darts', ask: 'Who’s just won at darts?', told: 'who won at darts', thing: 'a darts match' },
  { id: 'goat', card: 'You’re a goat, eating something you shouldn’t.', label: 'What the goat ate', ask: 'What’s that goat eating?', told: 'what the goat was eating', thing: 'a goat', fits: ['zoo'] },
  { id: 'cannon', card: 'You’re a cannon.', label: 'The cannon', ask: 'Who’s firing a cannon?', told: 'who was firing the cannon', thing: 'a cannon' },
  { id: 'window', card: 'You’re a man going out of a window.', label: 'Who went out of the window', ask: 'Who’s just gone out of the window?', told: 'who went out of the window', thing: 'a man going out of a window' },
  { id: 'stairs', card: 'You’re a horse on a staircase.', label: 'The horse on the stairs', ask: 'What’s a horse doing on the stairs?', told: 'what the horse was doing on the stairs', thing: 'a horse on the stairs', fits: ['zoo'] },
  { id: 'chicken', card: 'You’re a chicken with a secret.', label: 'The chicken', ask: 'What’s that chicken trying to tell us?', told: 'what the chicken was trying to tell us', thing: 'a chicken', fits: ['zoo'] },
  { id: 'crowd', card: 'You’re a crowd, and somebody’s trousers have just come down.', label: 'Whose trousers', ask: 'Whose trousers have come down?', told: 'whose trousers came down', thing: 'some trousers coming down' },
  { id: 'chainsaw', card: 'You’re a chainsaw.', label: 'What he’s sawing', ask: 'What’s he sawing?', told: 'what he was sawing', thing: 'a chainsaw' },
  { id: 'owl', card: 'You’re an owl with bad news.', label: 'The owl', ask: 'What does that owl want?', told: 'what the owl wanted', thing: 'an owl', fits: ['zoo'] },
  { id: 'fruit', card: 'You’re a fruit machine, paying out.', label: 'What he’s won', ask: 'That’s a fruit machine. What’s he won?', told: 'what he won', thing: 'a fruit machine' },
  { id: 'orders', card: 'You’re the bell for last orders.', label: 'The bell', ask: 'What’s that bell for?', told: 'what the bell was for', thing: 'a bell for last orders', fits: ['retreat', 'wedding'] },
  { id: 'bagpipes', card: 'You’re some bagpipes, falling down the stairs.', label: 'The bagpipes', ask: 'Who’s brought bagpipes?', told: 'who brought the bagpipes', thing: 'bagpipes' },
  { id: 'pig', card: 'You’re a pig who’s got out, and you’re loving it.', label: 'The pig', ask: 'Whose pig is that?', told: 'whose pig it was', thing: 'a pig', fits: ['zoo'] },
  { id: 'icecream', card: 'You’re an ice cream van in the wrong field.', label: 'The ice cream van’s business', ask: 'What’s an ice cream van doing there?', told: 'what the ice cream van was doing there', thing: 'an ice cream van', fits: ['zoo', 'boot'] },
  { id: 'ghost', card: 'You’re a ghost with a cold.', label: 'The ghost', ask: 'That was a ghost. Who did it use to be?', told: 'who the ghost used to be', thing: 'a ghost' },
  { id: 'wolf', card: 'You’re a very polite wolf.', label: 'The wolf', ask: 'What did that wolf just ask for?', told: 'what the wolf asked for', thing: 'a wolf', fits: ['zoo'] },
  { id: 'helicopter', card: 'You’re a helicopter, landing.', label: 'The helicopter', ask: 'Who’s come in a helicopter?', told: 'who came in the helicopter', thing: 'a helicopter' },
  { id: 'parrot', card: 'You’re a parrot who knows too much.', label: 'The parrot', ask: 'What’s that parrot saying?', told: 'what the parrot was saying', thing: 'a parrot', fits: ['zoo'] },
  { id: 'bull', card: 'You’re a bull in a very small room.', label: 'The bull', ask: 'Who let the bull in?', told: 'who let the bull in', thing: 'a bull', fits: ['zoo'] },
  { id: 'train', card: 'You’re a train, and you’re indoors.', label: 'The train', ask: 'Where’s that train going?', told: 'where the train was going', thing: 'a train' },
  { id: 'grunting', card: 'You’re two orcs, arm-wrestling.', label: 'The grunting', ask: 'What’s all that grunting?', told: 'what the grunting was', thing: 'a lot of grunting' },
  { id: 'hot', card: 'You’re a man who’s sat on something hot.', label: 'What he sat on', ask: 'What’s he just sat on?', told: 'what he sat on', thing: 'a man who’d sat on something hot' },
  { id: 'duck', card: 'You’re a duck, and you’re in charge.', label: 'The duck', ask: 'What’s that duck telling everybody?', told: 'what the duck was telling everybody', thing: 'a duck', fits: ['zoo'] },
  { id: 'bouncy', card: 'You’re a bouncy castle, going down.', label: 'The bouncy castle', ask: 'Who’s popped the bouncy castle?', told: 'who popped the bouncy castle', thing: 'a bouncy castle' },
  { id: 'snoring', card: 'You’re Barry, snoring.', label: 'The snoring', ask: 'I know that snore. Who’s that snoring?', told: 'who was snoring', thing: 'somebody snoring', fits: ['library'] },
  { id: 'motorbike', card: 'You’re a very small motorbike.', label: 'The motorbike', ask: 'Who’s on that motorbike?', told: 'who was on the motorbike', thing: 'a very small motorbike', fits: ['speed'] },
  { id: 'frogs', card: 'You’re a choir of frogs.', label: 'The frogs', ask: 'How many frogs is that?', told: 'how many frogs there were', thing: 'frogs', fits: ['zoo', 'choir'] },
  { id: 'swords', card: 'You’re a sword fight. Both swords.', label: 'The sword fight', ask: 'Who’s he fighting?', told: 'who he was fighting', thing: 'a sword fight' },
  { id: 'fish', card: 'You’re a man selling fish.', label: 'The fish', ask: 'Who’s buying fish at this time of night?', told: 'who was buying the fish', thing: 'a man selling fish', fits: ['boot'] },
  { id: 'thunder', card: 'You’re thunder, indoors.', label: 'The thunder', ask: 'Why’s there thunder indoors?', told: 'why there was thunder indoors', thing: 'thunder, indoors' },
  { id: 'auction', card: 'You’re an auctioneer, and it’s going well.', label: 'The auction', ask: 'What’s he bidding on?', told: 'what he was bidding on', thing: 'an auction' },
  { id: 'getaway', card: 'You’re a getaway car that won’t start.', label: 'The getaway car', ask: 'Who’s trying to get away?', told: 'who was trying to get away', thing: 'a getaway car', fits: ['van'] },
  { id: 'bath', card: 'You’re a man singing in the bath.', label: 'Who’s in the bath', ask: 'Who’s in the bath?', told: 'who was in the bath', thing: 'somebody in the bath', fits: ['spa', 'baths'] },
  { id: 'robot', card: 'You’re a robot who’s just had his heart broken.', label: 'The robot', ask: 'What’s that robot so upset about?', told: 'what the robot was so upset about', thing: 'a robot' },
  { id: 'villain', card: 'You’re a villain, and it’s all going to plan.', label: 'The laughing', ask: 'Who’s laughing like that?', told: 'who was laughing like that', thing: 'an evil laugh' },
  { id: 'rocket', card: 'You’re a rocket, taking off.', label: 'The rocket', ask: 'Who’s on that rocket?', told: 'who was on the rocket', thing: 'a rocket' },
  { id: 'monkey', card: 'You’re a monkey with the car keys.', label: 'The monkey', ask: 'Who gave the car keys to a monkey?', told: 'who gave the car keys to a monkey', thing: 'a monkey with the car keys', fits: ['zoo'] },
  { id: 'stampede', card: 'You’re a stampede.', label: 'The stampede', ask: 'What are they all running from?', told: 'what everybody was running from', thing: 'a stampede', fits: ['marathon'] },
  { id: 'ferret', card: 'You’re a man with a ferret down his trousers.', label: 'What’s down his trousers', ask: 'What’s he got down his trousers?', told: 'what he’s got down his trousers', thing: 'something down his trousers' },
  { id: 'invasion', card: 'You’re a boatload of Vikings.', label: 'The invasion', ask: 'Who’s invading?', told: 'who was invading', thing: 'an invasion' },
  { id: 'vicar', card: 'You’re a vicar who’s hit his thumb with a hammer.', label: 'The vicar’s thumb', ask: 'What’s that vicar done to himself?', told: 'what the vicar did to himself', thing: 'a vicar in pain', fits: ['christening', 'wedding', 'funeral'] },
  { id: 'sheep', card: 'You’re a sheep, asking for the manager.', label: 'The sheep', ask: 'What’s that sheep’s problem?', told: 'what the sheep’s problem was', thing: 'a sheep', fits: ['zoo'] },
  { id: 'drums', card: 'You’re a man falling into a drum kit.', label: 'Who fell in the drums', ask: 'Who’s fallen in the drums?', told: 'who fell in the drums', thing: 'a man in a drum kit' },
  { id: 'fanfare', card: 'You’re a fanfare. Somebody very important’s come in.', label: 'Who came in', ask: 'That was a fanfare. Who’s just come in?', told: 'who the fanfare was for', thing: 'a fanfare', fits: ['wedding'] },
  { id: 'tank', card: 'You’re a tank, trying to park.', label: 'The tank', ask: 'Who’s parking a tank?', told: 'who was parking the tank', thing: 'a tank' },
  { id: 'cuckoo', card: 'You’re a cuckoo clock with a grudge.', label: 'The cuckoo clock', ask: 'What’s wrong with that clock?', told: 'what was wrong with the clock', thing: 'a cuckoo clock' },
  { id: 'cow', card: 'You’re a cow, and somebody’s just told you.', label: 'The cow', ask: 'What’s somebody told that cow?', told: 'what somebody told the cow', thing: 'a cow', fits: ['zoo', 'balloon'] },
];
