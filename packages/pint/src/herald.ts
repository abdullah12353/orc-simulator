// The morning's Gutter Herald: a front page made out of what this lot actually did last night. It never swears and it
// never laughs. Everything a round thought was worth noting comes through here as a Note, and the worst of them's the lead.
import { dice, type MiniId, type Note, type PlayerId } from './mini.ts';
import { times } from './words.ts';

export interface Story {
  head: string;
  body: string;
  who: PlayerId | null;
}
export interface Paper {
  price: string;
  weather: string;
  lead: Story & { kicker: string };
  stories: Story[];
  barry: string;
  ads: string[];
  correction: string;
  /** One for each of them, which only his own phone puts at the top. */
  yours: Record<PlayerId, string>;
}

/** How bad it was, and how it's put. `{who}`, `{n}`, `{times}`, `{what}` and `{other}`. */
interface Angle {
  worst: number;
  heads: readonly string[];
  bodies: readonly string[];
}
const ANGLES: Readonly<Record<string, Angle>> = {
  'milk-susan': {
    worst: 100,
    heads: ['{who} HITS SUSAN WITH MILKSHAKE. FUNERAL FRIDAY', 'LOCAL MAN MILKSHAKES WRONG WOMAN'],
    bodies: ['Witnesses say she didn’t raise her voice, which they describe as “the worst bit”. {who} is not expected to be allowed near dairy again.', 'She wrote something down. {who} has asked for police protection. The police have asked for some as well.'],
  },
  'harbour-rwanda': {
    worst: 62,
    heads: ['{who} SPENDS £{n} MILLION SENDING BOATS TO AIRPORT', '£{n} MILLION SCHEME “WORKING”, SAYS {who}, POINTING AT NOTHING'],
    bodies: ['No plane has taken off. All the boats came back, each with its own lawyer. {who} called it value for money, but wouldn’t say whose.', 'For the same price the harbour could have had a hospital, or {n} million sausage rolls. {who} says he did ask about the sausage rolls.'],
  },
  'harbour-sank': {
    worst: 78,
    heads: ['BARRY’S BOAT SENT BACK TO SEA BY {who}', '“THAT WAS ME BOAT”: HARBOUR MASTER {who} UNMOVED'],
    bodies: ['The boat, which Barry has been looking for since 2016, was within ten feet of him. {who} said rules are rules. They weren’t.', 'Barry watched it go with one hand on his heart and the other on his pint. {who} waved at it.'],
  },
  'harbour-barry': {
    worst: 34,
    heads: ['BARRY REUNITED WITH BOAT. BOAT NOT KEEN', '{who} FINDS BARRY’S BOAT'],
    bodies: ['Barry wept, kissed the hull, and lost it again within the hour. {who} has been offered a free holiday on it, and has declined.'],
  },
  'harbour-bote': {
    worst: 58,
    heads: ['ORC ADMITTED TO COUNTRY AS “BARRY”', '{who} LETS SKAGROT IN. WE’VE ALL GOT TO LIVE WITH IT'],
    bodies: ['He got through {times}, in a boat marked BARRYS BOTE. {who} says his paperwork was in order. His paperwork was a leaf.'],
  },
  'harbour-wrong': {
    worst: 26,
    heads: ['{who} DEFIES OWN REGULATIONS {n} TIMES', 'HARBOUR IN CHAOS. {who} BLAMES CHEESE'],
    bodies: ['An inquiry has found the rules were clear, and that {who} was not. He’ll be made a lord.'],
  },
  'milk-barry': {
    worst: 55,
    heads: ['BARRY’S SHIRT: {who} QUESTIONED', 'BARMAN’S FRIEND SOAKED {n} TIMES IN OWN PUB'],
    bodies: ['It was his going-home shirt. He’s been saving it for nine years. Barry says he can’t go home now, and has thanked {who} personally.'],
  },
  'milk-umbrella': {
    worst: 44,
    heads: ['{who} DEFEATED BY UMBRELLA', 'MAN THROWS MILKSHAKE AT SELF {n} TIMES'],
    bodies: ['Experts have confirmed that an umbrella works in both directions. {who} disputes this, and is sticky.'],
  },
  'milk-nigel': {
    worst: 36,
    heads: ['NIGEL RESIGNS AFTER MILKSHAKE. NIGEL BACK AFTER TOWEL', '{who} HITS POLITICIAN {n} TIMES. POLITICIAN STANDS AGAIN'],
    bodies: ['He stepped down at 9.14 and was back by 9.15, in a different window. {who} says he’ll keep throwing until one of them gives up.'],
  },
  'milk-krug': {
    worst: 30,
    heads: ['ORC THANKS {who} FOR FREE MILKSHAKES'],
    bodies: ['Krúg caught {n} in his mouth. He believed it was a promotion. {who} has been added to his Christmas card, of which there is one.'],
  },
  'milk-missed': { worst: 18, heads: ['{who} MISSES EVERYTHING', 'WALL HIT {n} TIMES. WALL “SHAKEN”'], bodies: ['Most of {who}’s milkshakes landed on a wall that had done nothing wrong. A vigil will be held.'] },
  'pour-spilled': { worst: 33, heads: ['FLOOD WARNING AS {who} PULLS PINT', '{who} POURS BEER ON FLOOR. CARPET SERVED FIRST'], bodies: ['Sandbags were laid by the fruit machine. The carpet’s been over the limit since ten o’clock, and shouldn’t drive.'] },
  'pour-perfect': { worst: 38, heads: ['{who} PULLS PERFECT PINT. GROWN MEN WEEP', 'PERFECT PINT SEEN IN PUB'], bodies: ['Barry asked for a minute’s silence and got nearly four seconds. The pint has been listed by English Heritage. Mudgut has drunk it.'] },
  'pour-awful': { worst: 40, heads: ['{who}’S PINT TAKEN AWAY FOR TESTS', '“IT WAS LOOKING AT ME”: CUSTOMER ON {who}’S PINT'], bodies: ['Of the pints he served, {n} were described as “technically a crime”. One of them has been released into the wild.'] },
  'pour-pints': { worst: 12, heads: ['{who} SERVES {n} PINTS, SOME OF THEM ON PURPOSE'], bodies: ['He’s been offered a job behind the bar. The bar has asked not to be named.'] },
  'spin-whopper': {
    worst: 72,
    heads: ['“{what}” SAYS {who}. NOBODY CHECKS', 'MINISTER {who} TELLS WHOPPER, IS BELIEVED'],
    bodies: ['He told the House: “{what}” Not one person asked a follow-up question. He’ll be made Chancellor.', '“{what}” It wasn’t true. It isn’t possible. It’s now policy.'],
  },
  'spin-caught': { worst: 48, heads: ['LIAR {who} “MISREMEMBERED”', '{who} CAUGHT LYING {n} TIMES. OFFERED OWN RADIO SHOW'], bodies: ['He says his words were taken out of context by people who’d heard all of them.'] },
  'spin-honest': { worst: 46, heads: ['{who} TELLS TRUTH. COUNTRY NOT READY', 'HONEST POLITICIAN FOUND, SHOUTED AT'], bodies: ['{who} said something true and was called a liar to his face. He’s promised it won’t happen again.'] },
  'spin-uturn': { worst: 60, heads: ['{who} U-TURNS SO HARD HE MEETS HIMSELF', '“I NEVER SAID THAT,” SAYS {who}, ON TAPE'], bodies: ['Asked what his policy was, {who} named a different one. Both have now been cancelled, and replaced with a flag.'] },
  'hide-found': {
    worst: 50,
    heads: ['BARRY FOUND IN {what}', 'WIFE’S SEARCH ENDS AT {what}'],
    bodies: ['{who} had put him there himself, {n} seconds earlier, and says he’d “do it again”. Barry says he was only having a look round.'],
  },
  'hide-safe': {
    worst: 42,
    heads: ['BARRY STILL MISSING. {what} “SEEMED NERVOUS”', '{who} HIDES GROWN MAN IN PLAIN SIGHT'],
    bodies: ['He was in {what} the whole time, humming. {who} has been recruited by MI5, who can’t find him either.'],
  },
  'hide-blurted': { worst: 45, heads: ['HIDING MAN SHOUTS “I’M NOT HERE”', 'BARRY GIVES SELF AWAY {n} TIMES'], bodies: ['Police describe the suspect as large, sincere and unable to stop talking. {who} was supposed to be shushing him.'] },
  'roll-best': { worst: 28, heads: ['{who} SELLS SAUSAGE ROLL FOR £{pounds}', 'SAUSAGE ROLL HITS £{pounds}. {who} RETIRES'], bodies: ['It was a bit cold and somebody had licked it. Rishi called it proof the plan’s working. He didn’t say which plan.'] },
  'roll-held': { worst: 52, heads: ['{who} LOSES EVERYTHING IN PASTRY CRASH', 'LETTUCE OUTLASTS {who}'], bodies: ['He held on {times}, against the advice of a lettuce. He says he’s in it for the long term. It’s now a crumb.'] },
  'roll-panic': { worst: 31, heads: ['{who} CRASHES ECONOMY TO ANNOY MATE'], bodies: ['The Bank of England has traced the panic to one man poking a telephone. He says it was “worth it for his face”.'] },
  'order-thrown': { worst: 47, heads: ['{who} THROWN OUT OF PARLIAMENT {n} TIMES', '“ORDER,” SAYS SPEAKER. “NO,” SAYS {who}'], bodies: ['He was carried out by the ears, still shouting about a stool. The Speaker, who is Krúg, has never been happier.'] },
  'order-shouts': { worst: 14, heads: ['BAR STOOL AWARDED TO {who} AFTER SHOUTING'], bodies: ['He said “mine” so many times that the House agreed, out of tiredness. The stool’s got a wobble. They’ve started another debate.'] },
  turnips: { worst: 32, heads: ['{who} ROBS GOOSE', 'GOOSE MUGGED FOR TURNIPS'], bodies: ['It’d stolen them first, from a man who’d stolen them from another goose. {who}’s been warned that it’s got his address.'] },
  caught: { worst: 57, heads: ['SUSAN SEES {who} MOVE', '{who} FAILS TO ACT NATURAL'], bodies: ['She looked through the window, and he looked back. He then pretended to be a coat stand, {times}.'] },
  shouted: { worst: 16, heads: ['MAN SHOUTS “BARRY”. EIGHT BARRYS LOOK ROUND'], bodies: ['{who} was first, and loudest. Windows were lost as far away as the garage.'] },
};

