// The morning's Gutter Herald: a front page made out of what this lot actually did last night. It never swears and it
// never laughs. Everything a round thought was worth noting comes through here as a Note, and the worst of them's the lead.
import { dice, type Note, type PlayerId } from './mini.ts';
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

/** How bad it was, and how it's put. `{who}`, `{n}` and `{times}`. */
interface Angle {
  worst: number;
  heads: readonly string[];
  bodies: readonly string[];
}
const ANGLES: Readonly<Record<string, Angle>> = {
  'milk-susan': {
    worst: 100,
    heads: ['{who} HITS SUSAN WITH MILKSHAKE. FUNERAL FRIDAY', 'LOCAL MAN MILKSHAKES WRONG WOMAN', '{who} MILKSHAKES SUSAN {n} TIMES. ASKS TO BE JAILED'],
    bodies: [
      'Witnesses say she didn’t raise her voice, which they describe as “the worst bit”. {who} is not expected to be allowed near dairy again.',
      'She wrote something down. {who} has asked for police protection. The police have asked for some as well.',
      '{who} says he thought she was a politician. This was described by his own solicitor as “not helping”.',
    ],
  },
  'milk-barry': {
    worst: 55,
    heads: ['BARRY’S SHIRT: {who} QUESTIONED', 'MAN SOAKED {n} TIMES IN OWN PUB', 'BARRY MILKSHAKED BY {who}. ASKS FOR A STRAW'],
    bodies: ['It was his going-home shirt. He’s been saving it for nine years. Barry says he can’t go home now, and has thanked {who} personally.', 'He was only stood there. He’s been told it was strawberry, and he’s asked if there’s any more.'],
  },
  'milk-hits': {
    worst: 26,
    heads: ['NIGEL RESIGNS AFTER MILKSHAKE. NIGEL BACK AFTER TOWEL', '{who} HITS POLITICIANS {n} TIMES. POLITICIANS STAND AGAIN', 'WESTMINSTER “STICKY”, SAYS EXPERT'],
    bodies: ['He stepped down at 9.14 and was back by 9.15, in a different window. {who} says he’ll keep throwing until one of them gives up.', '{who} got them {times}. It’s the most anybody’s ever got out of a politician.', 'It’s all {who}’s doing. Dairy farmers have carried him through the street.'],
  },
  'milk-missed': { worst: 18, heads: ['{who} MISSES EVERYTHING', 'WALL HIT {n} TIMES. WALL “SHAKEN”'], bodies: ['Most of {who}’s milkshakes landed on a wall that had done nothing wrong. A vigil will be held.', 'The wall has retained a solicitor. {who} says it moved.'] },
  'drink-caught': {
    worst: 57,
    heads: ['SUSAN SEES {who} DRINKING {n} TIMES', '{who} FAILS TO ACT LIKE PLANT', 'MAN SPITS PINT BACK INTO GLASS “TO SAVE TIME”'],
    bodies: ['She looked through the window, and he looked back, over the top of a pint. He then pretended to be a coat stand, {times}.', '{who} says it was a different man with the same face, the same coat and the same pint. Susan has asked to meet him.'],
  },
  'drink-done': {
    worst: 36,
    heads: ['{who} DRINKS PINT IN {n} SECONDS. HOSPITAL “IMPRESSED”', 'DOWN IN ONE: {who} TO BE GIVEN BRIDGE', 'PINT VANISHES. {who} FOUND NEARBY'],
    bodies: ['Barry wept, saluted, and tried to ring the King. The King’s phone was off. {who}’s belch has been listed by English Heritage.', '{who} finished in {n} seconds and then asked what it was. Barry says there’s a place for him in the Lords.'],
  },
  'drink-slow': {
    worst: 34,
    heads: ['{who} BEATEN BY A PINT', '{n}% OF PINT SURVIVES {who}', '{who}’S PINT DIES OF OLD AGE'],
    bodies: ['There was still {n}% of it left. It’s been offered to a horse. The horse finished it.', 'He held it like it was somebody else’s baby. {n}% was left at the bell, and a small leaf.'],
  },
  'find-found': {
    worst: 38,
    heads: ['MAN SHOUTING IN CUPBOARD FOUND BY {who}', 'BARRY FOUND {n} TIMES. STILL THINKS HE’S GOOD AT IT', '{who} FINDS BARRY. NOBODY HAD LOST HIM'],
    bodies: ['He was found because he was singing. Barry says he was betrayed. Asked by who, he said “by me own mouth”.', '{who} followed the noise, the smell and the arrow Barry had drawn. MI5 have been in touch.'],
  },
  'find-wrong': {
    worst: 44,
    heads: ['{who} OPENS WRONG FRIDGE {n} TIMES', 'FORMER PM FOUND IN PIANO BY {who}. PUT BACK', '{who} LOOKS EVERYWHERE EXCEPT WHERE THE NOISE IS'],
    bodies: ['He was looking for Barry, who was shouting “I’M IN HERE”. {who} found a goose, two politicians and Mudgut, and apologised to the goose.', 'There was somebody in every one of them. The pub’s been told it has eight tenants, and none of them’s paying.'],
  },
  'find-skagrot': {
    worst: 58,
    heads: ['ORC MISTAKEN FOR BARRY “NEARLY PASSED”', '{who} TAKES WRONG BARRY HOME', '“I’M BARRY,” SAYS ORC. {who} CONVINCED'],
    bodies: ['He’s nine feet tall and green. {who} says he “sounded sure”. Susan gave him his tea before she noticed.', 'Skagrot’s now had Barry’s post, Barry’s stool and Barry’s dinner. {who} fell for it {times}.'],
  },
  'order-thrown': {
    worst: 47,
    heads: ['{who} THROWN OUT OF PARLIAMENT {n} TIMES', '“ORDER,” SAYS SPEAKER. “MINE,” SAYS {who}', '{who} BARRED FROM DEMOCRACY'],
    bodies: ['He was carried out by the ears, still shouting about a stool. The Speaker, who is Barry, has never been happier. Nobody voted for him either.', '{who} was asked to be quiet, and shouted that he was being quiet. He’s been made a lord.'],
  },
  'order-shouts': {
    worst: 16,
    heads: ['BAR STOOL AWARDED TO {who} AFTER SHOUTING', '{who} SAYS “MINE” {n} TIMES. IT ISN’T'],
    bodies: ['He said “mine” so many times that the House agreed, out of tiredness. The stool’s got a wobble. They’ve started another debate.', 'It was the longest speech of the year, and the only one anybody understood. {who} now owns a stool, and a sore throat.'],
  },
};

