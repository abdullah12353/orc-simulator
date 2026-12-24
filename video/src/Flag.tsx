// The overture (#83): a flag that's been in a cellar since the vote, sung over by three of the Cabinet, tearing
// down the middle to let the title out.
import { Easing, Img, staticFile } from 'remotion';
import { between, BLACKLETTER, Box, cue, INK, PAPER, pop, POSTER, rattle, RED, SOFT, STAGE_H, TEXT, useTime } from './kit.tsx';
import timeline from './timeline.json';

const W = 720;
const H = STAGE_H;
const BLUE = '#36414f';
const BLOOD = '#7d2b22';
const CREAM = '#cdbf94';

// The proper pattern, off-centre reds and all, gone the colour of old teeth.
const FLAG = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 30" width="1380" height="690">
<clipPath id="t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/></clipPath>
<mask id="m"><rect width="60" height="30" fill="#fff"/><g fill="#000">
<path d="M17 7 l1.6 -1 1.2 1.4 1.4 .3 -.6 1.7 -1.7 1 -1.8 -.8z"/><path d="M43 21.5 l1.2 -.9 1.7 .8 .2 1.5 -1.5 1.1 -1.7 -.6z"/><path d="M38 3.4 l.9 -.4 .7 .8 -.7 .9 -1 -.2z"/><path d="M22 24 l.8 -.8 1 .7 -.4 1.1 -1.2 0z"/>
<path d="M15 30 l1 -2.4 1.2 1.6 1.3 -3 1.1 2.6 1.6 -1.4 1 2.6z"/><path d="M36 30 l1.5 -3.6 1 2 1.6 -1.2 1.2 2.8z"/></g></mask>
<filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".18" numOctaves="4" seed="7"/><feColorMatrix values="0 0 0 0 .16  0 0 0 0 .15  0 0 0 0 .06  0 0 0 3.2 -1.55"/></filter>
<g mask="url(#m)"><rect width="60" height="30" fill="${BLUE}"/>
<path d="M0,0 L60,30 M60,0 L0,30" stroke="${CREAM}" stroke-width="6"/>
<path d="M0,0 L60,30 M60,0 L0,30" clip-path="url(#t)" stroke="${BLOOD}" stroke-width="4"/>
<path d="M30,0 v30 M0,15 h60" stroke="${CREAM}" stroke-width="10"/>
<path d="M30,0 v30 M0,15 h60" stroke="${BLOOD}" stroke-width="6"/>
<g fill="#5b5a2a" opacity=".55"><ellipse cx="25" cy="19" rx="4" ry="2.6"/><ellipse cx="41" cy="9" rx="3" ry="3.6"/><ellipse cx="19" cy="3" rx="3.4" ry="1.6"/></g>
<rect width="60" height="30" filter="url(#g)" opacity=".75"/>
<g transform="rotate(-9 34 19)"><rect x="31.5" y="17" width="5.4" height="4.6" fill="#7a6a48" stroke="#241f16" stroke-width=".25" stroke-dasharray=".7 .5"/></g></g></svg>`)}`;

const STRIPS = 24;
/** The flag, hung in strips so it can sway. */
const Cloth = ({ t }: { t: number }) => (
  <>
    {Array.from({ length: STRIPS }, (_, i) => {
      const wave = Math.sin(t * 3.4 - i * 0.42);
      const w = W / STRIPS;
      return (
        <div
          key={i}
          style={{ position: 'absolute', left: i * w, top: -14, width: w + 1, height: H + 28, backgroundImage: `url("${FLAG}")`, backgroundPosition: `${-330 - i * w}px 14px`, backgroundRepeat: 'no-repeat', translate: `0 ${wave * 9}px`, filter: `brightness(${0.92 + 0.16 * Math.sin(t * 3.4 - i * 0.42 + 1)})` }}
        />
      );
    })}
  </>
);

// The rip, from top to bottom: how far right of the middle it is.
const RIP = [0, 26, -14, 34, 6, -28, 18, -8, 30, -20, 12, -30, 8];
const edge = RIP.map((dx, i) => `${W / 2 + dx}px ${(i / (RIP.length - 1)) * (H + 40) - 20}px`);
const LEFT = `polygon(-20px -20px, ${edge.join(', ')}, -20px ${H + 20}px)`;
const RIGHT = `polygon(${W + 20}px -20px, ${edge.join(', ')}, ${W + 20}px ${H + 20}px)`;

const CHOIR = [
  { orc: 'mudgut', x: 6, sign: ['Leave', 'means', 'leave'], at: 0.1, tilt: -5 },
  { orc: 'krug', x: 246, sign: ['350 turnips', 'a week for', 'the moat'], at: 0.5, tilt: 3 },
  { orc: 'vorgash', x: 486, sign: ['Take back', 'the', 'moat'], at: 0.9, tilt: -3 },
];

/** How hard an orc's heaving: 1 while the noise is his. */
const heaving = (orc: string, t: number) =>
  Math.max(0, ...timeline.choir.map(([who, from, to]) => (who === orc ? between(t, Number(from) - 0.04, Number(from) + 0.06) * between(t, Number(to) - 0.12, Number(to) + 0.08, 1, 0) : 0)));

