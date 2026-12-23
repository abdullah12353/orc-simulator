// What the fortress sounds like (#83): which loop plays under each part of the game, and which noises go off
// when it moves on. Only one phone plays it (./useScore.ts). Everybody in the room hears it, so it's worked
// out from what every phone is shown and never from this player's own secrets.
import { banks, type PlayerId, type View } from '@orc/party';

export interface Cue {
  clip: string;
  /** Milliseconds from the move that set it off. */
  at: number;
  /** For an orc with no voice yet: play this instead. */
  or?: string;
}

/** When the moat shows who it is, and then what he was, on every phone at once. Quicker with nothing to listen to. */
export const moatMs = (view: Pick<View, 'speaker' | 'ending'>): { who: number; what: number } =>
  view.speaker === null ? { who: 2_200, what: 5_200 } : { who: 3_800, what: view.ending?.thrown ? 10_800 : 8_200 };

/** Every clip an orc needs, for warming up the ones at the table. */
export const ORC_LINES = ['name', 'name-2', 'sent', 'sent-2', 'caught-1', 'caught-2', 'caught-3', 'caught-4', 'deny', 'deny-2', 'float', 'float-2'] as const;
export const EFFECTS = [
  'burp', 'goose', 'groan', 'horn', 'bang', 'cheer', 'crash', 'drumroll', 'splash', 'sink', 'bell', 'growl', 'grunt', 'fart',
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

/** The parts of the game quiet enough for somebody in the dungeon to grunt, or worse. */
export const restless = (view: Pick<View, 'phase'>): boolean => ['lobby', 'deal', 'bills', 'ballot', 'accuse', 'paper'].includes(view.phase);
export const RUDE = ['growl', 'grunt', 'growl', 'grunt', 'burp', 'fart'] as const;

/** The nth way of saying it, round and round. Counted from the view, so it's the same whichever phone works it out. */
const nth = <T extends string>(n: number, ...ways: [T, ...T[]]): T => ways[Math.max(0, n) % ways.length]!;

const orcLine = (view: View, who: PlayerId | null | undefined, line: (typeof ORC_LINES)[number], at: number, or: string): Cue => {
  const orc = view.players.find((p) => p.id === who)?.orc ?? '';
  return banks.FIRST_CAST.includes(orc) ? { clip: `${orc}-${line}`, at, or } : { clip: or, at };
};

/** The noises for getting from one view to the next. Nothing for a phone that's only just looked. */
export function cues(was: View | null, now: View): Cue[] {
  if (!was) return [];
  const out: Cue[] = [];
  const caught = now.snitch && now.snitch.no > (was.snitch?.no ?? 0) ? now.snitch : null;
  // His own phone honks first.
  if (caught) out.push(orcLine(now, caught.on, nth(caught.no - 1 + (now.game - 1) * 2, 'caught-1', 'caught-2', 'caught-3', 'caught-4'), 1_100, 'grunt'));
  if (now.phase === 'intros' && now.intro !== was.intro) out.push(orcLine(now, now.intro, nth(now.game - 1, 'name', 'name-2'), 300, 'growl'));
  if (now.phase !== was.phase || now.game !== was.game) out.push(...arriving(now));
  return out;
}

function arriving(view: View): Cue[] {
  // The next game says it differently, and so does the next crisis.
  const again = view.game - 1;
  const turn = again + view.round - 1;
  switch (view.phase) {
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
      return view.result!.wreckers > 0
        ? [{ clip: 'crash', at: 0 }, { clip: 'groan', at: 1_800 }, { clip: disasters > 1 ? nth(again + disasters, 'say-disaster-2', 'say-disaster-4') : nth(again, 'say-disaster', 'say-disaster-3'), at: 4_200 }]
        : [{ clip: 'cheer', at: 0 }, { clip: nth(turn, 'say-sorted', 'say-sorted-2'), at: 2_800 }];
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