const HAPPENED: Readonly<Record<string, Story>> = {
  wall: { head: 'ORC ENTERS PUB THROUGH WALL', body: 'There was a door. It was open. There was a sign on it that said “door”. Skagrot says he didn’t want to be told what to do.', who: null },
  dark: { head: 'FRUIT MACHINE WINS ON POINTS', body: 'Skagrot lost in the second round, and the street lost its electricity. He’s demanded a rematch, and £4 in change.', who: null },
  pm: { head: 'SKAGROT PRIME MINISTER FOR NINE SECONDS', body: 'He renamed everybody Keith, declared war on a coat and stepped down for family reasons. Historians rank him about middle.', who: null },
  door: { head: 'FORMER PM ENTERS HOUR THREE IN REVOLVING DOOR', body: 'He’s called it a “world-beating rotation”. Staff have been posting him biscuits through the gap.', who: null },
  clock: { head: 'KRÚG EATS CLOCK', body: 'He said it was “time for something small”. He’s been told the hands will pass by Thursday.', who: null },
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
  notes: Note[];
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
  const score = (n: Note) => ANGLES[n.kind]!.worst + Math.min(24, n.n * (n.kind === 'order-shouts' || n.kind.startsWith('drink-') && n.kind !== 'drink-caught' ? 0.1 : 3));
  const ranked = [...worst.values()].map((n) => ({ n, at: score(n) + d.between(0, 16) })).sort((a, b) => b.at - a.at).map((x) => x.n);
  const write = (n: Note): Story => {
    const angle = ANGLES[n.kind]!;
    const fill = (text: string, loud: boolean) => {
      const full = text
        .replaceAll('{who}', name(n.who))
        .replaceAll('{times}', times(n.n))
        .replaceAll('{n} TIMES', upper(times(n.n)))
        .replaceAll('{n}', String(n.n));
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
