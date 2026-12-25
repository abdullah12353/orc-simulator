// Everything in and around the Leavers Arms that Barry's film needs drawing: the walls, the furniture, a goat, her car.
import type { ReactNode } from 'react';
import { Box, BRASS, BRASS_DARK, CREAM, Drawn, GREEN, H, INK, POSTER, RED, W } from './kit.tsx';

export const CARPET = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='96' height='64' viewBox='0 0 96 64'><path fill='#6d1f1b' d='M0 0h96v64H0z'/><g fill='none' stroke-width='3.500' stroke-linecap='round'><path stroke='#d3a94e' d='M8 32c0-14 20-18 26-6s-8 20-14 12 4-12 7-7M88 32c0 14-20 18-26 6s8-20 14-12-4 12-7 7'/><path stroke='#487a56' d='M34 60c6-14 22-14 28 0M34 4c6 14 22 14 28 0M-6 60c6-8 14-8 18-2M84 6c6 6 14 4 18-2'/></g><g fill='#d3a94e'><circle cx='48' cy='32' r='4'/><circle cx='0' cy='4' r='3'/><circle cx='96' cy='60' r='3'/></g></svg>`)}")`;

// ---- inside

/** Green boards, and whatever light there is. */
export const Wall = ({ lamp = [360, 220] }: { lamp?: [number, number] }) => (
  <Drawn>
    <defs>
      <radialGradient id="lamp" gradientUnits="userSpaceOnUse" cx={lamp[0]} cy={lamp[1]} r="640">
        <stop offset="0" stopColor="#6a9465" />
        <stop offset="0.45" stopColor="#31593d" />
        <stop offset="1" stopColor="#12241a" />
      </radialGradient>
    </defs>
    <rect width={W} height={H} fill="url(#lamp)" />
    {Array.from({ length: 11 }, (_, i) => (
      <g key={i}>
        <path d={`M${44 + i * 64} 0V${H}`} stroke="#0f1f16" strokeWidth="5" opacity="0.75" />
        <path d={`M${49 + i * 64} 0V${H}`} stroke="#9fc08f" strokeWidth="2" opacity="0.25" />
      </g>
    ))}
  </Drawn>
);
export const Carpet = ({ y }: { y: number }) => <Box x={0} y={y} w={W} h={H - y} style={{ background: `linear-gradient(#0007, transparent 40%), ${CARPET} 50% 0 / 132px 88px`, borderTop: `6px solid ${INK}`, outline: `14px solid #3b2417` }} />;

/** The edge of a table, with everybody sat behind it. */
export const Table = ({ y, h = 34 }: { y: number; h?: number }) => (
  <g stroke={INK} strokeWidth="6">
    <path fill="#9a673c" d={`M-10 ${y}h740v${h}h-740z`} />
    <path fill="#5b3a22" d={`M-10 ${y + h}h740v${H}h-740z`} />
    <path fill="none" stroke="#d29d66" strokeWidth="4" opacity="0.55" d={`M0 ${y + 11}h720`} />
    <path fill="none" stroke="#3d2414" strokeWidth="3" opacity="0.6" d={`M0 ${y + h + 30}c180 10 300-8 460 2s200 6 260 0M0 ${y + h + 66}c140-8 320 10 460 0s180-6 260 2`} />
  </g>
);
/** The back of the bench, between one row of them and the next. */
export const Settle = ({ y, h = 110 }: { y: number; h?: number }) => (
  <g stroke={INK} strokeWidth="6" strokeLinejoin="round">
    <path fill="#6b2a20" d={`M-10 ${y}h740v${h}h-740z`} />
    <path fill="none" stroke="#9c4a3a" strokeWidth="4" d={`M0 ${y + 14}h720`} />
  </g>
);
/** The top of one, from above. */
export const Tabletop = () => (
  <Drawn>
    <rect width={W} height={H} fill="#8a5a33" />
    {Array.from({ length: 7 }, (_, i) => (
      <g key={i}>
        <rect x="-10" y={i * 112 - 20} width="740" height="112" fill={['#8f5e36', '#83542e', '#96653b'][i % 3]} stroke={INK} strokeWidth="5" />
        <path fill="none" stroke="#4b2d18" strokeWidth="3" opacity="0.5" d={`M0 ${i * 112 + 14}c160 14 260-10 420 4s220-8 300 0M0 ${i * 112 + 52}c120-10 300 14 440 0s200 8 280-2`} />
      </g>
    ))}
    <defs>
      <radialGradient id="tabletop" cx="0.5" cy="0.4" r="0.75">
        <stop offset="0.4" stopOpacity="0" />
        <stop offset="1" stopColor="#170b04" stopOpacity="0.75" />
      </radialGradient>
    </defs>
    <rect width={W} height={H} fill="url(#tabletop)" />
  </Drawn>
);

