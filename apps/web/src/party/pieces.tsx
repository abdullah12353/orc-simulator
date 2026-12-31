import { useEffect, useLayoutEffect, useMemo, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { orcName, type PlayerId } from '@orc/party';
import { encode } from 'uqr';
import { bareFace, Portrait } from '../Portrait.tsx';
import { fetchPicture, hasPicture, onPicture, pictureOf } from './pictures.ts';

// What the party games' screens are built out of (#87): the colour of the room, faces, and the line that says what to do.

export const listed = (names: string[]): string => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)!}`);

// ---- the colour of the room

/** Red: you're on, out loud. Ink: it's a secret. Paper: look up, or join in. You can tell from across the table. */
export type Mood = 'paper' | 'red' | 'ink';
const BARS: Record<Mood, string> = { paper: '#efe7d3', red: '#a81e14', ink: '#1d1a16' };

export function useMood(mood: Mood): void {
  // Before it's painted, or the last screen's colour would flash up under this one.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (mood !== 'paper') root.dataset.mood = mood;
    if (bar) bar.content = BARS[mood];
    return () => {
      delete root.dataset.mood;
      if (bar) bar.content = BARS.paper;
    };
  }, [mood]);
}

/** What you should be doing, in one line at the top of every screen. */
export const Cue = ({ tag, children }: { tag: string; children: ReactNode }) => (
  <p className="cue">
    <b>{tag}</b> <span>{children}</span>
  </p>
);

/** The buttons at the thumb. */
export const Dock = ({ children }: { children: ReactNode }) => <div className="dock">{children}</div>;

// ---- faces

export const Face = ({ orc, size = 200 }: { orc: string; size?: number }) => (
  <span className="newsprint face">{orc ? <Likeness orc={orc} size={size} /> : <OrcHead />}</span>
);
/** Him, or any old orc until his picture's come. */
function Likeness({ orc, size }: { orc: string; size: number }) {
  const face = bareFace(orc);
  const key = face.portraitKey;
  const src = useSyncExternalStore(onPicture, () => pictureOf(key));
  useEffect(() => fetchPicture(key), [key]);
  return hasPicture(key) && !src ? <OrcHead /> : <Portrait face={face} name={orcName(orc)} size={size} src={src} />;
}

/** Somebody at the table: his orc, with his own name on it, because that's who you're shouting at. */
export function Mug({ view, id, className = '', style, children }: { view: { me: PlayerId; players: readonly { id: PlayerId; name: string; away: boolean; orc: string }[] }; id: PlayerId; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const p = view.players.find((x) => x.id === id);
  return (
    <span className={`mug${id === view.me ? ' you' : ''}${p?.away ? ' asleep' : ''} ${className}`} style={style}>
      <Face orc={p?.orc ?? ''} />
      <b>{p?.name ?? '?'}</b>
      {children}
    </span>
  );
}

/** An orc in outline, for before you know which one he is. As dark as the goose, so nobody can tell them apart from over there. */
export const OrcHead = () => (
  <svg className="outline" viewBox="0 0 200 200" aria-hidden="true">
    <path d="M100 30 C132 30 152 50 155 78 L190 62 C192 88 180 108 156 114 C154 140 144 158 126 170 C110 178 90 178 74 170 C56 158 46 140 44 114 C20 108 8 88 10 62 L45 78 C48 50 68 30 100 30 Z" />
    <path className="cut" d="M66 92 L92 102 C88 112 70 110 66 92 Z M134 92 L108 102 C112 112 130 110 134 92 Z M70 134 C86 142 114 142 130 134 L126 118 L119 137 L81 137 L74 118 Z" />
  </svg>
);

export const Goose = () => (
  <svg className="outline" viewBox="0 0 200 200" aria-hidden="true">
    <path d="M8 47 L38 36 C42 24 53 17 65 19 C80 21 88 33 86 49 C84 66 76 80 78 96 C96 84 126 82 150 92 C166 98 180 96 194 86 C192 106 184 122 170 134 C154 148 132 153 112 153 L112 174 L128 182 L96 182 L100 153 L92 151 L88 174 L102 182 L70 182 L78 148 C58 138 50 118 54 96 C57 80 62 68 60 58 C52 58 44 56 38 52 Z" />
    <circle className="cut" cx="60" cy="35" r="4.5" />
  </svg>
);

/** The room's link, for a camera to read. */
export function QrCode({ text }: { text: string }) {
  const { size, path } = useMemo(() => {
    const qr = encode(text, { ecc: 'M', border: 2 });
    return { size: qr.size, path: qr.data.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ''))).join('') };
  }, [text]);
  return (
    <svg className="qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="A code to scan with your camera" shapeRendering="crispEdges">
      <path d={path} />
    </svg>
  );
}

/** Something's gone right, for once. */
export const Scraps = () => (
  <div className="scraps" aria-hidden="true">
    {Array.from({ length: 26 }, (_, i) => (
      <i key={i} style={{ '--x': `${(i * 37) % 100}%`, '--d': `${((i * 13) % 10) / 14}s`, '--r': `${((i * 71) % 9) * 80 - 320}deg`, '--c': ['var(--ink)', 'var(--red-text)', 'var(--photo)'][i % 3] } as CSSProperties} />
    ))}
  </div>
);
