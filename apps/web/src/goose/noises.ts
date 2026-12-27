// Who makes what noise in Who's Got the Goose? (#95). Nothing here was recorded for it: it's game one's clips
// (../party/clips.ts), and they turned out to suit. A honk or a burp in the middle of a round is a clue, so nothing else is
// ever let near one. The orcs only pipe up when somebody taps for it, when it's one of them having a go, or when it's over.
import { LENGTHS } from '../party/clips.ts';
import { playClip } from '../party/sound.ts';

/** `float` is owning up to being the goose, `deny` is swearing he isn't, and there are two of everything but heckles. */
type Kind = 'name' | 'noise' | 'heckle' | 'float' | 'deny';
/** Two of the orcs at a full table have never been given a voice. */
const INSTEAD: Record<Kind, string> = { name: 'growl', noise: 'growl', heckle: 'grunt', float: 'goose', deny: 'groan' };

/** Which clip it'd be. The same number's always the same clip, so every phone can say how long it'll be. */
export function clipFor(orc: string, kind: Kind, n: number): string {
  const many = kind === 'heckle' ? 4 : 2;
  const which = (Math.abs(n) % many) + 1;
  const clip = kind === 'name' ? `${orc}-name` : kind === 'noise' || kind === 'heckle' ? `${orc}-${kind}-${which}` : `${orc}-${kind}${which === 1 ? '' : '-2'}`;
  return clip in LENGTHS ? clip : INSTEAD[kind];
}
export const lasts = (clip: string): number => LENGTHS[clip] ?? 1_500;

export const pipeUp = (orc: string, kind: Kind, n: number): void => void playClip(clipFor(orc, kind, n), { chat: true });