export const Bottle = ({ x, y, h, fill }: { x: number; y: number; h: number; fill: string }) => (
  <g stroke={INK} strokeWidth="4" strokeLinejoin="round">
    <path fill={fill} d={`M${x} ${y}v${-h * 0.55}q0 -${h * 0.12} ${h * 0.1} -${h * 0.16}v-${h * 0.24}h${h * 0.13}v${h * 0.24}q${h * 0.1} ${h * 0.04} ${h * 0.1} ${h * 0.16}v${h * 0.55}z`} />
    <path fill={CREAM} strokeWidth="3" d={`M${x + 1} ${y - h * 0.42}h${h * 0.33 - 2}v${h * 0.24}h-${h * 0.33 - 2}z`} />
    <path stroke="#fff" strokeWidth="3" opacity="0.4" d={`M${x + 7} ${y - h * 0.5}v${h * 0.42}`} />
  </g>
);
/** A pint, stood on something. */
export const Pint = ({ x, y, s = 1, turn = 0 }: { x: number; y: number; s?: number; turn?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} stroke={INK} strokeWidth="5" strokeLinejoin="round">
    <path fill="none" strokeWidth="13" d="M34 -84c34-8 38 52 4 52" />
    <path fill="none" stroke="#dfe7df" strokeWidth="5" d="M34 -84c34-8 38 52 4 52" />
    <path fill="#d98a1f" d="M-36 -108h72l-6 108h-60z" />
    <path fill="none" stroke="#f0b95a" strokeWidth="7" opacity="0.8" d="M-20 -84l5 68" />
    <path fill="#fff6e6" d="M-42 -106c-6-22 14-32 27-22 9-16 32-12 34 4 15-4 25 14 15 26-22 9-56 8-76-8z" />
  </g>
);

/** A cobweb with its corner at x, y, between two angles. */
export function Web({ x, y, r, from, to, spokes = 5, rings = 5 }: { x: number; y: number; r: number; from: number; to: number; spokes?: number; rings?: number }) {
  const at = (i: number, d: number) => {
    const a = ((from + ((to - from) * i) / (spokes - 1)) * Math.PI) / 180;
    return `${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}`;
  };
  return (
    <g fill="none" stroke="#f4f1e6" strokeWidth="2.200" opacity="0.8" strokeLinecap="round">
      {Array.from({ length: spokes }, (_, i) => (
        <path key={i} d={`M${x} ${y}L${at(i, r * (i % 2 ? 0.92 : 1))}`} />
      ))}
      {Array.from({ length: rings }, (_, k) =>
        Array.from({ length: spokes - 1 }, (_, i) => {
          const d = (r * (k + 1)) / (rings + 0.7);
          return <path key={`${k}.${i}`} strokeWidth="1.800" d={`M${at(i, d)}Q${at(i + 0.5, d * 0.8)} ${at(i + 1, d)}`} />;
        }),
      )}
    </g>
  );
}

