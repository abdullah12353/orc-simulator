// What the pub sounds like (#89): which noises go off when something happens, and out of whose phone. Every phone
// works out the same score and plays only its own part (./useScore.ts). Susan rings one phone and no other, and if
// it says that was Dave's phone, it was. Barry, the car and the crowd come out of the Speaker's.
import { words, type PlaceId, type PlayerId, type View } from '@orc/barry';
import { LENGTHS } from './clips.ts';

export interface Cue {
  clip: string;
  /** When, by the room's clock. */
  at: number;
  /** Whose phone it comes out of. Nobody's means the Speaker's. */
  who?: PlayerId;
}

/** When things happen inside one part of the game, in ms from when it began. The screens go by these as well. */
export const AT = {
  /** Until then, what noise you are is nobody else's business. */
  noise: 3_000,
  /** Then 3, 2, 1, and everybody answers. */
  all: 5_000,
  /** 3, 2, 1, flash. */
  photo: 6_500,
  /** She thinks about it, and then it's either Barry cheering, or where she's got to and Barry not cheering. */
  verdict: { stamp: 1_500, cheered: 2_900, place: 3_100, barry: 4_900 },
  door: { brake: 2_300, barry: 3_900, car: 6_950, feet: 8_150, opens: 10_250, asks: 12_050, stand: 13_850, count: 14_750, shout: 16_250 },
  /** Whether he's staying, or who she's taken. Then what Barry makes of it. If there's a grass, everybody points at
      somebody, there's a drum roll, and then they find out. */
  end: { what: 1_500, line: 5_200, point: 8_400, roll: 11_600, grass: 14_000 },
} as const;
/** Between one number and the next in a 3, 2, 1. */
export const COUNT_MS = 500;
/** From one ring-ring to the next. */
export const RING_MS = 3_000;
/** She doesn't ring for ever. */
const RINGS = 60;

/** Whether Barry's got a recording of it. If he hasn't, somebody in the pub shouts it for him. */
export const recorded = (clip: string): boolean => clip in LENGTHS;
/** What he comes out with if you tap his picture. */
export const TAPPED: readonly string[] = ['oi-oi', 'which-tea', 'moat', 'just-the-one', ...[...words.RINGS, ...words.CHEERS, words.ONE_MORE_YEAR].map((l) => l.clip).filter(recorded)];

/** What it sounds like when she gets to each of them. */
export const PLACE_SOUNDS: Readonly<Record<PlaceId, string>> = { coat: 'zip', car: 'car', lights: 'indicator', park: 'gravel', door: 'knock' };
/** The last place she got to. */
const place = (view: View): string => PLACE_SOUNDS[view.steps[Math.min(view.closer, view.steps.length) - 1] ?? 'coat'];

/** Susan, from the other end of the phone. You can't make out a word, but you know the tone. */
const TONES = 5;
const susan = (view: View): string => `susan-${1 + (view.at % TONES)}`;

/** The phone that plays somebody's part: his own, or the Speaker's if his has gone to sleep. Null for silence. */
export function phoneFor(view: View, who: PlayerId | undefined): PlayerId | null {
  if (view.speaker === null || who === undefined) return view.speaker;
  return view.players.some((p) => p.id === who && !p.away) ? who : view.speaker;
}

/** The pub going on with its evening. It stops dead when she wants quiet, and when that's her car. */
export function bed(view: Pick<View, 'phase' | 'beat'>): { clip: string; loud: number } | null {
  if (view.phase === 'door' || (view.phase === 'call' && (view.beat?.t === 'hush' || view.beat?.t === 'gaffe'))) return null;
  return { clip: 'hall-loop', loud: 0.2 };
}

const pips = (from: number, go: number): Cue[] => [3, 2, 1].map((n) => ({ clip: 'pip', at: from + go - n * COUNT_MS }));

