import { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile } from 'remotion';
import { Flag } from './Flag.tsx';
import { BLACKLETTER, INK, PAPER, POSTER, RED, SHADE, STAGE_H, TEXT, useTime } from './kit.tsx';
import { Chair, Crisis, GooseScene, Law, Lot, Moat } from './scenes.tsx';
import timeline from './timeline.json';

const SCENES: Record<string, () => React.JSX.Element> = { flag: Flag, lot: Lot, goose: GooseScene, crisis: Crisis, chair: Chair, law: Law, moat: Moat };
const NAMES: Record<string, string> = { grizzock: 'Grizzock', krug: 'Krúg' };

/** What they think they're singing: a word for each burp or scream (audio.mjs's anthem), 0.4 seconds to the beat. */
const HYMN = [
  ['God', 0], ['save', 1], ['our', 2], ['smel', 3], ['ly', 4.5], ['moat,', 5],
  ['God', 6], ['save', 7], ['the', 8], ['moooooat', 9],
].map(([word, beat]) => ({ word: String(word), at: 0.3 + Number(beat) * 0.4 }));

/** The words, always: half the room won't have the sound on. */
function Caption() {
  const t = useTime();
  const line = timeline.captions.filter((c) => c.from <= t + 0.03 && (t < c.to || c === timeline.captions.at(-1))).at(-1);
  if (t < timeline.cues['say-start'] - 0.03) {
    return (
      <Band>
        <div style={{ font: `italic 600 27px/1.2 ${TEXT}`, color: '#b9ae93', marginBottom: 8 }}>{t < 0.3 + 6 * 0.4 ? 'The national anthem, burped' : 'The national anthem, screamed'}</div>
        <Words words={(t < 0.3 + 6 * 0.4 ? HYMN.slice(0, 6) : HYMN.slice(6))} t={t} joined />
      </Band>
    );
  }
  if (!line) return <Band />;
  const name = NAMES[line.who];
  return (
    <Band shout={name !== undefined}>
      {name && <div style={{ font: `400 30px/1.2 ${POSTER}`, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 6 }}>{name}</div>}
      <Words words={line.words} t={t} />
    </Band>
  );
}
const Band = ({ shout, children }: { shout?: boolean; children?: React.ReactNode }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, top: STAGE_H, bottom: 0, background: shout ? RED : INK, color: PAPER, borderTop: `6px solid ${PAPER}`, outline: `6px solid ${INK}`, display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center', padding: '0 28px 6px' }}>{children}</div>
);
const Words = ({ words, t, joined }: { words: { word: string; at: number }[]; t: number; joined?: boolean }) => (
  <div style={{ font: `800 56px/1.08 ${TEXT}`, letterSpacing: '-0.015em', textWrap: 'balance' }}>
    {joined && '♪ '}
    {words.map(({ word, at }, i) => (
      <span key={i} style={{ color: t >= at - 0.04 ? undefined : `${PAPER}77` }}>
        {word}
        {word === 'smel' ? '' : ' '}
      </span>
    ))}
  </div>
);

export function Tutorial() {
  const [fonts] = useState(() => delayRender('Fonts'));
  useEffect(() => {
    const faces = [
      new FontFace(BLACKLETTER, `url(${staticFile('pirata.woff2')})`),
      new FontFace(POSTER, `url(${staticFile('anton.woff2')})`),
      new FontFace(TEXT, `url(${staticFile('newsreader.woff2')})`, { weight: '200 800' }),
    ];
    void Promise.all(faces.map((f) => f.load())).then((loaded) => {
      for (const f of loaded) document.fonts.add(f);
      continueRender(fonts);
    });
  }, [fonts]);
  const t = useTime();
  const part = timeline.parts.findLast((p) => t >= p.from) ?? timeline.parts[0]!;
  const Scene = SCENES[part.id]!;
  return (
    <AbsoluteFill style={{ background: SHADE }}>
      <Audio src={staticFile('tutorial.wav')} />
      <div style={{ position: 'absolute', inset: `0 0 ${900 - STAGE_H}px 0`, overflow: 'hidden' }}>
        <Scene />
      </div>
      <Caption />
    </AbsoluteFill>
  );
}