const PAPER_HATS = ['#c0392b', '#d9a521', '#3f7d4e', '#6b4a96', '#d56a1f', '#2f6f9f', '#c94f7c', '#8fae2f', '#b8302a'];
/** Out of a cracker. */
export const PaperHat = ({ w, fill }: { w: number; fill: string }) => {
  const tips = 6;
  const zig = Array.from({ length: tips }, (_, k) => `L${(w * (k + 0.5)) / tips} ${-46 + (k % 2) * 5}L${(w * (k + 1)) / tips} -22`).join('');
  return <path fill={fill} stroke={INK} strokeWidth="4.500" strokeLinejoin="round" d={`M0 0L0 -22${zig}L${w} 0Q${w / 2} 14 0 0Z`} />;
};
/** One for every Christmas he's been in here. */
export const Christmases = ({ x, y }: { x: number; y: number }) =>
  PAPER_HATS.map((fill, i) => {
    const w = 196 - i * 4;
    return (
      <g key={i} transform={`translate(${x - w / 2 + Math.sin(i * 2.4) * 7} ${y - i * 24}) rotate(${Math.sin(i * 1.9) * 3.5} ${w / 2} 0)`}>
        <PaperHat w={w} fill={fill} />
      </g>
    );
  });

/** Heavy, red, and somebody quite big's behind it. */
export function Drape({ cx, half, top, foot, belly }: { cx: number; half: number; top: number; foot: number; belly: number }) {
  const folds = 13;
  const edges = Array.from({ length: folds + 1 }, (_, i) => {
    const x0 = cx - half + (2 * half * i) / folds;
    return Array.from({ length: 58 }, (_, k) => {
      const y = top + ((foot - top) * k) / 57;
      const out = Math.exp(-(((y - belly) / 125) ** 2));
      const x = x0 + ((x0 - cx) / half) * 66 * out + Math.sin(y / 70 + i * 1.7) * 5 * (1 - out);
      return `${x.toFixed(1)} ${(k === 57 ? y + Math.sin(i * 1.9) * 9 : y).toFixed(1)}`;
    });
  });
  return (
    <g strokeLinejoin="round">
      {edges.slice(0, -1).map((left, i) => (
        <path key={i} fill={['#a52a23', '#7d1b17', '#bb3a30', '#8d211c'][i % 4]} stroke={INK} strokeWidth="4" d={`M${left.join('L')}L${[...edges[i + 1]!].reverse().join('L')}Z`} />
      ))}
      <defs>
        <radialGradient id="belly-light" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffc3ab" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffc3ab" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="belly-dark" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#1a0505" stopOpacity="0.7" />
          <stop offset="1" stopColor="#1a0505" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={cx - 24} cy={belly - 36} rx={half * 0.72} ry="112" fill="url(#belly-light)" />
      <ellipse cx={cx + 10} cy={belly + 118} rx={half * 0.95} ry="46" fill="url(#belly-dark)" />
    </g>
  );
}

export const Shoe = ({ x, y, flip }: { x: number; y: number; flip?: boolean }) => (
  <g transform={`translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}`} stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    <path fill="#4b5560" d="M-34 -46h70l4 40h-78z" />
    <path fill="#7b4a26" d="M-40 -12C-20 -22 24 -22 38 -14L42 34C10 44 -70 48 -112 42 -128 38 -128 20 -112 12 -84 2 -58 -2 -40 -12Z" />
    <path fill="#2a1a10" d="M-124 32C-120 44 -112 48 -98 49L44 43V32C0 42 -80 44 -124 32Z" />
    <path fill="none" strokeWidth="4" stroke="#e9e2d0" d="M-48 -4l16 14M-34 -8l14 14M-20 -10l12 14" />
    <path fill="none" stroke="#c98a55" strokeWidth="4" opacity="0.8" d="M-108 20c10-6 22-9 34-11" />
  </g>
);
/** An orc's, stood up, with its toe to the right. */
export const Boot = () => (
  <g stroke={INK} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
    <path fill="#3a2415" d="M-96 -150C-60 -166 6 -166 34 -150L30 -128C0 -140 -62 -140 -92 -128Z" />
    <path fill="#7b4a26" d="M-92 -146C-60 -134 0 -134 32 -146C30 -100 34 -62 48 -36C66 -8 116 -2 146 18C166 32 168 58 164 76L-100 76C-108 40 -92 0 -92 -40C-92 -80 -96 -110 -92 -146Z" />
    <path fill="#5f3719" strokeWidth="5" d="M96 -8C128 2 160 18 164 48L164 76L112 76C98 54 90 20 96 -8Z" />
    <path fill="#2a1a10" d="M-108 74H170C176 88 172 100 162 104H-20L-26 116H-102C-112 104 -112 88 -108 74Z" />
    <path fill="none" stroke="#c98a55" strokeWidth="4" opacity="0.8" d="M-76 -110C-74 -60 -78 -20 -84 20M116 12C128 18 138 26 144 38" />
    {[0, 1, 2, 3].map((i) => (
      <path key={i} fill="none" stroke="#e9e2d0" strokeWidth="8" d={`M${-8 + i * 10} ${-116 + i * 27}l44 ${12 - i * 2}`} />
    ))}
    {[-70, -44, 20, 52, 84, 116].map((x) => (
      <circle key={x} cx={x} cy="102" r="6" fill="#a9a294" strokeWidth="3" />
    ))}
    <path fill="#4a4a22" strokeWidth="4" d="M-60 74c4-22 22-20 26-6 6-12 24-10 26 6z" />
  </g>
);

