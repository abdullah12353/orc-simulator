// What the fortress sounds like (#83): which loop plays under each part of the game, which noises go off when
// it moves on, and what the orcs come out with in between. Every phone works out the same score and plays only
// its own part (./useScore.ts), so they take turns without a word to each other. Everybody in the room hears it,
// so it comes from what every phone is shown and never from this player's own secrets.
import { banks, type PlayerId, type View } from '@orc/party';
import { LENGTHS } from './clips.ts';

export interface Cue {
  clip: string;
  /** Milliseconds from the move that set it off. */
  at: number;
  /** For an orc with no voice yet: play this instead. */
  or?: string;
  /** Whose orc says it, out of his own phone. The announcer and the crashes are nobody's: they're the Speaker's. */
  who?: PlayerId;
}

/** The phone that plays an orc's lines: his own, or the Speaker's if his is away or keeping quiet. Null for silence. */
export function phoneFor(view: View, who: PlayerId | undefined): PlayerId | null {
  if (view.speaker === null || who === undefined) return view.speaker;
  const p = view.players.find((x) => x.id === who);
  return p && !p.away && !p.quiet ? who : view.speaker;
}

/** When the moat shows who it is, and then what he was, on every phone at once. Quicker with nothing to listen to. */
export const moatMs = (view: Pick<View, 'speaker' | 'ending'>): { who: number; what: number } =>
  view.speaker === null ? { who: 2_200, what: 5_200 } : { who: 3_800, what: view.ending?.thrown ? 10_800 : 8_200 };

/** When a crisis's cards are turned over, one for each orc who was sent, and then when they're told what it means. */
export function revealMs(view: Pick<View, 'crew' | 'result'>): { card: (i: number) => number; what: number } {
  const n = view.result?.crew.length ?? view.crew.length;
  return { card: (i) => 900 + i * 1_000, what: 1_300 + n * 1_000 };
}

/** Every clip an orc needs, for warming up the ones at the table. */
export const ORC_LINES = ['name', 'name-2', 'sent', 'sent-2', 'caught-1', 'caught-2', 'caught-3', 'caught-4', 'deny', 'deny-2', 'float', 'float-2'] as const;
export const EFFECTS = [
  'burp', 'goose', 'groan', 'horn', 'bang', 'cheer', 'crash', 'drumroll', 'splash', 'sink', 'bell', 'growl', 'grunt', 'fart',
  'snore', 'rumble', 'chew', 'scratch', 'spit', 'burp-2', 'fart-2',
  'say-start', 'say-crisis', 'say-crisis-2', 'say-sorted', 'say-disaster', 'say-disaster-2', 'say-law', 'say-goose', 'say-moat', 'say-floats', 'say-sinks', 'say-nobody', 'say-paper',
  'say-start-2', 'say-crisis-3', 'say-crisis-4', 'say-sorted-2', 'say-disaster-3', 'say-disaster-4', 'say-law-2', 'say-law-3', 'say-goose-2', 'say-moat-2', 'say-floats-2', 'say-sinks-2', 'say-nobody-2', 'say-paper-2',
] as const;

/** The loop under this part of the game, and how loud. */
export function bed(view: Pick<View, 'phase'>): { clip: string; loud: number } {
  switch (view.phase) {
    case 'row':
    case 'last-row':
      // Quietly: they're supposed to be the ones shouting.
      return { clip: 'hall-loop', loud: 0.22 };
    case 'deeds':
      return { clip: 'maggots-loop', loud: 0.6 };
    case 'accuse':
    case 'moat':
      return { clip: 'moat-loop', loud: 0.5 };
    default:
      return { clip: 'growls-loop', loud: 0.4 };
  }
}

/** The nth way of saying it, round and round. Counted from the view, so it's the same whichever phone works it out. */
const nth = <T extends string>(n: number, ...ways: [T, ...T[]]): T => ways[Math.max(0, n) % ways.length]!;

const voiced = (orc: string) => banks.FIRST_CAST.includes(orc);
const lasts = (clip: string): number => LENGTHS[clip] ?? 2_000;

const orcLine = (view: View, who: PlayerId | null | undefined, line: (typeof ORC_LINES)[number], at: number, or: string): Cue => {
  const orc = view.players.find((p) => p.id === who)?.orc ?? '';
  return { ...(voiced(orc) ? { clip: `${orc}-${line}`, at, or } : { clip: or, at }), ...(who ? { who } : {}) };
};