export function Flag() {
  const t = useTime();
  const tear = cue('tear');
  const open = between(t, tear + 0.12, tear + 0.95, 0, 1, Easing.in(Easing.cubic));
  const words = ['Moat', 'Means', 'Moat'];
  const said = [0, 0.98, 2.03].map((s) => cue('say-start') + s);
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: PAPER, textAlign: 'center', translate: rattle(t, said[2]!, 12) }}>
        <Box x={40} y={34} w={640} style={{ borderTop: `4px double ${INK}`, borderBottom: `2px solid ${INK}`, font: `600 28px/1.7 ${TEXT}` }}>
          The fortress has voted to leave the valley
        </Box>
        {words.map((w, i) => (
          <Box key={i} x={0} y={104 + i * 168} w={W} style={{ font: `400 196px/168px ${BLACKLETTER}`, color: INK, opacity: t >= said[i]! ? 1 : 0, scale: String(between(t, said[i]!, said[i]! + 0.15, 1.9, 1, Easing.in(Easing.quad))) }}>
            {w}
          </Box>
        ))}
        <Box x={40} y={626} w={640} style={{ borderTop: `2px solid ${INK}`, font: `italic 400 28px/1.8 ${TEXT}`, color: SOFT, opacity: between(t, said[2]! + 0.2, said[2]! + 0.4) }}>
          Nobody’s asked what that means. It’s too late now.
        </Box>
      </div>
      {t < tear && <Cloth t={t} />}
      {t >= tear && open < 1 && (
        <>
          {[LEFT, RIGHT].map((clip, i) => (
            <div key={i} style={{ position: 'absolute', inset: 0, clipPath: clip, transformOrigin: i ? '100% 0' : '0 0', translate: `${(i ? 1 : -1) * open * 430}px 0`, rotate: `${(i ? -1 : 1) * open * 13}deg` }}>
              <Cloth t={t} />
            </div>
          ))}
          {t < tear + 0.2 && (
            <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
              <polyline points={RIP.map((dx, i) => `${W / 2 + dx},${(i / (RIP.length - 1)) * H * between(t, tear, tear + 0.12)}`).join(' ')} fill="none" stroke={PAPER} strokeWidth="9" />
            </svg>
          )}
        </>
      )}
      {CHOIR.map(({ orc, x, sign, at, tilt }, i) => {
        const up = pop(t, at, 0.4) - between(t, tear - 0.05, tear + 0.4, 0, 1.15, Easing.in(Easing.quad));
        const heave = heaving(orc, t);
        return (
          <Box key={orc} x={x} y={H - up * 470 + 20} w={228} h={490}>
            <div style={{ position: 'absolute', left: 104, top: 120, width: 14, height: 200, background: '#6b5230', border: `3px solid ${INK}` }} />
            <div style={{ position: 'relative', rotate: `${tilt + Math.sin(t * 5 + i) * 3}deg`, background: '#f7efdb', border: `5px solid ${INK}`, font: `400 39px/1.12 ${POSTER}`, textAlign: 'center', textTransform: 'uppercase', padding: '8px 2px 12px', color: i === 1 ? RED : INK, whiteSpace: 'nowrap' }}>
              {sign.map((l) => (
                <div key={l}>{l}</div>
              ))}
            </div>
            <Img src={staticFile(`${orc}.webp`)} style={{ position: 'absolute', left: -6, top: 176, width: 240, transformOrigin: '50% 100%', scale: `${1 + heave * 0.05} ${1 + heave * 0.12}` }} />
          </Box>
        );
      })}
      {(() => {
        const sings = cue('skagrot');
        const up = pop(t, sings - 0.1, 0.35) - between(t, tear + 0.1, tear + 0.5, 0, 1.2, Easing.in(Easing.quad));
        // He leans into the long one, stretches till he shakes on the shriek, and squashes flat on the growl.
        const low = between(t, cue('skagrot.low') - 0.04, cue('skagrot.low') + 0.14);
        const high = between(t, cue('skagrot.high'), cue('skagrot.high') + 0.3) - low;
        const big = 1 + heaving('skagrot', t) * 0.05 + between(t, sings + 1.36, sings + 1.56) * 0.1;
        const tilt = Math.sin(t * 9) * 3 * (1 - high) + Math.sin(t * 74) * 5 * high;
        return (
          <Box x={140} y={H - up * 440} w={440} h={460}>
            <Img src={staticFile('skagrot.webp')} style={{ width: 440, transformOrigin: '50% 100%', scale: `${big * (1 - high * 0.1 + low * 0.14)} ${big * (1 + high * 0.3 - low * 0.2)}`, translate: `${Math.sin(t * 91) * 9 * high}px 0`, rotate: `${tilt}deg` }} />
          </Box>
        );
      })()}
      {t < tear + 0.5 &&
        [0, 1, 2, 3, 4, 5].map((i) => (
          <Box key={i} x={360 + Math.sin(t * (1.7 + i * 0.31) + i * 2) * 300} y={130 + Math.cos(t * (2.3 + i * 0.27) + i) * 100} w={9} h={7} style={{ background: '#0c0a08', borderRadius: 5, boxShadow: `${Math.sin(t * 60 + i) * 2 + 3}px -4px 0 -1px #0c0a0877, ${Math.sin(t * 60 + i) * 2 - 3}px -4px 0 -1px #0c0a0877` }} />
        ))}
    </>
  );
}
