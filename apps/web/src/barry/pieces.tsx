import { useRef, type CSSProperties, type ReactNode } from 'react';
import { words } from '@orc/barry';
import { playClip, wakeSound } from '../party/sound.ts';

// What the pub's screens are built out of (#89): Barry in his frame, Susan's notebook, and how close she's got. Whatever Moat
// Means Moat already has (../party/pieces.tsx, ../party/table.tsx), it uses as it is.

/** What he says if you tap him. */
const TAPPED: readonly string[] = ['oi-oi', 'which-tea', 'moat', 'just-the-one', ...[...words.RINGS, ...words.CHEERS, words.ONE_MORE_YEAR].map((l) => l.clip)];

/** Roughly how many ems wide a word comes out in the poster type. */
const wide = (word: string): number => [...word].reduce((n, c) => n + (c === '…' ? 0.85 : /[mw]/i.test(c) ? 0.72 : /[^\p{L}\d]|i/iu.test(c) ? 0.28 : 0.49), 0);
/** For the poster type: how wide its longest word is, so it's never bigger than the phone. */
export const fits = (text: string): CSSProperties => ({ '--wide': Math.max(...text.split(/\s+/).map(wide)).toFixed(2) }) as CSSProperties;

/** Something shouted, or a noise. It's as big as it'll go without a word breaking in half. */
export const Shout = ({ as: Tag = 'p', className = '', children }: { as?: 'p' | 'h1'; className?: string; children: string }) => (
  <Tag className={`shout ${className}`} style={fits(children)}>
    {children}
  </Tag>
);

// ---- Barry

/** The drawing of him (#91). It's made from a photo of a real man and this repo's public, so it isn't in here:
 *  `npm run provision` and `npm run barry` put it on the page. */
export const CARTOON = import.meta.env.VITE_BARRY_CARTOON as string | undefined;

/** The host's picture of him (./picture.ts), just as it came. Until there's one he's drawn, and failing that it's him
 *  from behind, which is how most people see him. */
const Him = ({ picture }: { picture: string | null }) =>
  picture ? <img src={picture} alt="Barry" /> : CARTOON ? <img src={CARTOON} alt="Barry" width={720} height={720} /> : <BackOfHisHead />;

/** He's behind the bar, and he's got the best frame in the pub. */
export const Frame = ({ picture, className = '', caption }: { picture: string | null; className?: string; caption?: ReactNode }) => (
  <figure className={`frame ${className}`}>
    <span>
      <Him picture={picture} />
    </span>
    {caption && <figcaption>{caption}</figcaption>}
  </figure>
);

/** Tap him and he'll say something, which is also how you find out your phone's on silent. */
export function TapHim({ picture, caption }: { picture: string | null; caption: ReactNode }) {
  const next = useRef(0);
  return (
    <button
      type="button"
      className="tap-him"
      aria-label="Barry. Tap him to check your sound"
      onClick={() => {
        wakeSound();
        const clip = TAPPED[next.current++ % TAPPED.length]!;
        // A phone that's only just been woken takes a moment.
        setTimeout(() => void playClip(`../barry/${clip}`), 150);
      }}
    >
      <Frame picture={picture} caption={caption} />
    </button>
  );
}

export const BackOfHisHead = () => (
  <svg viewBox="0 0 200 240" role="img" aria-label="The back of Barry’s head">
    <path fill="#24452f" d="M0 0h200v240H0z" />
    <path stroke="#1b3524" strokeWidth="6" d="M20 0v240M60 0v240M100 0v240M140 0v240M180 0v240" />
    <g stroke="#1d1a16" strokeWidth="3">
      <circle cx="38" cy="40" r="28" fill="#1d1a16" />
      <circle cx="38" cy="40" r="21" fill="#efe7d3" />
      <circle cx="38" cy="40" r="12" fill="#a81e14" />
      <circle cx="38" cy="40" r="4" fill="#efe7d3" />
      <path fill="none" d="M38 40 58 22M54 18l8-2-1 8" />
    </g>
    <g stroke="#1d1a16" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <path fill="#e9e2d0" d="M8 244C10 194 40 172 74 164h52c34 8 64 30 66 80z" />
      <path fill="#d58f72" d="M74 124h52v42c-14 12-38 12-52 0z" />
      <path fill="#d58f72" d="M52 88c-8-6-16 0-15 11s9 19 17 15zM148 88c8-6 16 0 15 11s-9 19-17 15z" />
      <path fill="#d58f72" d="M100 34c30 0 49 24 49 56 0 34-20 58-49 58S51 124 51 90c0-32 19-56 49-56z" />
      <path fill="#8d877a" d="M51 84c6 22 20 30 49 30s43-8 49-30c4 36-16 64-49 64S47 120 51 84z" />
      <path fill="none" d="M80 152c12 6 28 6 40 0M78 162c14 7 30 7 44 0" />
      <path fill="#c9bfa6" d="M66 166c20 14 48 14 68 0l8 12c-26 18-58 18-84 0z" />
      <path fill="#e9e2d0" d="M168 244c-6-30-4-52 6-74l20 8c2 24 2 44-2 66z" />
      <path fill="#d98a1f" d="M160 106h34l-4 62h-26z" />
      <path fill="#fff6e6" d="M156 104c-3-12 8-17 14-12 5-7 17-6 18 2 8-2 12 8 7 14-12 5-28 5-39-4z" />
      <path fill="#d58f72" d="M158 134c10-4 24-4 34 1l2 26c-12 7-24 7-34 1z" />
      <path fill="none" d="M160 143h32M161 152h31" />
    </g>
    <path fill="#fff6e6" opacity=".45" d="M74 56c8-9 20-12 30-10-12 3-20 9-25 18z" />
  </svg>
);

// ---- Susan

/** She's never seen, and never heard. It's her notebook. */
export const Notebook = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <blockquote className={`notebook ${className}`}>
    <cite>Susan</cite>
    <p>{children}</p>
  </blockquote>
);

const COAT = <path d="M8.500 3 12 6l3.500-3L21 8.500l-3 3V21H6v-9.500l-3-3zM12 6v15M8.500 15h1M14.500 15h1" />;
const CAR = <path d="M3 16.500V12l3-1 2.300-4.500h7.400L18 11l3 1v4.500zM6 11h12M7 14.300h.010M17 14.300h.010M5.500 16.500V19h2v-2.500M16.500 16.500V19h2v-2.500" />;
const DOOR = <path d="M6 21V3h12v18M3.500 21h17M14.800 12v.010" />;

/** How close she's got: one of these for every lie she hasn't believed. */
export const HowClose = ({ strikes }: { strikes: number }) => (
  <ol className="how-close" aria-label={strikes === 0 ? 'Susan’s still at home' : `Susan: ${words.STEPS[strikes - 1]!.at.toLowerCase()}`}>
    {words.STEPS.map((step, i) => (
      <li key={step.at} className={i < strikes ? (i === strikes - 1 ? 'on now' : 'on') : ''}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {[COAT, CAR, DOOR][i]}
        </svg>
        <span>{step.at}</span>
      </li>
    ))}
  </ol>
);
