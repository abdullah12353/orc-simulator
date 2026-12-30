// Spin or Sink. Everybody's a minister, and they've each been briefed. There's what's true, there's spin and there's a
// whopper, and all three are as stupid as each other, so nobody can tell by looking. You say one. Your mate, who's been
// leaked something, says "fair enough" or calls you a liar. Then somebody from the Herald asks what it was you said.
import { counted, each, type Mini, type Note, type PlayerId } from './mini.ts';
import { TOPICS, type Topic } from './topics.ts';

/** 0's the truth, 1's spin, 2's a whopper. */
export type Which = 0 | 1 | 2;
const isWhich = (n: unknown): n is Which => n === 0 || n === 1 || n === 2;
export const VALUE: Record<Which, { got: number; caught: number; caller: number }> = {
  0: { got: 1, caught: 3, caller: -1 },
  1: { got: 3, caught: -1, caller: 2 },
  2: { got: 5, caught: -3, caller: 3 },
};
export const REMEMBERED = 2;

export type StageKind = 'claim' | 'judge' | 'truth' | 'interview' | 'uturns';
const STAGES: readonly { kind: StageKind; ms: number; q: number }[] = [
  { kind: 'claim', ms: 12_000, q: 0 },
  { kind: 'judge', ms: 10_000, q: 0 },
  { kind: 'truth', ms: 4_800, q: 0 },
  { kind: 'claim', ms: 10_000, q: 1 },
  { kind: 'judge', ms: 9_000, q: 1 },
  { kind: 'truth', ms: 4_800, q: 1 },
  { kind: 'interview', ms: 8_000, q: 0 },
  { kind: 'uturns', ms: 4_500, q: 0 },
];

interface Brief {
  topic: string;
  /** What order they're printed in. */
  shown: Which[];
  leak: string;
  said: Which | null;
  /** Everybody else's verdict: true's "liar". */
  calls: Record<PlayerId, boolean>;
}
export interface State {
  seats: PlayerId[];
  stage: number;
  began: number;
  ends: number;
  /** Two each. */
  briefs: Record<PlayerId, Brief[]>;
  /** Before the interview, so it isn't where he left it. */
  asked: Record<PlayerId, Which[]>;
  answers: Record<PlayerId, Which>;
  score: Record<PlayerId, number>;
  tale: { whoppers: Record<PlayerId, number>; caught: Record<PlayerId, number>; honest: Record<PlayerId, number>; uturns: Record<PlayerId, number>; best: Note[] };
}
export interface Told {
  who: PlayerId;
  about: string;
  says: string;
  leak: string;
  /** What this phone's made of him. */
  mine: boolean | null;
  /** Once it's come out. */
  was: Which | null;
  truth: string | null;
  calls: Record<PlayerId, boolean> | null;
}
export interface View {
  kind: StageKind;
  q: number;
  began: number;
  ends: number;
  /** Who everybody's waiting for. */
  waiting: PlayerId[];
  mine: { about: string; choices: { which: Which; says: string }[]; said: Which | null } | null;
  told: Told[];
  interview: { about: string; choices: { which: Which; says: string }[]; answer: Which | null } | null;
  uturns: { who: PlayerId; about: string; first: string; then: string | null; same: boolean }[];
  score: Record<PlayerId, number>;
}
/** `drunk`: every source has been in here since noon. */
export const TWISTS = ['drunk'] as const;

const DRUNK: readonly string[] = ['Our source has been in here since noon. He says “moist”.', 'Our source has asked us to say hello to his mum.', 'Our source was a pigeon. We see that now.', 'Our source says it’s true, or it isn’t, and whose round is it?', 'Our source has been sick in a filing cabinet.'];
const topic = (b: Brief): Topic => TOPICS.find((t) => t.id === b.topic)!;
const wording = (t: Topic, which: Which): string => t.says[which];

