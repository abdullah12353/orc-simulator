import type { CSSProperties } from 'react';
import './antics.css';

// The daft bits (#95): what the goose, the burp and the moat get up to. All of it's on top of a screen that already says
// what's happened, never instead of it, none of it says anything the words don't, and it's all out of the way before the
// words are. Anybody who's asked their phone for less motion only gets the words.

const INK = '#1d1a16';

/** The goose off the card, in a mood. His beak goes when the recording does (./antics.css), `--honk-at` after he turns up. */
export const Angry = ({ className = '' }: { className?: string }) => (
  <svg className={`angry ${className}`} viewBox="0 0 200 200" aria-hidden="true">
    <g stroke={INK} strokeWidth="7" strokeLinejoin="round">
      <path className="foot" d="M100 146h12v28l16 8H96z" fill="#e8832a" />
      <path className="foot other" d="M78 144l14 2-4 28 14 8H70z" fill="#e8832a" />
      <g className="neck">
        <path d="M38 36C42 24 53 17 65 19 80 21 88 33 86 49 84 66 76 80 78 96 96 84 126 82 150 92 166 98 180 96 194 86 192 106 184 122 170 134 154 148 132 153 112 153 92 154 82 151 74 146 58 138 50 118 54 96 57 80 62 68 60 58 52 58 44 56 38 52z" fill="#fff" />
        <path className="shut" d="M40 35L4 47 40 54z" fill="#e8832a" />
        <g className="agape">
          <path d="M42 38L8 66 46 57z" fill="#e8832a" />
          <path d="M41 42L16 46 42 54z" fill="#a81e14" />
          <path d="M42 30L2 26 40 46z" fill="#e8832a" />
          <path d="M-8 6L-30 -6M-14 32L-40 34M-8 60L-28 74" fill="none" stroke="#fff6e6" strokeWidth="8" strokeLinecap="round" />
        </g>
        <circle cx="61" cy="38" r="5" fill={INK} stroke="none" />
        <path d="M48 23L72 32" fill="none" strokeLinecap="round" />
      </g>
      <path className="wing" d="M94 124C92 88 112 52 152 34 150 48 152 54 166 54 160 66 160 72 172 76 160 104 132 128 106 130z" fill="#fff" />
    </g>
  </svg>
);

/** Straight across everybody's phone. */
export const Barges = () => (
  <span className="barges" aria-hidden="true">
    <Angry />
  </span>
);

const PUFFS = [
  { left: 4, wide: 62, at: 0 },
  { left: 46, wide: 48, at: 0.22 },
  { left: 22, wide: 36, at: 0.5 },
];
const BLOBS = [
  [62, 74, 34],
  [104, 52, 42],
  [146, 76, 32],
  [96, 88, 34],
] as const;
/** What a burp leaves behind. */
export const Cloud = () => (
  <span className="puffs" aria-hidden="true">
    {PUFFS.map((p) => (
      <svg key={p.at} viewBox="0 0 200 130" style={{ '--left': `${p.left}%`, '--wide': `${p.wide}%`, '--at': `${p.at}s` } as CSSProperties}>
        {BLOBS.map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} fill={INK} stroke={INK} strokeWidth="10" />
        ))}
        {BLOBS.map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} fill="#a9c46c" />
        ))}
        <path d="M78 62c4-14 22-18 30-8s-2 22-10 16M130 84c8-6 18 0 14 8" fill="none" stroke="#6f8f3c" strokeWidth="6" strokeLinecap="round" />
      </svg>
    ))}
  </span>
);

const many = (n: number, how: (i: number) => Record<string, string>) => Array.from({ length: n }, (_, i) => <i key={i} style={how(i) as CSSProperties} />);

/** He's come out of there in a hurry. */
export const Feathers = () => <span className="feathers">{many(7, (i) => ({ '--turn': `${i * 51 - 20}deg`, '--far': `${17 + ((i * 7) % 11)}cqw`, '--at': `${(i % 3) * 0.05}s` }))}</span>;

const TIPS = [
  [16, 50, 9],
  [58, 26, 11],
  [101, 13, 10],
  [144, 28, 12],
  [186, 54, 8],
] as const;
const CROWN = 'M22 124C28 96 22 74 11 54L21 46C32 62 42 74 50 78 56 62 56 46 50 30L66 22C76 40 82 56 86 66 92 52 95 34 95 14L108 14C108 36 112 54 117 68 124 58 130 44 137 24L152 32C146 50 148 66 152 80 160 76 170 66 180 48L191 58C182 76 176 98 180 124z';
/** A big lad going in: a wall of it goes up, and then it all comes down again. */
export const Splash = () => (
  <span className="splash">
    <svg viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true">
<g fill="#75803f" stroke={INK} strokeWidth="6" strokeLinejoin="round">
        <path d={CROWN} />
        {TIPS.map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} />
        ))}
      </g>
      <path d={CROWN} fill="#75803f" />
      {TIPS.map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill="#75803f" />
      ))}
      <path d="M30 104C34 88 32 76 27 64M74 100C78 76 74 56 68 42M128 98C126 74 130 56 136 44M172 104C168 90 172 78 176 68" fill="none" stroke="#a3ad62" strokeWidth="5" strokeLinecap="round" />
    </svg>
    {many(12, (i) => ({ '--across': `${(i - 5.5) * 1.9}rem`, '--up': `${8 + ((i * 5) % 7) * 1.1}rem`, '--size': `${0.8 + ((i * 3) % 4) * 0.35}rem`, '--at': `${0.26 + ((i * 2) % 5) * 0.04}s` }))}
  </span>
);
