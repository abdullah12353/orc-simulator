// What Barry's film is drawn with: the pub's own furniture, the same as the game has it (apps/web/src/barry), and
// the two things that are always there, which are his words across the picture and the rule underneath it.
import { createContext, Fragment, useContext, type CSSProperties, type ReactNode } from 'react';
import { Img, staticFile } from 'remotion';

export const W = 720;
/** How much of it's the picture. The rules are underneath, in the same place every time. */
export const H = 752;

export const INK = '#1d1a16';
export const PAPER = '#efe7d3';
export const RED = '#a81e14';
export const GREEN = '#1f3d2c';
export const GREEN_DARK = '#15291e';
export const BRASS = '#d3a94e';
export const BRASS_DARK = '#8a6420';
export const CREAM = '#f3e3b8';
export const BLACKLETTER = 'Pirata';
export const POSTER = 'Anton';
export const TEXT = 'Newsreader';
/** As plain as it comes, like the sort of video this is. */
export const MEME = 'Arial, Helvetica, "Liberation Sans", sans-serif';

export const Box = ({ x, y, w, h, style, children }: { x: number; y: number; w?: number; h?: number; style?: CSSProperties; children?: ReactNode }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, ...style }}>{children}</div>
);
/** Something drawn, the size of the whole picture. */
export const Drawn = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <svg viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0, width: W, height: H, ...style }}>
    {children}
  </svg>
);

/** The stop that's on: what he says there, and how long it's been up. */
export interface Now {
  /** With a | wherever the line breaks. */
  says: string;
  /** Seconds since the cut. */
  t: number;
  /** When things happen, in seconds since the cut. */
  marks: { [mark: string]: number | undefined };
}
export const NowContext = createContext<Now>({ says: '', t: Infinity, marks: {} });
/** Something that isn't there from the start. */
export function After({ mark, children }: { mark: string; children: ReactNode }) {
  const { t, marks } = useContext(NowContext);
  return t >= (marks[mark] ?? 0) ? children : null;
}

// ---- the two things that are always there

/** What he's saying. It's never over his face. */
export const Words = ({ y, size = 58 }: { y: number; size?: number }) => (
  <Box x={16} y={y} w={W - 32} style={{ color: '#fff', font: `700 ${size}px/1.06 ${MEME}`, letterSpacing: '-0.025em', textAlign: 'center', whiteSpace: 'nowrap', WebkitTextStroke: `${size * 0.17}px #000`, paintOrder: 'stroke fill', strokeLinejoin: 'round' }}>
    {useContext(NowContext).says.split('|').map((line, i) => (
      <Fragment key={line}>
        {i > 0 && <br />}
        {line}
      </Fragment>
    ))}
  </Box>
);

/** How you play, on the pub's sign. Anybody with the sound off can follow the whole game along here. */
export const Rule = ({ children }: { children: ReactNode }) => (
  <Sign>
    <div style={{ position: 'absolute', left: 34, top: -8, padding: '1px 12px 2px', background: GREEN, color: BRASS, font: `400 23px/1.25 ${POSTER}`, letterSpacing: '0.06em', textTransform: 'uppercase' }}>How to play</div>
    <div style={{ position: 'relative', color: CREAM, font: `700 41px/1.08 ${TEXT}`, letterSpacing: '-0.01em', textAlign: 'center', textWrap: 'balance' }}>{children}</div>
  </Sign>
);
/** The same sign with the name over the door on it. */
export const Title = () => (
  <Sign>
    <div style={{ position: 'relative', color: CREAM, font: `400 104px/1 ${BLACKLETTER}`, whiteSpace: 'nowrap' }}>Where’s Barry?</div>
  </Sign>
);
const Sign = ({ children }: { children: ReactNode }) => (
  <Box x={0} y={H} w={W} h={900 - H} style={{ background: `linear-gradient(${GREEN}, ${GREEN_DARK})`, borderTop: `5px solid ${INK}`, display: 'grid', placeItems: 'center', padding: '14px 40px 8px' }}>
    <div style={{ position: 'absolute', inset: '9px 10px 10px', border: `3px solid ${BRASS}` }} />
    {children}
  </Box>
);

// ---- Barry

/** His photo, whole, exactly as it came. Things can be hung round it, but nothing's ever done to it. */
export const Photo = ({ w, style }: { w: number; style?: CSSProperties }) => <Img src={staticFile('barry.webp')} style={{ display: 'block', width: w, height: Math.round((w * 928) / 847), ...style }} />;