export const Handset = ({ x, y, turn, s = 1 }: { x: number; y: number; turn: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} stroke={INK} strokeWidth="5" strokeLinejoin="round">
    <rect x="-42" y="-98" width="84" height="196" rx="15" fill="#26231d" />
    <rect x="-33" y="-86" width="66" height="166" rx="5" fill={RED} strokeWidth="3" />
    <circle cx="-20" cy="-72" r="6" fill="#111" strokeWidth="2" />
  </g>
);

export const Cone = ({ x, y, s = 1, turn = 0 }: { x: number; y: number; s?: number; turn?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`} stroke={INK} strokeWidth="5" strokeLinejoin="round">
    <path fill="#d9591b" d="M-18 -170C-12 -178 12 -178 18 -170L62 -14H-62Z" />
    <path fill="#fff6e6" d="M-33 -118C-12 -110 12 -110 33 -118L45 -74C16 -62 -16 -62 -45 -74Z" />
    <path fill="#b8430f" d="M-92 -18C-40 -6 40 -6 92 -18L96 8C40 22 -40 22 -96 8Z" />
    <path stroke="#ffb27d" strokeWidth="5" opacity="0.7" fill="none" d="M-12 -158L-46 -26" />
  </g>
);

export const Pie = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    <path fill="#b7763a" d="M-84 0L-66 46C-30 58 30 58 66 46L84 0Z" />
    <path fill="#e0a75c" d="M-90 2C-92 -46 -46 -62 0 -62S92 -46 90 2C74 14 66 2 52 12 40 18 30 4 16 14 4 20 -8 4 -22 14 -34 18 -44 4 -58 12 -70 16 -80 12 -90 2Z" />
    <path fill="none" d="M-22 -36l10 16M4 -40v18M30 -34l-8 14" />
    <path fill="none" stroke="#b9ad93" strokeWidth="6" d="M-28 -78c-10-12 10-20 0-34M4 -82c-10-12 10-20 0-34M36 -78c-10-12 10-20 0-34" />
  </g>
);

// ---- coats

/** A coat on a peg, and whoever's in it. */
export const Coat = ({ x, y, w, h, fill, lining, collar, children }: { x: number; y: number; w: number; h: number; fill: string; lining: string; collar: string; children?: ReactNode }) => (
  <g transform={`translate(${x} ${y})`} stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    <path fill={fill} d={`M${-w * 0.36} 26C${-w * 0.62} 40 ${-w * 0.62} ${h * 0.3} ${-w * 0.66} ${h * 0.62}L${-w * 0.44} ${h * 0.64}L${-w * 0.36} ${h * 0.3}Z`} />
    <path fill={fill} d={`M${w * 0.36} 26C${w * 0.62} 40 ${w * 0.62} ${h * 0.3} ${w * 0.66} ${h * 0.62}L${w * 0.44} ${h * 0.64}L${w * 0.36} ${h * 0.3}Z`} />
    <path fill={fill} d={`M${-w * 0.36} 26C${-w * 0.2} 8 ${w * 0.2} 8 ${w * 0.36} 26C${w * 0.42} ${h * 0.4} ${w * 0.5} ${h * 0.75} ${w * 0.5} ${h}C${w * 0.2} ${h + 12} ${-w * 0.2} ${h + 12} ${-w * 0.5} ${h}C${-w * 0.5} ${h * 0.75} ${-w * 0.42} ${h * 0.4} ${-w * 0.36} 26Z`} />
    <path fill={collar} d={`M${-w * 0.24} 14L0 ${h * 0.24}L${w * 0.24} 14C${w * 0.12} 2 ${-w * 0.12} 2 ${-w * 0.24} 14Z`} />
    <path fill={lining} d={`M${-w * 0.12} 12L0 ${h * 0.14}L${w * 0.12} 12C${w * 0.05} 6 ${-w * 0.05} 6 ${-w * 0.12} 12Z`} />
    <path fill="none" d={`M0 ${h * 0.24}V${h + 7}`} />
    {[0.36, 0.52, 0.68].map((at) => (
      <circle key={at} cx={w * 0.07} cy={h * at} r="6" fill={lining} strokeWidth="4" />
    ))}
    {children}
  </g>
);
export const Pegs = ({ y, at }: { y: number; at: number[] }) => (
  <g stroke={INK} strokeWidth="5" strokeLinejoin="round">
    <path fill="#7a4d2b" d={`M-10 ${y - 26}h740v52h-740z`} />
    <path fill="none" stroke="#c08a55" strokeWidth="4" opacity="0.6" d={`M0 ${y - 14}h720`} />
    {at.map((x) => (
      <g key={x}>
        <path fill="none" stroke={INK} strokeWidth="15" strokeLinecap="round" d={`M${x} ${y}c0 22 0 26 0 34`} />
        <path fill="none" stroke={BRASS} strokeWidth="7" strokeLinecap="round" d={`M${x} ${y}c0 22 0 26 0 34`} />
        <circle cx={x} cy={y} r="12" fill={BRASS} />
      </g>
    ))}
  </g>
);

// ---- the goat

const GOAT = '#efe9db';
/** Side on, looking left, and eating something it shouldn't. */
export const Goat = ({ x, y, s = 1, flip, hat }: { x: number; y: number; s?: number; flip?: boolean; hat?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    {[118, 232].map((leg) => (
      <g key={leg}>
        <path fill="#cfc6b2" d={`M${leg} 214l3 74h16l5 -74z`} />
        <path fill={INK} d={`M${leg + 2} 278h18l2 14h-22z`} />
      </g>
    ))}
    {[88, 206].map((leg) => (
      <g key={leg}>
        <path fill={GOAT} d={`M${leg - 6} 200l6 92h18l10 -92z`} />
        <path fill={INK} d={`M${leg - 1} 282h20l2 14h-24z`} />
      </g>
    ))}
    <path fill={GOAT} d="M256 150C262 128 280 126 290 142 280 154 272 164 260 170Z" />
    <path fill={GOAT} d="M62 160C92 130 190 124 236 138 264 148 270 182 260 210 250 232 226 236 200 232L110 236C80 236 64 214 60 190Z" />
    <path fill="#c2a678" stroke="none" opacity="0.8" d="M150 136C186 130 222 134 240 146 246 170 214 186 184 178 160 172 142 156 150 136Z" />
    <path fill={GOAT} d="M62 206C44 176 38 142 40 112L88 92C94 118 104 134 122 144Z" />
    <path fill={GOAT} d="M32 126C32 146 37 158 46 168 52 154 54 140 52 126Z" />
    <path fill="#b59a72" d="M66 62C64 34 84 12 116 8 100 24 92 42 90 68Z" />
    <path fill="none" strokeWidth="3" d="M70 46l18 8M76 32l18 10M88 20l12 10" />
    <path fill={GOAT} d="M88 66C68 54 44 62 28 84 16 98 4 106 6 120 10 134 30 134 46 128 64 124 84 118 94 100 100 88 98 74 88 66Z" />
    <path fill={GOAT} d="M88 80C106 68 126 74 134 88 116 100 98 98 88 92Z" />
    <ellipse cx="56" cy="86" rx="11" ry="10" fill="#e2a72e" strokeWidth="4" />
    <rect x="47" y="83" width="18" height="6" rx="3" fill={INK} stroke="none" />
    <path fill="none" d="M10 108l7 3M8 121c12 4 24 1 32-6" />
    {hat && (
      <g transform="translate(-28 142) rotate(16) scale(.62)">
        <PaperHat w={110} fill={hat} />
      </g>
    )}
  </g>
);
/** Head on. It knows what it did. */
export const GoatFace = ({ x, y, s = 1, hat }: { x: number; y: number; s?: number; hat?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) translate(-120 0)`} stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    <path fill={GOAT} d="M76 170C60 220 52 270 50 330H190C188 270 180 220 164 170Z" />
    {['', 'translate(240 0) scale(-1 1)'].map((side) => (
      <g key={side} transform={side}>
        <path fill="#b59a72" d="M94 70C92 38 70 12 34 4 46 30 56 58 78 84Z" />
        <path fill="none" strokeWidth="3" d="M56 24l14 -8M68 42l18 -10M76 60l16 -8" />
        <path fill={GOAT} d="M70 102C44 88 14 96 0 116 24 134 54 134 74 122Z" />
        <path fill="#d9a995" stroke="none" d="M58 108C42 102 26 106 16 115 32 122 46 122 60 117Z" />
      </g>
    ))}
    <path fill={GOAT} d="M104 236C108 266 114 280 120 290 126 280 132 266 136 236Z" />
    <path fill={GOAT} d="M120 54C92 54 70 70 67 100 65 132 80 160 87 196 93 226 104 240 120 240S147 226 153 196C160 160 175 132 173 100 170 70 148 54 120 54Z" />
    <path fill="#c2a678" stroke="none" opacity="0.8" d="M120 58C108 62 106 90 110 124 113 146 127 146 130 124 134 90 132 62 120 58Z" />
    {[90, 150].map((cx) => (
      <g key={cx}>
        <ellipse cx={cx} cy="112" rx="14" ry="13" fill="#e2a72e" />
        <rect x={cx - 11} y="108" width="22" height="8" rx="4" fill={INK} stroke="none" />
      </g>
    ))}
    <path fill="none" d="M106 190l6 6M134 190l-6 6M120 204v10M98 218c14 8 30 8 44 0" />
    {hat && (
      <g transform="translate(134 246) rotate(14) scale(.8)">
        <PaperHat w={110} fill={hat} />
      </g>
    )}
  </g>
);