/** Everything that goes off in this part of the game. */
export function cues(view: View): Cue[] {
  const from = view.movedAt;
  const pub = (clip: string, at = 0): Cue => ({ clip, at: from + at });
  const on = (who: PlayerId | null, clip: string, at = 0): Cue[] => (who ? [{ clip, at: from + at, who }] : []);
  const barry = (clip: string | undefined, at: number): Cue[] => (clip && recorded(clip) ? [pub(clip, at)] : []);

  switch (view.phase) {
    case 'brief':
      return [pub('oi-oi', 400)];
    case 'ring':
      // Only the phone that's ringing knows whose it is, so only that one can work this out.
      return [...Array.from({ length: RINGS }, (_, i) => on(view.caller, 'ring', i * RING_MS)).flat(), ...barry(view.barry?.clip, 1_300)];
    case 'call':
      return call(view, pub, on, barry);
    case 'verdict': {
      const { bought } = view.verdict!;
      return [
        ...on(view.caller, susan(view)),
        pub(bought ? 'cheer' : 'groan', AT.verdict.stamp),
        ...(bought ? [] : [pub(place(view), AT.verdict.place)]),
        ...barry(view.barry?.clip, bought ? AT.verdict.cheered : AT.verdict.barry),
      ];
    }
    case 'last': {
      const first = view.turn!.no === 1;
      // If she's got a move on since the last call, that's what it sounds like.
      return [...(first ? [pub('bell'), pub('bell', 650)] : []), ...(view.hello ? [pub(place(view), 1_700)] : []), ...on(view.turn!.who, susan(view), first ? 2_400 : 0)];
    }
    case 'door': {
      const { brake, car, feet, opens, shout } = AT.door;
      return [pub('engine'), pub('brake', brake), ...barry(view.barry?.clip, AT.door.barry), pub('car-door', car), pub('steps', feet), pub('creak', opens), ...pips(from, shout), pub('go', shout)];
    }
    case 'end': {
      const { stayed, grass } = view.ending!;
      const { what, line, point, roll, grass: outed } = AT.end;
      const said = barry(view.barry?.clip, stayed ? 3_000 : line);
      return [
        ...(stayed ? [pub('cheer', what)] : [pub('car-door', 300), pub('drive-off', 1_900)]),
        // Until he's got a line for it, he's off home. Then he isn't.
        ...(said.length > 0 || grass ? said : [pub('just-the-one', line)]),
        ...(grass ? [pub('bell', point), pub('drumroll', roll), pub('bang', outed)] : []),
      ];
    }
    default:
      return [];
  }
}

function call(view: View, pub: (clip: string, at?: number) => Cue, on: (who: PlayerId | null, clip: string, at?: number) => Cue[], barry: (clip: string | undefined, at: number) => Cue[]): Cue[] {
  const b = view.beat;
  if (!b) return [];
  // The first thing on a call is him picking it up.
  const says = view.hello ? [...on(view.caller, 'pickup'), ...on(view.caller, susan(view), 450)] : on(view.talker ?? view.caller, susan(view));
  switch (b.t) {
    case 'there':
      return [pub('bang', 100)];
    case 'noise':
      return [...says, pub('bang', AT.noise)];
    case 'barry':
      return barry(b.clip, 500);
    case 'all':
      return [...says, ...pips(view.movedAt, AT.all), pub('go', AT.all)];
    case 'hand':
      return on(view.caller, susan(view));
    case 'hush':
      return [];
    case 'gaffe':
      return on(b.by, b.clip);
    case 'photo':
      return [...says, ...pips(view.movedAt, AT.photo), pub('shutter', AT.photo)];
    case 'roar':
      return [pub('cheer', 200)];
    default:
      return says;
  }
}

/** Somebody's grassed, and then somebody's backed him up. */
export function accused(view: View): Cue[] {
  const c = view.claim;
  if (!c) return [];
  if (!c.backed) return [{ clip: 'bang', at: c.time }];
  return [{ clip: 'buzzer', at: c.time }, ...(view.phase === 'last' && view.turn?.slipped ? [{ clip: place(view), at: c.time + 900 }] : [])];
}

/** What any phone might have to do on its own, what only the Speaker's does, and everything Barry could come out with. */
export const ANYONES: readonly string[] = ['ring', 'pickup', 'hangup', ...Array.from({ length: TONES }, (_, i) => `susan-${i + 1}`), ...words.HUSHES.map((h) => h.clip)];
export const EFFECTS: readonly string[] = ['bang', 'cheer', 'groan', 'bell', 'drumroll', 'pip', 'go', 'shutter', 'buzzer', 'engine', 'brake', 'car-door', 'steps', 'creak', 'drive-off', ...Object.values(PLACE_SOUNDS)];
export const HIS: readonly string[] = [
  ...['oi-oi', 'just-the-one'],
  ...[...words.SHOUTS, ...words.RINGS, ...words.CHEERS, ...words.WINCES, words.HANDBRAKE, words.ONE_MORE_YEAR, words.HAS_SHE_GONE].map((l) => l.clip),
];
export const SPEAKERS: readonly string[] = [...EFFECTS, ...HIS.filter(recorded)];
/** Where it is, for game one's player (../party/sound.ts), which starts from /audio/party/. */
export const fileOf = (clip: string): string => (clip in LENGTHS ? `../barry/${clip}` : clip);
