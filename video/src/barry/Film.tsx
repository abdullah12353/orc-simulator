import { useEffect, useState } from 'react';
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { BLACKLETTER, H, INK, NowContext, POSTER, Rule, TEXT, Title } from './kit.tsx';
import { PICTURES } from './pictures.tsx';
import timeline from './timeline.json';

/** One stop of Barry's day. */
export interface Stop {
  id: string;
  /** When the picture changes to it, in seconds. */
  from: number;
  /** What he says there, with a | wherever the line breaks. */
  says: string;
  /** What goes on the sign underneath. Without one, it's the name of the game. */
  rule?: string;
  /** When things turn up, in seconds since the cut. */
  marks: { [mark: string]: number | undefined };
}

const STOPS: Stop[] = timeline.stops;

/** A still for each stop, and a hard cut in between: that's how this sort of video goes. */
export function Film() {
  const [fonts] = useState(() => delayRender('Fonts'));
  useEffect(() => {
    const faces = [
      new FontFace(BLACKLETTER, `url(${staticFile('pirata.woff2')})`),
      new FontFace(POSTER, `url(${staticFile('anton.woff2')})`),
      new FontFace(TEXT, `url(${staticFile('newsreader.woff2')})`, { weight: '200 800' }),
      new FontFace(TEXT, `url(${staticFile('newsreader-italic.woff2')})`, { weight: '200 800', style: 'italic' }),
    ];
    void Promise.all(faces.map((f) => f.load())).then((loaded) => {
      for (const f of loaded) document.fonts.add(f);
      continueRender(fonts);
    });
  }, [fonts]);
  // The half a frame's so a cut on 2.4 seconds is on the frame that's meant to be 2.4 seconds.
  const now = (useCurrentFrame() + 0.5) / useVideoConfig().fps;
  const { id, says, rule, from, marks } = STOPS.findLast((s) => now >= s.from) ?? STOPS[0]!;
  const Picture = PICTURES[id]!;
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Audio src={staticFile('barry.wav')} />
      <div style={{ position: 'absolute', inset: `0 0 ${900 - H}px 0`, overflow: 'hidden' }}>
        <NowContext value={{ says, marks, t: now - from }}>
          <Picture />
        </NowContext>
      </div>
      {rule ? <Rule>{rule}</Rule> : <Title />}
    </AbsoluteFill>
  );
}
