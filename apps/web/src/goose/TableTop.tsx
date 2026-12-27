import type { CSSProperties, ReactNode } from 'react';
import type { PlayerId } from '@orc/goose';
import { Face } from '../party/pieces.tsx';
import { Angry, Feathers } from './antics.tsx';
import { Bird } from './cards.tsx';

// The table (#95): everybody where they're really sat, with you at the bottom and the cards going round to the left. What
// somebody plays happens on it, in front of everybody, so you can see what a card does without being told. It's drawn the
// same for everyone, whatever they know: a swap goes into the middle, and nobody can see who with.

export interface Sat {
  id: PlayerId;
  name: string;
  orc: string;
  you?: boolean;
  away?: boolean;
}

/** What's going on, for as long as it's there. */
export type Doing =
  | { t: 'listen'; on: PlayerId[]; honk: boolean | null }
  | { t: 'peek'; by: PlayerId; on: PlayerId }
  | { t: 'swap'; by: PlayerId }
  | { t: 'pass' };

interface Props {
  /** The way the cards go. */
  sat: Sat[];
  /** Whose go it is. */
  going?: PlayerId | null;
  doing?: Doing | null;
  /** Who the goose is sat with, once that's no secret. */
  goose?: PlayerId | null;
  /** He's only now been found out, so he comes out from behind whoever it was. */
  bursts?: boolean;
  /** Your own orc's got something to say, if you tap him. */
  tap?: (() => void) | null;
  /** In the middle. */
  children?: ReactNode;
  className?: string;
}

/** How tall it is, if it's 100 wide. Everything on it is measured in hundredths of how wide it is. */
const TALL = 104;
const MIDDLE = { x: 50, y: TALL / 2 };

/** You at the bottom, then round to the left: the way it looks from your chair. */
const fromYou = (sat: Sat[]): Sat[] => {
  const you = Math.max(0, sat.findIndex((s) => s.you));
  return [...sat.slice(you), ...sat.slice(0, you)];
};
/** How wide a face is. */
const wide = (n: number) => (n <= 4 ? 23 : n === 5 ? 21 : n === 6 ? 19 : 17);

type Spot = { x: number; y: number };
function spots(n: number): { face: Spot; card: Spot }[] {
  const w = wide(n);
  return Array.from({ length: n }, (_, i) => {
    const turn = Math.PI / 2 + (i * 2 * Math.PI) / n;
    const at = (rx: number, ry: number) => ({ x: MIDDLE.x + rx * Math.cos(turn), y: MIDDLE.y + ry * Math.sin(turn) });
    return { face: at(48 - w / 2, MIDDLE.y - w * 0.64), card: at(48 - w - 6.5, MIDDLE.y - w * 1.28 - 7) };
  });
}
const put = (at: Spot, to: Spot = at) => ({ '--x': at.x, '--y': at.y, '--x2': to.x, '--y2': to.y }) as CSSProperties;

export function TableTop({ sat, going, doing, goose, bursts = false, tap, children, className = '' }: Props) {
  const round = fromYou(sat);
  const at = spots(round.length);
  const spot = (id: PlayerId) => at[round.findIndex((s) => s.id === id)];
  const heard = doing?.t === 'listen' ? doing : null;
  const looking = doing?.t === 'peek' ? [spot(doing.by), spot(doing.on)] : null;
  const home = goose ? spot(goose) : null;
  const found = bursts && home !== undefined && home !== null;
  const says = (id: PlayerId) => (!heard || !heard.on.includes(id) || heard.honk === null ? '' : heard.honk ? '?' : '✗');
  return (
    <div className={`tabletop${doing ? ` does-${doing.t}` : ''}${found ? ' bursts' : ''} ${className}`} style={{ '--tall': TALL, '--face': wide(round.length) } as CSSProperties}>
      <span className="top" />
      {round.map((s, i) => {
        const on = heard?.on.includes(s.id) || (doing?.t === 'peek' && doing.on === s.id);
        const seat = (
          <>
            <Face orc={s.orc} />
            <b>{s.you ? 'You' : s.name}</b>
            {says(s.id) && <i className={heard!.honk ? 'maybe' : 'clear'}>{says(s.id)}</i>}
          </>
        );
        const look = `seat${s.you ? ' you' : ''}${s.away ? ' asleep' : ''}${going === s.id ? ' going' : ''}${on ? ' on' : ''}${heard && !on ? ' off' : ''}${found && goose === s.id ? ' had-goose' : ''}`;
        return s.you && tap ? (
          <button key={s.id} type="button" className={look} style={put(at[i]!.face)} onClick={tap} aria-label="Let your orc have his say">
            {seat}
            <em aria-hidden="true">“</em>
          </button>
        ) : (
          <span key={s.id} className={look} style={put(at[i]!.face)}>
            {seat}
          </span>
        );
      })}
      {round.map((s, i) => (
        <span
          key={s.id}
          className={`back${doing?.t === 'swap' ? (doing.by === s.id ? ' leaves' : ' maybe') : ''}${doing?.t === 'peek' && doing.on === s.id ? ' lifted' : ''}`}
          style={put(at[i]!.card, doing?.t === 'pass' ? at[(i + 1) % at.length]!.card : doing?.t === 'swap' ? MIDDLE : at[i]!.card)}
        >
          <i>?</i>
        </span>
      ))}
      {looking?.[0] && looking[1] && (
        <svg className="look" viewBox={`0 0 100 ${TALL}`} aria-hidden="true">
          <path pathLength="1" d={`M${looking[0].card.x} ${looking[0].card.y}L${looking[1].card.x} ${looking[1].card.y}`} />
        </svg>
      )}
      {found && (
        <span className="from" style={put(home.face)} aria-hidden="true">
          <Feathers />
        </span>
      )}
      {children && <div className="middle">{children}</div>}
      {home && (
        <span className="bird" style={put(home.card, home.face)}>
          {found ? (
            <Angry />
          ) : (
            <svg viewBox="0 0 100 100" role="img" aria-label="The goose">
              <Bird />
            </svg>
          )}
        </span>
      )}
    </div>
  );
}