const HAPPENED: Readonly<Record<string, Story>> = {
  wall: { head: 'ORC ENTERS PUB THROUGH WALL', body: 'There was a door. It was open. There was a sign on it that said “door”. Skagrot says he didn’t want to be told what to do.', who: null },
  dark: { head: 'FRUIT MACHINE WINS ON POINTS', body: 'Skagrot lost in the second round, and the street lost its electricity. He’s demanded a rematch, and £4 in change.', who: null },
  pm: { head: 'SKAGROT PRIME MINISTER FOR NINE SECONDS', body: 'He renamed everybody Keith, declared war on a coat and stepped down for family reasons. Historians rank him about middle.', who: null },
  door: { head: 'FORMER PM ENTERS HOUR THREE IN REVOLVING DOOR', body: 'He’s called it a “world-beating rotation”. Staff have been posting him biscuits through the gap.', who: null },
  slides: { head: 'SAUSAGE ROLL “FUNDAMENTALLY SOUND”', body: 'Rishi’s slides ran to forty-one pages. The last one just said “Thank you”, and nobody said it back.', who: null },
  border: { head: 'SMOKING AREA LEAVES PUB', body: 'It’s got its own flag, its own border and no toilet. Talks about the toilet begin on Monday.', who: null },
  clock: { head: 'KRÚG EATS CLOCK', body: 'He said it was “time for something small”. He’s been told the hands will pass by Thursday.', who: null },
  brussels: { head: 'BRUSSELS PAYS UP', body: 'Barry rang to demand compensation for a missing pint. They paid at once, so he’d get off the phone. He’s taking it as a win.', who: null },
  geese: { head: 'THREE GEESE “KNEW THE LAYOUT”', body: 'They came in through the kitchen and left through the till. Police say it’s the work of professionals.', who: null },
};

