// The bits every scene of the tutorial (#83) is made of: the Herald's paper and type, the six mates round the
// table, and ways of making things arrive.
import type { CSSProperties, ReactNode } from 'react';
import { Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import timeline from './timeline.json';

export const PAPER = '#efe7d3';
export const SHADE = '#e2d8be';
export const INK = '#1d1a16';
export const SOFT = '#5a5142';
export const RED = '#a81e14';
export const BLACKLETTER = 'Pirata';
export const POSTER = 'Anton';
export const TEXT = 'Newsreader';

export const STAGE_H = 690;

/** Seconds into the video. */
export function useTime(): number {
  return useCurrentFrame() / useVideoConfig().fps;
}
export const cue = (name: string): number => {
  const at = (timeline.cues as Record<string, number>)[name];
  if (at === undefined) throw new Error(`No cue called ${name}`);
  return at;
};
export const between = (t: number, from: number, to: number, a = 0, b = 1, easing: (n: number) => number = Easing.inOut(Easing.cubic)): number =>
  interpolate(t, [from, to], [a, b], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing });
/** 0 to 1 with a bit of a bounce, over a third of a second. */
export const pop = (t: number, at: number, lasts = 0.32): number => between(t, at, at + lasts, 0, 1, Easing.out(Easing.back(1.8)));
/** A rubber stamp coming down. */
export const slam = (t: number, at: number): CSSProperties => ({ opacity: between(t, at, at + 0.06), scale: String(between(t, at, at + 0.16, 2.6, 1, Easing.in(Easing.quad))) });
/** Everything rattles for a moment. */
export function rattle(t: number, at: number, hard = 10, lasts = 0.5): string {
  const left = t < at || t > at + lasts ? 0 : 1 - (t - at) / lasts;
  return `${Math.sin(t * 97) * hard * left}px ${Math.cos(t * 83) * hard * left}px`;
}

export const Box = ({ x, y, w, h, style, children }: { x: number; y: number; w?: number; h?: number; style?: CSSProperties; children?: ReactNode }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, ...style }}>{children}</div>
);

export interface Mate {
  orc: string;
  /** Whose phone it is. */
  name: string;
  job: string;
}
export const YOU: Mate = { orc: 'vorgash', name: 'You', job: 'Minister for Damp' };
export const DAVE: Mate = { orc: 'krug', name: 'Dave', job: 'Keeper of the Big Spoon' };
export const BAZ: Mate = { orc: 'grizzock', name: 'Baz', job: 'Lord High Bucket' };
export const GAZ: Mate = { orc: 'snarlbottom', name: 'Gaz', job: 'Chancellor of the Biscuit Tin' };
export const TOM: Mate = { orc: 'mudgut', name: 'Big Tom', job: 'Secretary of State for Gravy' };
export const SHAZ: Mate = { orc: 'skagrot', name: 'Shaz', job: 'Minister for Shouting at Birds' };
export const TABLE = [DAVE, GAZ, YOU, BAZ, TOM, SHAZ];

/** A mate's orc, printed like a newspaper photo, with the mate's own name under it. */
export function Mug({ mate, w, h = w, style, colour, children }: { mate: Mate; w: number; h?: number; style?: CSSProperties; colour?: boolean; children?: ReactNode }) {
  const you = mate === YOU;
  return (
    <div style={{ width: w, ...style }}>
      <div style={{ position: 'relative', height: h, overflow: 'hidden', background: '#cfc5ab', border: `4px solid ${you ? RED : INK}` }}>
        <Img src={staticFile(`${mate.orc}.webp`)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 30%', filter: colour ? undefined : 'grayscale(1) contrast(1.35)' }} />
        {!colour && <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(${INK} 28%, transparent 31%) 0 0 / 5px 5px`, opacity: 0.22, mixBlendMode: 'multiply' }} />}
        {children}
      </div>
      <div style={{ background: you ? RED : INK, color: PAPER, font: `400 ${Math.round(w * 0.16)}px/1.35 ${POSTER}`, letterSpacing: '0.04em', textAlign: 'center', textTransform: 'uppercase' }}>{mate.name}</div>
    </div>
  );
}

export const Goose = ({ w, colour = INK, style }: { w: number; colour?: string; style?: CSSProperties }) => (
  <svg width={w} height={w} viewBox="0 0 200 200" style={style}>
    <path
      fill={colour}
      d="M8 47 L38 36 C42 24 53 17 65 19 C80 21 88 33 86 49 C84 66 76 80 78 96 C96 84 126 82 150 92 C166 98 180 96 194 86 C192 106 184 122 170 134 C154 148 132 153 112 153 L112 174 L128 182 L96 182 L100 153 L92 151 L88 174 L102 182 L70 182 L78 148 C58 138 50 118 54 96 C57 80 62 68 60 58 C52 58 44 56 38 52 Z"
    />
    <circle cx="60" cy="35" r="4.5" fill={PAPER} />
    <path d="M100 118 C120 108 144 110 162 116 C146 132 118 136 100 118 Z" fill={PAPER} opacity="0.35" />
  </svg>
);

export const Kicker = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <span style={{ display: 'inline-block', background: INK, color: PAPER, font: `700 34px/1.3 ${TEXT}`, padding: '4px 18px', ...style }}>{children}</span>
);
export const Stamp = ({ children, size, colour = RED, style }: { children: ReactNode; size: number; colour?: string; style?: CSSProperties }) => (
  <div style={{ display: 'inline-block', border: `${Math.round(size * 0.09)}px solid ${colour}`, color: colour, background: `${PAPER}ee`, font: `400 ${size}px/1.1 ${POSTER}`, letterSpacing: '0.03em', padding: `${size * 0.06}px ${size * 0.22}px`, textTransform: 'uppercase', whiteSpace: 'nowrap', ...style }}>
    {children}
  </div>
);
export const Bubble = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <div style={{ background: '#fffaf0', border: `4px solid ${INK}`, borderRadius: 26, font: `400 30px/1.15 ${POSTER}`, textTransform: 'uppercase', textAlign: 'center', padding: '10px 14px', ...style }}>{children}</div>
);