/** The noises for getting from one view to the next. Nothing for a phone that's only just looked. */
export function cues(was: View | null, now: View): Cue[] {
  if (!was) return [];
  const out: Cue[] = [];
  if (now.snitch && now.snitch.no > (was.snitch?.no ?? 0)) out.push(caught(now, now.snitch));
  if (now.phase !== was.phase || now.game !== was.game || now.intro !== was.intro) out.push(...arriving(now));
  return out;
}

/** What he shouts when he's snitched on: after his phone's honked, and after the announcer's finished. */
function caught(view: View, { no, on, at }: NonNullable<View['snitch']>): Cue {
  const line = nth(no - 1 + (view.game - 1) * 2, 'caught-1', 'caught-2', 'caught-3', 'caught-4');
  return orcLine(view, on, line, Math.max(1_100, view.movedAt + openingMs(view) + 300 - at), 'grunt');
}

/** How long the noises that open this part of the game go on. */
const openingMs = (view: View): number => Math.max(0, ...arriving(view).map((c) => c.at + lasts(c.clip)));

function arriving(view: View): Cue[] {
  // The next game says it differently, and so does the next crisis.
  const again = view.game - 1;
  const turn = again + view.round - 1;
  switch (view.phase) {
    case 'intros':
      return [orcLine(view, view.intro, nth(again, 'name', 'name-2'), 300, 'growl')];
    case 'deal':
      return [{ clip: 'bang', at: 0 }, { clip: nth(again, 'say-start', 'say-start-2'), at: 1_600 }];
    case 'crisis':
      return [{ clip: 'horn', at: 0 }, { clip: view.round > 1 ? nth(turn - 1, 'say-crisis-2', 'say-crisis-3') : nth(again, 'say-crisis', 'say-crisis-4'), at: 2_400 }];
    case 'row':
      return [{ clip: 'bang', at: 0 }];
    case 'plan':
      return [{ clip: 'bell', at: 0 }];
    case 'deeds':
      // Any of them: who it is says nothing about what he's about to do.
      return [orcLine(view, view.crew[view.round % view.crew.length], nth(turn, 'sent', 'sent-2'), 300, 'grunt')];
    case 'result': {
      const disasters = view.history.filter((h) => h.wreckers > 0).length;
      const { what } = revealMs(view);
      const roll: Cue = { clip: 'drumroll', at: what - 2_400 };
      return view.result!.wreckers > 0
        ? [roll, { clip: 'crash', at: what }, { clip: 'groan', at: what + 1_800 }, { clip: disasters > 1 ? nth(again + disasters, 'say-disaster-2', 'say-disaster-4') : nth(again, 'say-disaster', 'say-disaster-3'), at: what + 4_200 }]
        : [roll, { clip: 'cheer', at: what }, { clip: nth(turn, 'say-sorted', 'say-sorted-2'), at: what + 2_800 }];
    }
    case 'bills':
      return [{ clip: 'burp', at: 900 }];
    case 'law':
      return [{ clip: 'bell', at: 0 }, { clip: nth(turn, 'say-law', 'say-law-2', 'say-law-3'), at: 2_000 }];
    case 'last-row':
      return [{ clip: 'horn', at: 0 }, { clip: nth(again, 'say-goose', 'say-goose-2'), at: 2_400 }];
    case 'accuse':
      return [{ clip: 'bang', at: 0 }];
    case 'moat':
      return moat(view);
    case 'paper':
      return [{ clip: nth(again, 'say-paper', 'say-paper-2'), at: 200 }, { clip: { fortress: 'cheer', geese: 'goose', nobody: 'groan' }[view.ending!.winner], at: 5_600 }];
    default:
      return [];
  }
}

function moat(view: View): Cue[] {
  const e = view.ending!;
  const { who, what } = moatMs(view);
  const again = view.game - 1;
  const start: Cue[] = [{ clip: nth(again, 'say-moat', 'say-moat-2'), at: 0 }, { clip: 'drumroll', at: 1_200 }];
  if (e.thrown === null) return [...start, { clip: nth(again, 'say-nobody', 'say-nobody-2'), at: who }, { clip: e.geese.length > 0 ? 'goose' : 'fart', at: what }];
  // They all say they're not a goose, geese included.
  start.push({ clip: 'splash', at: who }, orcLine(view, e.thrown, nth(again, 'deny', 'deny-2'), who + 1_100, 'grunt'));
  return e.geese.includes(e.thrown)
    ? [...start, { clip: 'goose', at: what }, { clip: nth(again, 'say-floats', 'say-floats-2'), at: what + 1_900 }, orcLine(view, e.thrown, nth(again, 'float', 'float-2'), what + 6_300, 'goose')]
    : [...start, { clip: 'sink', at: what }, { clip: nth(again, 'say-sinks', 'say-sinks-2'), at: what + 1_800 }];
}