const LEAD_IN: readonly string[] = ['Pub in chaos', 'Exclusive', 'It’s official', 'Shock', 'World first', 'A nation asks why'];
const WEATHER: readonly string[] = ['Milkshake, clearing by noon.', 'Damp, with a chance of Susan.', 'British, all day.', 'Grey. It’s always been grey. It’s our grey.', 'Turnips, some of them heavy.', 'Bright spells, but we’ve complained.'];
const PRICES: readonly string[] = ['One turnip', 'Two turnips', 'Half a pie', 'A favour', '£350 million, once'];
const BARRYS: readonly string[] = [
  'Went out for one. That was nine years ago. I regret nothing, and I’d like it known that I’ve got a coat.',
  'People ask me what freedom is. It’s this. It’s a stool, it’s a pint, and it’s not answering the phone.',
  'My lads were magnificent last night. Finest minds in the valley. One of them’s eaten the calendar.',
  'We took back control of the fruit machine, and it’s got us by the leg.',
  'I’m not saying Brussels did it. I’m saying it was damp, and they’re near the sea.',
  'She’s not cross. I could tell by how quietly she shut the car door.',
  'I shook hands with every one of them. They were cutouts, but the respect was there.',
];
const ADS: readonly string[] = [
  'FOR SALE: moat. One careful owner. Smells.',
  'LOST: boat. Answers to “Boat”. Ask for Barry.',
  'WANTED: pub wall. Orc-sized hole considered.',
  'SWAP: one Prime Minister for a different one, or nearest offer.',
  'PLANE TICKET, never used. Nor was the plane.',
  'FREE to good home: 38 slides about pastry.',
  'STOOL. Ownership disputed. Buyer to bring own Speaker.',
  'LETTUCE seeks position in government.',
  'FOUND: tooth, in fruit machine. Large. Still angry.',
];
const CORRECTIONS: readonly string[] = [
  'Yesterday we said Barry was at the dentist. He was not. We’d like to apologise to the dentist.',
  'We described Skagrot as “a man in costume”. He isn’t, and he’s outside.',
  'The goose has asked us to say the turnips were a gift.',
  'We said the plane had left. We meant the pilot.',
  'We printed a photograph of Krúg above the word “turnip”. Both have complained.',
];