// ---- outside, and her car

export const Night = ({ y }: { y: number }) => (
  <>
    <defs>
      <linearGradient id="night" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0e1428" />
        <stop offset="1" stopColor="#3a3350" />
      </linearGradient>
      <linearGradient id="road" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2a2a30" />
        <stop offset="1" stopColor="#15151a" />
      </linearGradient>
    </defs>
    <rect width={W} height={y} fill="url(#night)" />
    <rect y={y} width={W} height={H - y} fill="url(#road)" />
    {[[60, 130], [150, 190], [250, 120], [560, 150], [650, 210], [470, 180], [690, 120], [350, 170]].map(([sx, sy]) => (
      <circle key={sx} cx={sx} cy={sy} r="2.500" fill="#f3e3b8" opacity="0.8" />
    ))}
  </>
);
const Plate = ({ x, y, w, fill }: { x: number; y: number; w: number; fill: string }) => (
  <g transform={`translate(${x - w / 2} ${y})`}>
    <rect width={w} height={w * 0.26} rx="4" fill={fill} stroke={INK} strokeWidth="4" />
    <text x={w / 2} y={w * 0.215} textAnchor="middle" style={{ font: `400 ${w * 0.225}px ${POSTER}`, letterSpacing: '0.08em' }} fill={INK} stroke="none">
      SU54N
    </text>
  </g>
);
/** Coming. There's nobody to see behind the glass: it's only ever the lights. */
export const CarFront = ({ x, y, s = 1, glare = 1 }: { x: number; y: number; s?: number; glare?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke={INK} strokeWidth="6" strokeLinejoin="round">
    <ellipse cx="0" cy="126" rx="240" ry="22" fill="#000" opacity="0.5" stroke="none" />
    <path fill="#22201c" d="M-190 84h62v50h-62zM128 84h62v50h-62z" />
    <path fill="#8fa9b5" d="M-118 -132C-60 -146 60 -146 118 -132L160 -36H-160Z" />
    <path fill="#17212b" d="M-104 -116C-54 -128 54 -128 104 -116L136 -42H-136Z" />
    <path fill="none" stroke="#5f7686" strokeWidth="5" d="M-92 -50l70 -44M10 -50l70 -44" />
    <path fill="#8fa9b5" d="M-164 -38C-60 -54 60 -54 164 -38C196 -26 206 0 206 34V88C120 104 -120 104 -206 88V34C-206 0 -196 -26 -164 -38Z" />
    <path fill="#22201c" d="M-92 6h184l-14 32H-78z" />
    <path fill="#6f8894" d="M-212 62C-110 80 110 80 212 62V102C110 118 -110 118 -212 102Z" />
    <Plate x={0} y={68} w={122} fill="#fffaf0" />
    <defs>
      <radialGradient id="beam">
        <stop offset="0" stopColor="#fffdf0" />
        <stop offset="0.22" stopColor="#fff3bf" stopOpacity="0.95" />
        <stop offset="0.5" stopColor="#ffe28a" stopOpacity="0.35" />
        <stop offset="1" stopColor="#ffe28a" stopOpacity="0" />
      </radialGradient>
    </defs>
    {[-148, 148].map((lx) => (
      <g key={lx}>
        <ellipse cx={lx} cy="18" rx="40" ry="30" fill="#fffbe0" />
        <circle cx={lx} cy="18" r={150 * glare} fill="url(#beam)" stroke="none" />
      </g>
    ))}
  </g>
);
export const Pub = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke={INK} strokeWidth="6" strokeLinejoin="round">
    <path fill="#5a3b33" d="M-250 0V-150H250V0Z" />
    <path fill="#2b2430" d="M-276 -148L-212 -246H212L276 -148Z" />
    <path fill="#5a3b33" d="M120 -246v-50h44v50z" />
    {[-200, -112, 60, 148].map((wx) => (
      <g key={wx}>
        <rect x={wx} y="-118" width="58" height="64" fill="#ffce62" />
        <path d={`M${wx + 29} -118v64M${wx} -86h58`} />
      </g>
    ))}
    <path fill="#24452f" d="M-30 0v-104h60V0z" />
    <path fill={GREEN} d="M-150 -196h300v44h-300z" />
    <text x="0" y="-162" textAnchor="middle" style={{ font: `400 33px ${POSTER}`, letterSpacing: '0.06em' }} fill={CREAM} stroke="none">
      THE LEAVERS ARMS
    </text>
  </g>
);