// ---- what the orcs come out with by themselves

/** One orc making one noise. Times are the room's clock. */
export interface Slot {
  who: PlayerId;
  clip: string;
  from: number;
  to: number;
  loud: number;
  /** Speeds it up or slows it down, so two orcs' belches aren't the same belch. */
  rate: number;
}

type Kind = 'mutter' | 'rant' | 'heckle' | 'noise';
interface Mood {
  /** How often each kind comes up, out of 1. */
  kinds: [Kind, number][];
  /** The silence between one and the next, in ms: at least, and at most. */
  gap: [number, number];
  loud: number;
}
/** Tapping and thinking: they fill the silence. */
const BORED: Mood = { kinds: [['mutter', 0.5], ['rant', 0.22], ['noise', 0.28]], gap: [2_000, 5_000], loud: 1 };
/** An argument: they join in, and leave room for the real one. */
const ROWDY: Mood = { kinds: [['heckle', 0.7], ['noise', 0.3]], gap: [6_000, 11_000], loud: 1 };
/** Somebody's reading out loud: a sniff at the back, no talking. */
const HUSHED: Mood = { kinds: [['noise', 1]], gap: [7_000, 13_000], loud: 0.6 };
const MOODS: Record<View['phase'], Mood | null> = {
  lobby: { ...HUSHED, gap: [4_000, 9_000], loud: 0.8 },
  deal: BORED,
  intros: HUSHED,
  crisis: HUSHED,
  row: ROWDY,
  plan: BORED,
  deeds: BORED,
  result: BORED,
  bills: BORED,
  ballot: BORED,
  law: HUSHED,
  'last-row': ROWDY,
  accuse: BORED,
  moat: null,
  paper: HUSHED,
};
/** After this long in one place they've bored even themselves. */
const CHATTER_MS = 10 * 60_000;
/** Rants in one part of the game. Two is plenty. */
const MAX_RANTS = 2;
const REPLY_GAP_MS = 700;

const LINES: Record<Exclude<Kind, 'noise'> | 'reply', string[]> = {
  mutter: ['mutter-1', 'mutter-2', 'mutter-3', 'mutter-4', 'mutter-5'],
  rant: ['rant-1', 'rant-2'],
  heckle: ['heckle-1', 'heckle-2', 'heckle-3', 'heckle-4'],
  reply: ['reply-1', 'reply-2'],
};
export const RUDE = ['growl', 'grunt', 'burp', 'fart', 'snore', 'rumble', 'chew', 'scratch', 'spit', 'burp-2', 'fart-2'];
/** Everything an orc says by himself, for warming up his phone. */
export const CHATTER_LINES = [...Object.values(LINES).flat(), 'noise-1', 'noise-2'];

/** Chance from a seed anyone can work out, so every phone gets the same. */
function chanceFrom(seed: string): () => number {
  let h = 0x811c9dc5;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), h | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const sharesFactor = (a: number, b: number): boolean => (b === 0 ? a > 1 : sharesFactor(b, a % b));

type Said = Pick<Slot, 'who' | 'clip' | 'rate'>;
/**
 * Deals the pack in order, but never to whoever spoke last, and goes round again when there’s nobody else left. Each
 * part of the game cuts it somewhere new, `step` cards on or a few more: whatever keeps the cuts from coming round
 * to the same card.
 */
function dealer(deck: Said[], cut: number, step: number): (last: PlayerId | null) => Said | null {
  while (deck.length > 1 && sharesFactor(step, deck.length)) step++;
  const from = deck.length > 0 ? (cut * step) % deck.length : 0;
  let rest: Said[] = [];
  return (last) => {
    if (rest.every((x) => x.who === last)) rest.push(...deck.slice(from), ...deck.slice(0, from));
    return rest.splice(Math.max(0, rest.findIndex((x) => x.who !== last)), 1)[0] ?? null;
  };
}