export const mini: Mini<State, View> = {
  begin({ seats, at, dice, twist, had }) {
    const fresh = TOPICS.filter((t) => !had.includes(t.id));
    const pack = dice.shuffle(fresh.length >= seats.length * 2 ? fresh : TOPICS);
    const briefs = each(seats, (id) =>
      [0, 1].map((q): Brief => {
        const t = pack[seats.indexOf(id) * 2 + q]!;
        had.push(t.id);
        const roll = twist === 'drunk' ? 1 : dice.next();
        return { topic: t.id, shown: dice.shuffle<Which>([0, 1, 2]), leak: roll < 0.42 ? t.leaks[1] : roll < 0.75 ? t.leaks[0] : dice.pick(DRUNK), said: null, calls: {} };
      }),
    );
    const none = () => each(seats, () => 0);
    return { seats, stage: 0, began: at, ends: at + STAGES[0]!.ms, briefs, asked: each(seats, () => dice.shuffle<Which>([0, 1, 2])), answers: {}, score: none(), tale: { whoppers: none(), caught: none(), honest: none(), uturns: none(), best: [] } };
  },
  act(s, who, a, _when, now, dice) {
    const { kind, q } = STAGES[s.stage]!;
    if (a.t === 'say' && kind === 'claim' && isWhich(a.which) && a.q === q) s.briefs[who]![q]!.said ??= a.which;
    else if (a.t === 'call' && kind === 'judge' && a.q === q && typeof a.on === 'string' && a.on !== who && s.briefs[a.on] && typeof a.liar === 'boolean') s.briefs[a.on]![q]!.calls[who] ??= a.liar;
    else if (a.t === 'answer' && kind === 'interview' && isWhich(a.which)) s.answers[who] ??= a.which;
    else return;
    if (waiting(s).length === 0) {
      // A breath, so it doesn't change under his thumb.
      s.ends = Math.min(s.ends, now + 350);
      this.tick(s, now, dice);
    }
  },
  tick(s, now) {
    while (now >= s.ends && s.stage < STAGES.length) {
      finish(s);
      s.stage++;
      const next = STAGES[s.stage];
      if (!next) return;
      s.began = s.ends;
      s.ends += next.ms;
    }
  },
  next: (s) => (s.stage < STAGES.length ? s.ends : null),
  ends: (s) => (s.stage >= STAGES.length ? s.ends : s.ends + STAGES.slice(s.stage + 1).reduce((n, x) => n + x.ms, 0)),
  view(s, who) {
    const { kind, q } = STAGES[Math.min(s.stage, STAGES.length - 1)]!;
    const out = kind === 'truth';
    const mine = s.briefs[who]?.[q];
    const first = s.briefs[who]?.[0];
    return {
      kind,
      q,
      began: s.began,
      ends: s.ends,
      waiting: waiting(s),
      mine: kind === 'claim' && mine ? { about: topic(mine).about, choices: mine.shown.map((which) => ({ which, says: wording(topic(mine), which) })), said: mine.said } : null,
      told:
        kind === 'judge' || out
          ? s.seats
              .filter((id) => out || id !== who)
              .map((id) => {
                const b = s.briefs[id]![q]!;
                const t = topic(b);
                return { who: id, about: t.about, says: wording(t, b.said ?? 0), leak: b.leak, mine: b.calls[who] ?? null, was: out ? (b.said ?? 0) : null, truth: out ? wording(t, 0) : null, calls: out ? b.calls : null };
              })
          : [],
      interview: kind === 'interview' && first ? { about: topic(first).about, choices: s.asked[who]!.map((which) => ({ which, says: wording(topic(first), which) })), answer: s.answers[who] ?? null } : null,
      uturns:
        kind === 'uturns'
          ? s.seats.map((id) => {
              const b = s.briefs[id]![0]!;
              const answer = s.answers[id];
              return { who: id, about: topic(b).about, first: wording(topic(b), b.said ?? 0), then: answer === undefined ? null : wording(topic(b), answer), same: answer === b.said };
            })
          : [],
      score: s.score,
    };
  },
  tally: (s) => s.score,
  notes: (s) => [
    ...counted('spin-caught', s.tale.caught),
    ...counted('spin-honest', s.tale.honest),
    ...counted('spin-uturn', s.tale.uturns),
    ...s.tale.best,
  ],
};

function waiting(s: State): PlayerId[] {
  const at = STAGES[s.stage];
  if (!at) return [];
  if (at.kind === 'claim') return s.seats.filter((id) => s.briefs[id]![at.q]!.said === null);
  if (at.kind === 'judge') return s.seats.filter((id) => s.seats.some((on) => on !== id && s.briefs[on]![at.q]!.calls[id] === undefined));
  if (at.kind === 'interview') return s.seats.filter((id) => s.answers[id] === undefined);
  return [];
}

/** Whatever wasn't done in time's done for them, and what was gets counted. */
function finish(s: State): void {
  const { kind, q } = STAGES[s.stage]!;
  // Read out the wrong bit of paper, and it was the truth.
  if (kind === 'claim') for (const id of s.seats) s.briefs[id]![q]!.said ??= 0;
  else if (kind === 'judge') {
    for (const id of s.seats) {
      const b = s.briefs[id]![q]!;
      const worth = VALUE[b.said ?? 0];
      for (const other of s.seats) {
        if (other === id) continue;
        const liar = (b.calls[other] ??= false);
        s.score[id]! += liar ? worth.caught : worth.got;
        if (liar) {
          s.score[other]! += worth.caller;
          if (b.said === 0) s.tale.honest[id]!++;
          else s.tale.caught[id]!++;
        } else if (b.said === 2) {
          s.tale.whoppers[id]!++;
          s.tale.best.push({ kind: 'spin-whopper', who: id, n: s.tale.whoppers[id]!, what: wording(topic(b), 2) });
        }
      }
    }
  } else if (kind === 'interview') {
    for (const id of s.seats) {
      const right = s.answers[id] === s.briefs[id]![0]!.said;
      s.score[id]! += right ? REMEMBERED : -REMEMBERED;
      if (!right) s.tale.uturns[id]!++;
    }
  }
}