/** Wood, a window nobody can see through, and brass that gets a lot of use. */
export const Door = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => (
  <g stroke={INK} strokeWidth="6" strokeLinejoin="round">
    <path fill="#3b2417" d={`M${x - 30} ${y - 26}h${w + 60}v${h + 60}h${-w - 60}z`} />
    <path fill="#7a4d2b" d={`M${x} ${y}h${w}v${h + 40}h${-w}z`} />
    <path fill="#d9cfa4" d={`M${x + 44} ${y + 46}h${w - 88}v${h * 0.42}h${88 - w}z`} />
    <path fill="none" stroke="#b9a968" strokeWidth="4" d={`M${x + 58} ${y + 60}h${w - 116}v${h * 0.42 - 28}h${116 - w}z`} />
    <path fill="none" d={`M${x + 44} ${y + 46 + h * 0.21}h${w - 88}M${x + w / 2} ${y + 46}v${h * 0.42}`} opacity="0.75" />
    <path fill="#65401f" d={`M${x + 44} ${y + h * 0.42 + 92}h${w - 88}v${h * 0.34}h${88 - w}z`} />
    <path fill={BRASS} d={`M${x + w - 38} ${y + h * 0.5}h22v96h-22z`} />
    <circle cx={x + w - 27} cy={y + h * 0.5 + 40} r="19" fill={BRASS} />
    <path fill="none" stroke={BRASS_DARK} strokeWidth="4" d={`M${x + w - 36} ${y + h * 0.5 + 34}c6-8 14-8 18 0`} />
  </g>
);