/** The best frame in the building. */
export const GoldFrame = ({ w, style }: { w: number; style?: CSSProperties }) => (
  <div style={{ width: 'fit-content', padding: w * 0.075, border: `4px solid ${INK}`, background: `linear-gradient(135deg, #f0d893, ${BRASS} 30%, ${BRASS_DARK} 55%, #e2bd66 80%, ${BRASS_DARK})`, boxShadow: '0 12px 0 #0007', ...style }}>
    <Photo w={w} style={{ outline: `4px solid ${INK}` }} />
  </div>
);
export const Plaque = ({ size = 34, style, children }: { size?: number; style?: CSSProperties; children: ReactNode }) => (
  <div
    style={{
      width: 'fit-content',
      padding: `${size * 0.14}px ${size * 1.1}px`,
      border: `4px solid ${INK}`,
      background: `radial-gradient(circle at ${size * 0.5}px 50%, #6b4c17 0 ${size * 0.13}px, transparent ${size * 0.16}px), radial-gradient(circle at calc(100% - ${size * 0.5}px) 50%, #6b4c17 0 ${size * 0.13}px, transparent ${size * 0.16}px), linear-gradient(170deg, #f0d893, ${BRASS} 45%, #b98a35)`,
      color: INK,
      font: `400 ${size}px/1.2 ${POSTER}`,
      letterSpacing: '0.02em',
      textTransform: 'uppercase',
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {children}
  </div>
);

const HIM = '#d58f72';
const SHIRT = '#e9e2d0';
/** Him from behind, which is how most people see him. It's the game's own drawing. */
export const FromBehind = () => (
  <g stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
    <path fill={SHIRT} d="M8 244C10 194 40 172 74 164h52c34 8 64 30 66 80z" />
    <path fill={HIM} d="M74 124h52v42c-14 12-38 12-52 0z" />
    <path fill={HIM} d="M52 88c-8-6-16 0-15 11s9 19 17 15zM148 88c8-6 16 0 15 11s-9 19-17 15z" />
    <path fill={HIM} d="M100 34c30 0 49 24 49 56 0 34-20 58-49 58S51 124 51 90c0-32 19-56 49-56z" />
    <path fill="#8d877a" d="M51 84c6 22 20 30 49 30s43-8 49-30c4 36-16 64-49 64S47 120 51 84z" />
    <path fill="none" d="M80 152c12 6 28 6 40 0M78 162c14 7 30 7 44 0" />
    <path fill="#c9bfa6" d="M66 166c20 14 48 14 68 0l8 12c-26 18-58 18-84 0z" />
    <path fill="none" strokeWidth="2.500" opacity=".55" d="M100 192c-2 18-2 34 0 52M60 190c-8 14-12 34-12 54M140 190c4 10 6 18 6 30" />
    <path fill={SHIRT} d="M168 244c-6-30-4-52 6-74l20 8c2 24 2 44-2 66z" />
    <HisPint x={177} y={137} s={1} />
  </g>
);
/** His hand, and what's in it. The sleeve's up to whoever's drawing it. */
export const HisPint = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x - 177 * s} ${y - 137 * s}) scale(${s})`} stroke={INK} strokeWidth={4 / Math.sqrt(s)} strokeLinejoin="round" strokeLinecap="round">
    <path fill="#d98a1f" d="M160 106h34l-4 62h-26z" />
    <path fill="#fff6e6" d="M156 104c-3-12 8-17 14-12 5-7 17-6 18 2 8-2 12 8 7 14-12 5-28 5-39-4z" />
    <path fill={HIM} d="M158 134c10-4 24-4 34 1l2 26c-12 7-24 7-34 1z" />
    <path fill="none" d="M160 143h32M161 152h31" />
  </g>
);

// ---- the lads

export type Lad = 'krug' | 'grizzock' | 'vorgash' | 'snarlbottom' | 'mudgut' | 'skagrot';
/** What colour each one's hands are. */
export const SKIN: Record<Lad, string> = { krug: '#a5a856', grizzock: '#717c45', vorgash: '#5f9b35', snarlbottom: '#a3a866', mudgut: '#8d8a47', skagrot: '#b1bd45' };
export const Orc = ({ who, w, x = 0, y = 0, turn = 0, style }: { who: Lad; w: number; x?: number; y?: number; turn?: number; style?: CSSProperties }) => (
  <Img src={staticFile(`${who}.webp`)} style={{ position: 'absolute', left: x, top: y, width: w, height: w * 1.25, rotate: `${turn}deg`, transformOrigin: '50% 90%', ...style }} />
);

interface HandProps {
  who: Lad;
  x: number;
  y: number;
  w: number;
  turn?: number;
  /** For the hand on the other side. */
  flip?: boolean;
  /** Which way his arm goes off, in degrees round from the wrist. None: whatever he's holding hides it. */
  arm?: number;
}
const Hand = ({ who, x, y, w, turn = 0, flip, arm, children }: HandProps & { children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${flip ? -w / 110 : w / 110} ${w / 110}) translate(-55 -55)`} stroke={INK} strokeWidth="4.500" strokeLinejoin="round" strokeLinecap="round">
    {arm !== undefined && (
      <g transform={`translate(80 52) rotate(${arm})`}>
        <path fill={SKIN[who]} d="M0 -32C70 -42 170 -48 460 -56V56C170 48 70 42 0 34Z" />
        <path fill="none" strokeWidth="2.500" opacity=".5" d="M60 20c30 6 60 8 96 8M80 30c20 3 40 4 64 4M50 -24c20-3 44-5 70-6" />
      </g>
    )}
    {children}
  </g>
);
/** A big fist, wrapped round something that goes up and down, with his fingers pointing left. */
export const Fist = (p: HandProps) => (
  <Hand {...p}>
    <path fill={SKIN[p.who]} d="M104 22C92 8 66 6 46 9 30 7 16 12 15 24c-9 4-9 17-1 21-8 5-7 18 2 22-5 7-1 18 10 19 6 10 24 14 42 12 20 0 34-10 38-26z" />
    <path fill="none" d="M14 45c12 3 26 3 36-1M16 67c12 2 24 1 34-3M26 86c9 0 17-1 25-5" />
    <path fill="none" strokeWidth="2.500" opacity=".6" d="M62 20c10 2 18 6 24 13M66 32c7 2 12 5 17 10M70 80c8-2 14-6 18-11" />
    <path fill="#2a241c" strokeWidth="3" d="M15 23c-5-2-10 1-10 6s4 8 9 6zM12 46c-5-1-9 2-9 7s5 8 10 6zM15 67c-5 0-8 3-7 8s6 7 10 4z" />
  </Hand>
);
/** Pointing left. */
export const Point = (p: HandProps) => (
  <Hand {...p}>
    <path fill={SKIN[p.who]} d="M104 20C90 8 66 8 48 13L-26 12C-40 13 -41 33 -27 35L34 38C24 40 20 54 28 59 20 63 21 76 30 79 28 88 38 96 50 95 74 98 98 92 106 74Z" />
    <path fill="none" d="M34 38c10 1 20 0 28-4M28 59c12 2 22 1 32-3M30 79c10 1 20 0 28-4" />
    <path fill="none" strokeWidth="2.500" opacity=".6" d="M70 22c10 3 16 7 21 14M4 17c1 5 1 9 0 14M74 82c8-2 14-6 18-11" />
    <path fill="#2a241c" strokeWidth="3" d="M-30 14c-10-1-16 4-16 9s7 10 17 9z" />
  </Hand>
);
/** Flat against something, fingers up. */
export const Palm = (p: HandProps) => (
  <Hand {...p}>
    <path fill={SKIN[p.who]} d="M28 112C22 96 18 84 12 74 4 62 -2 56 2 50 8 44 16 50 26 62L22 20C21 8 36 6 39 18L44 48 46 8C47 -4 62 -4 62 8L62 48 70 14C73 3 87 6 85 18L78 54 90 34C97 25 108 32 102 43 94 62 90 76 86 112Z" />
    <path fill="none" strokeWidth="2.500" opacity=".6" d="M34 76c14-8 30-8 44-2M36 90c12-5 26-5 38-1" />
    <path fill="#2a241c" strokeWidth="3" d="M22 18c0-9 14-10 16 0M47 6c1-9 13-9 14 0M71 13c3-8 14-6 14 3M92 32c6-7 14-1 10 7" />
  </Hand>
);

