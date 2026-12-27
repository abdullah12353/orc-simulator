import type { CSSProperties, ReactNode } from 'react';
import type { CardId } from '@orc/goose';
import { CARDS } from './words.ts';
import './cards.css';

// The pack (#95). Players have faces and cards don't: an orc on a card would only look like somebody at the table. Each
// card's got its own colour and its own picture, so you can tell what was played from the list without reading it.

const INK = '#1d1a16';
const GREEN = '#7c8f45';

const Back = ({ x, y, w, turn = 0 }: { x: number; y: number; w: number; turn?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <rect x={-w / 2} y={-w * 0.7} width={w} height={w * 1.4} rx={w * 0.12} fill="#fbf4e2" stroke={INK} strokeWidth="3.5" />
    <rect x={-w / 2 + 4.5} y={-w * 0.7 + 4.5} width={w - 9} height={w * 1.4 - 9} rx={w * 0.05} fill="#6d3b78" />
  </g>
);
/** An arrow round part of a circle, with its head on the end. */
const Curl = ({ from, to, r }: { from: number; to: number; r: number }) => {
  const at = (deg: number, d = r) => [50 + d * Math.cos((deg * Math.PI) / 180), 50 + d * Math.sin((deg * Math.PI) / 180)].map((n) => n.toFixed(1)).join(' ');
  return (
    <>
      <path d={`M${at(from)}A${r} ${r} 0 0 1 ${at(to)}`} fill="none" stroke={INK} strokeWidth="5" />
      <path d={`M${at(to, r - 8)}L${at(to + 17)}L${at(to, r + 8)}z`} fill={INK} />
    </>
  );
};

const ART: Record<CardId, ReactNode> = {
  // An orc's ear, and what it's picking up.
  listen: (
    <g strokeLinecap="round" strokeLinejoin="round" stroke={INK} strokeWidth="4">
      <path d="M36 95C36 84 26 76 25 60 24 42 36 31 52 30 66 27 82 18 94 6 93 24 88 38 79 47 82 62 72 69 64 75 57 81 58 88 58 95z" fill={GREEN} />
      <path d="M41 60C40 48 48 42 60 42M44 70C50 61 64 62 62 71 60 78 51 77 48 85" fill="none" />
      <circle cx="35" cy="83" r="5" fill="#f3c04b" strokeWidth="3" />
      <path d="M15 46C10 54 10 66 15 74M5 38C-2 52-2 68 5 82" fill="none" stroke="#a81e14" strokeWidth="5" />
    </g>
  ),
  // Somebody having a look over the top of it.
  peek: (
    <g strokeLinejoin="round" stroke={INK} strokeWidth="4">
      <path d="M23 45L2 27 22 62zM77 45L98 27 78 62z" fill={GREEN} />
      <path d="M21 66C18 32 32 13 50 13S82 32 79 66z" fill={GREEN} />
      <path d="M30 33L46 40M70 33L54 40" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="39" cy="47" rx="8" ry="7" fill="#ffe27a" strokeWidth="3" />
      <ellipse cx="61" cy="47" rx="8" ry="7" fill="#ffe27a" strokeWidth="3" />
      <circle cx="40" cy="50" r="3" fill={INK} stroke="none" />
      <circle cx="60" cy="50" r="3" fill={INK} stroke="none" />
      <rect x="14" y="61" width="72" height="50" rx="6" fill="#fbf4e2" />
      <rect x="21" y="68" width="58" height="50" rx="3" fill="#6d3b78" stroke="none" />
      {[22, 32, 58, 68].map((x) => (
        <rect key={x} x={x} y="54" width="10" height="17" rx="5" fill={GREEN} strokeWidth="3" />
      ))}
    </g>
  ),
  swap: (
    <g strokeLinecap="round" strokeLinejoin="round">
      <Back x={29} y={50} w={32} turn={-9} />
      <Back x={71} y={50} w={32} turn={9} />
      <path d="M22 16C38 2 62 2 74 14M78 84C62 98 38 98 26 86" fill="none" stroke={INK} strokeWidth="5" />
      <path d="M66 18L80 20 78 5zM34 82L20 80 22 95z" fill={INK} stroke={INK} strokeWidth="2" />
    </g>
  ),
  pass: (
    <g strokeLinecap="round" strokeLinejoin="round">
      <Curl from={205} to={236} r={37} />
      <Curl from={295} to={326} r={37} />
      <Curl from={25} to={56} r={37} />
      <Curl from={115} to={146} r={37} />
      {[
        [50, 17],
        [83, 50],
        [50, 83],
        [17, 50],
      ].map(([x, y]) => (
        <Back key={`${x}${y}`} x={x!} y={y!} w={20} />
      ))}
    </g>
  ),
  goose: <Bird />,
};

/** Him. A bird, not a card. */
export function Bird() {
  return (
    <g transform="translate(-1 -1) scale(.51)" stroke={INK} strokeWidth="7" strokeLinejoin="round">
      <path d="M100 150l12 0v24l16 8H96zM78 148l14 2-4 24 14 8H70z" fill="#e8832a" />
      <path d="M38 36C42 24 53 17 65 19 80 21 88 33 86 49 84 66 76 80 78 96 96 84 126 82 150 92 166 98 180 96 194 86 192 106 184 122 170 134 154 148 132 153 112 153 92 154 82 151 74 146 58 138 50 118 54 96 57 80 62 68 60 58 52 58 44 56 38 52z" fill="#fff" />
      <path d="M40 35L4 47 40 54z" fill="#e8832a" />
      <path d="M98 118C116 128 140 124 156 112" fill="none" strokeLinecap="round" />
      <circle cx="61" cy="36" r="5" fill={INK} stroke="none" />
    </g>
  );
}

export const Picture = ({ card }: { card: CardId }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    {ART[card]}
  </svg>
);

/** One card, face up. `--w` is how wide, and everything on it goes by that. */
export const CardFace = ({ card, wide }: { card: CardId; wide?: string }) => (
  <span className={`card-face is-${card}`} style={wide ? ({ '--w': wide } as CSSProperties) : undefined}>
    <span className="art">
      <Picture card={card} />
    </span>
    <b>{CARDS[card].name}</b>
  </span>
);

/** Only its picture, for a list. */
export const Chip = ({ card }: { card: CardId }) => (
  <span className={`chip is-${card}`}>
    <Picture card={card} />
  </span>
);

export const Turnip = () => (
  <svg className="turnip" viewBox="0 0 40 44" aria-hidden="true">
    <path d="M20 15C17 9 11 6 7 8c2 5 7 8 12 8M20 15c0-7 3-12 7-13 2 5-1 10-6 13" fill="#6f8f3c" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    <path d="M20 15c9-3 16 1 16 9 0 9-9 13-15 19C16 37 4 33 4 24c0-8 7-12 16-9z" fill="#fbf4e2" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M5 22c1-7 8-10 15-7 8-3 14 0 15.5 7-8 4-22 4-30.5 0z" fill="#8d4a86" />
  </svg>
);
export const Turnips = ({ n }: { n: number }) =>
  n > 0 && (
    <span className="won" role="img" aria-label={`${n} turnip${n === 1 ? '' : 's'}`}>
      {Array.from({ length: n }, (_, i) => (
        <Turnip key={i} />
      ))}
    </span>
  );