export interface Evening {
  code: string;
  night: number;
  players: { id: PlayerId; name: string }[];
  notes: (Note & { mini: MiniId | null })[];
  /** What Skagrot and the rest got up to. */
  happened: string[];
  pints: Record<PlayerId, number>;
  champion: PlayerId | null;
}

const upper = (text: string) => text.toLocaleUpperCase('en-GB');

export function print(e: Evening): Paper {
  const d = dice({ rng: [...`${e.code}.${e.night}`].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) });
  const name = (id: PlayerId | null) => e.players.find((p) => p.id === id)?.name ?? 'Nobody';
  // One of each kind of thing, for whoever was worst at it.
  const worst = new Map<string, Note>();
  for (const n of e.notes) {
    const was = worst.get(n.kind);
    if (ANGLES[n.kind] && (!was || n.n > was.n)) worst.set(n.kind, n);
  }
  const score = (n: Note) => ANGLES[n.kind]!.worst + Math.min(24, n.n * (n.kind === 'harbour-rwanda' ? 0.06 : n.kind === 'roll-best' ? 0.01 : 3));
  const ranked = [...worst.values()].map((n) => ({ n, at: score(n) + d.between(0, 16) })).sort((a, b) => b.at - a.at).map((x) => x.n);
  const write = (n: Note): Story => {
    const angle = ANGLES[n.kind]!;
    const fill = (text: string, loud: boolean) => {
      const full = text
        .replaceAll('{who}', name(n.who))
        .replaceAll('{times}', times(n.n))
        .replaceAll('{pounds}', (n.n / 100).toFixed(2))
        .replaceAll('{n} TIMES', upper(times(n.n)))
        .replaceAll('{n}', String(n.n))
        .replaceAll('{what}', n.what ?? 'somewhere');
      return loud ? upper(full) : full.replace(/”(?=[A-Z])/g, '” ');
    };
    return { head: fill(d.pick(angle.heads), true), body: fill(d.pick(angle.bodies), false), who: n.who };
  };
  const [first, ...rest] = ranked;
  const lead: Story = first ? write(first) : { head: 'NOTHING HAPPENS IN PUB', body: 'It’s the first time since records began. Barry’s calling it a triumph.', who: null };
  // Spread about, so it isn't all about the same poor sod.
  const others: Story[] = [];
  const about = new Map<PlayerId, number>(first ? [[first.who, 1]] : []);
  for (const n of rest) {
    if (others.length >= 3) break;
    if ((about.get(n.who) ?? 0) >= 2) continue;
    about.set(n.who, (about.get(n.who) ?? 0) + 1);
    others.push(write(n));
  }
  const odd = d.shuffle([...new Set(e.happened)].filter((k) => HAPPENED[k])).slice(0, 2).map((k) => HAPPENED[k]!);
  const verdict = (id: PlayerId): string => {
    const n = e.pints[id] ?? 0;
    const most = Math.max(...Object.values(e.pints));
    const mine = ranked.find((x) => x.who === id && x !== first) ?? ranked.find((x) => x.who === id);
    const did = mine ? ` He’ll be remembered for this: ${write(mine).head.toLowerCase()}.` : ' Nobody can remember a thing he did.';
    if (id === e.champion) return `${name(id)} won, with ${n} pint${n === 1 ? '' : 's'}. Barry cried. Then he asked who ${name(id)} was.`;
    if (n === most) return `${name(id)} drew for first, which Barry says is worse than losing.`;
    return `${name(id)} got ${n === 0 ? 'no pints at all' : n === 1 ? 'one pint' : `${n} pints`}, and Susan’s giving him a lift home.${did}`;
  };
  return {
    price: d.pick(PRICES),
    weather: d.pick(WEATHER),
    lead: { ...lead, kicker: d.pick(LEAD_IN) },
    stories: d.shuffle([...others, ...odd]),
    barry: d.pick(BARRYS),
    ads: d.shuffle(ADS).slice(0, 3),
    correction: d.pick(CORRECTIONS),
    yours: Object.fromEntries(e.players.map((p) => [p.id, verdict(p.id)])),
  };
}
/** Every kind of note there's a story for, so a test can say when one's been forgotten. */
export const KINDS: readonly string[] = Object.keys(ANGLES);