/** What somebody's bellowing: all corners, and it points at whoever's doing it. */
export function Burst({ x, y, w, h, size, turn = 0, spikes = 17, tail, fill = '#fffaf0', colour = RED, children }: { x: number; y: number; w: number; h: number; size: number; turn?: number; spikes?: number; tail?: [number, number]; fill?: string; colour?: string; children: ReactNode }) {
  const points: [number, number][] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    // A bit uneven, or it looks like a price tag.
    const out = i % 2 ? 0.8 : 1 + 0.09 * Math.sin(i * 2.6);
    points.push([w / 2 + (Math.cos(a) * out * w) / 2, h / 2 + (Math.sin(a) * out * h) / 2]);
  }
  if (tail) {
    const from = points.reduce((best, p, i) => (Math.hypot(p[0] - tail[0], p[1] - tail[1]) < Math.hypot(points[best]![0] - tail[0], points[best]![1] - tail[1]) ? i : best), 0);
    points[from] = tail;
  }
  return (
    <Box x={x} y={y} w={w} h={h} style={{ display: 'grid', placeItems: 'center', rotate: `${turn}deg` }}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <polygon points={points.map((p) => p.map((n) => n.toFixed(1)).join()).join(' ')} fill={fill} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      </svg>
      <div style={{ position: 'relative', color: colour, font: `400 ${size}px/1.04 ${POSTER}`, textAlign: 'center', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{children}</div>
    </Box>
  );
}
export const Stamp = ({ x, y, size, turn = -8, children }: { x: number; y: number; size: number; turn?: number; children: ReactNode }) => (
  <Box x={x} y={y} style={{ rotate: `${turn}deg`, border: `${Math.round(size * 0.09)}px solid ${RED}`, outline: '5px solid #fffaf0', color: RED, background: '#fffaf0', font: `400 ${size}px/1.1 ${POSTER}`, letterSpacing: '0.03em', padding: `${size * 0.04}px ${size * 0.2}px`, textTransform: 'uppercase', whiteSpace: 'nowrap', boxShadow: '0 10px 0 5px #0006' }}>
    {children}
  </Box>
);

// ---- Susan. It's only ever her notebook.

export const Notebook = ({ x, y, w, h, size, turn = -2, children }: { x: number; y: number; w: number; h?: number; size: number; turn?: number; children: ReactNode }) => {
  const line = Math.round(size * 1.24);
  return (
    <Box
      x={x}
      y={y}
      w={w}
      h={h}
      style={{
        rotate: `${turn}deg`,
        padding: `36px 18px 10px 66px`,
        border: `4px solid ${INK}`,
        background: `radial-gradient(circle at 50% 50%, ${INK} 0 5px, transparent 6px) 8px 8px / 32px 18px repeat-x, linear-gradient(90deg, transparent 50px, #d9776c 50px 53px, transparent 53px), repeating-linear-gradient(transparent 0 ${line - 2}px, #b9cbd8 ${line - 2}px ${line}px) 0 36px, #fffcf0`,
        boxShadow: '0 10px 0 #0006',
        color: INK,
        font: `italic 700 ${size}px/${line}px ${TEXT}`,
      }}
    >
      <span style={{ position: 'absolute', left: 14, top: -26, padding: '0 14px 2px', background: INK, color: PAPER, font: `400 27px/1.35 ${POSTER}`, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Susan</span>
      {children}
    </Box>
  );
};

/** How close she's got: the same strip there is along the top of everybody's phone. */
const STEPS = [
  ['At home', 'M3 11.5 12 4l9 7.5M5 10v10.5h14V10M10 20.500v-6h4v6'],
  ['Big coat on', 'M8.500 3 12 6l3.500-3L21 8.500l-3 3V21H6v-9.500l-3-3zM12 6v15M8.500 15h1M14.500 15h1'],
  ['In the car', 'M3 16.500V12l3-1 2.300-4.500h7.400L18 11l3 1v4.500zM6 11h12M7 14.300h.010M17 14.300h.010M5.500 16.500V19h2v-2.500M16.500 16.500V19h2v-2.500'],
  ['In the car park', 'M4 3.500h16v17H4zM10 17V7.500h3a3 3 0 0 1 0 6h-3'],
  ['At the door', 'M6 21V3h12v18M3.500 21h17M14.800 12v.010'],
] as const;
export const Nearer = ({ at }: { at: number }) => (
  <Box x={0} y={0} w={W} h={92} style={{ background: INK, borderBottom: `4px solid ${PAPER}`, display: 'flex', alignItems: 'center', gap: 10, padding: '0 22px', color: PAPER }}>
    {STEPS.map(([name, d], i) => (
      <svg key={name} viewBox="0 0 24 24" width="58" height="58" fill="none" stroke={i === at ? PAPER : i < at ? '#e8796c' : '#8b826f'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ background: i === at ? RED : undefined, borderRadius: 29, padding: 9 }}>
        <path d={d} />
      </svg>
    ))}
    <div style={{ marginLeft: 'auto', textAlign: 'right', font: `400 40px/1 ${POSTER}`, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
      <span style={{ color: '#e8796c', fontSize: 26, letterSpacing: '0.06em' }}>Susan</span>
      <br />
      {STEPS[at]![0]}
    </div>
  </Box>
);