/** The parts of a round in order, for telling how far into the game this is. */
const PLACES: View['phase'][] = ['plan', 'deeds', 'result', 'bills', 'ballot', 'law', 'crisis', 'row'];

/**
 * Who makes what noise, and when, for as long as the game stays where it is. One at a time: each starts after the
 * last has finished, and the first after whatever opened this part of the game.
 */
export function chatter(view: View): Slot[] {
  const mood = MOODS[view.phase];
  if (!mood || view.speaker === null) return [];
  const random = chanceFrom([view.code, view.game, view.round, view.phase, view.intro].join());
  const out: Slot[] = [];
  let at = view.movedAt + openingMs(view);
  const end = view.movedAt + CHATTER_MS;
  const say = (said: Said, gap: number) => {
    const from = Math.round(at + gap);
    at = from + Math.ceil(lasts(said.clip) / said.rate);
    out.push({ ...said, from, to: at, loud: mood.loud });
  };
  const gap = () => mood.gap[0] + random() * (mood.gap[1] - mood.gap[0]);

  if (view.phase === 'lobby') {
    // No orcs yet, only noises. Somebody joining changes whose phone it is and never when.
    while (at < end) {
      const [wait, clip, who] = [gap(), RUDE[Math.floor(random() * RUDE.length)]!, random()];
      say({ who: view.players[Math.floor(who * view.players.length)]!.id, clip, rate: 0.85 + who * 0.3 }, wait);
    }
    return out;
  }

  // One pack a game, shuffled once.
  const shuffler = chanceFrom([view.code, view.game].join());
  const orcs = view.seats.map((id, i) => ({ who: id, orc: view.players.find((p) => p.id === id)?.orc ?? '', rate: 0.85 + (0.3 * i) / view.seats.length }));
  // An orc each before anybody has a second go, and each with a different line.
  const talkers = orcs.filter((o) => voiced(o.orc));
  const pack = (lines: string[]) =>
    lines.flatMap((_, lap) => shuffled(talkers.map(({ who, orc }, i): Said => ({ who, clip: `${orc}-${lines[(lap + i) % lines.length]!}`, rate: 1 })), shuffler));
  const rude = shuffled(RUDE, shuffler);
  const noises = orcs.flatMap(({ who, orc, rate }, i): Said[] => [
    ...(voiced(orc) ? ['noise-1', 'noise-2'] : []).map((l) => ({ who, clip: `${orc}-${l}`, rate: 1 })),
    ...[0, 1].map((n) => ({ who, clip: rude[(i * 2 + n) % rude.length]!, rate })),
  ]);
  // The ones with talking in come first, so they're counted without gaps: the deal, then five a round, then the vote.
  const part = PLACES.indexOf(view.phase);
  const talks = view.phase === 'accuse' ? view.round * 5 + 1 : view.round === 0 ? 0 : (view.round - 1) * 5 + 1 + Math.max(0, part);
  const place = view.phase === 'intros' ? view.seats.indexOf(view.intro ?? '') + 1 : view.round * PLACES.length + part + 1;
  const next = {
    mutter: dealer(pack(LINES.mutter), talks, 3),
    rant: dealer(pack(LINES.rant), talks, 2),
    heckle: dealer(pack(LINES.heckle), view.phase === 'last-row' ? view.round + 1 : view.round, 5),
    reply: dealer(pack(LINES.reply), talks, 2),
    noise: dealer(shuffled(noises, shuffler), place, 3),
  };

  let last: PlayerId | null = null;
  let rants = 0;
  while (at < end) {
    let r = random();
    let kind: Kind = mood.kinds.find(([, share]) => (r -= share) < 0)?.[0] ?? 'noise';
    if (kind === 'rant' && rants === MAX_RANTS) kind = 'mutter';
    const said: Said | null = next[kind](last) ?? next.noise(last);
    if (!said) break;
    say(said, gap());
    last = said.who;
    if (kind !== 'rant') continue;
    rants++;
    const reply: Said | null = next.reply(last);
    if (!reply || reply.who === last) continue;
    say(reply, REPLY_GAP_MS);
    last = reply.who;
  }
  return out;
}

/** Until when they've all shut up to hear whoever's been caught, by the room's clock. */
export function hushedUntil(view: View): number {
  if (!view.snitch || view.snitch.at < view.movedAt) return 0;
  const c = caught(view, view.snitch);
  return view.snitch.at + c.at + lasts(c.clip) + 800;
}
