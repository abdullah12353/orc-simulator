import { Composition } from 'remotion';
import { Film } from './barry/Film.tsx';
import barry from './barry/timeline.json';
import { Tutorial } from './Tutorial.tsx';
import timeline from './timeline.json';

const PHONE = { width: 720, height: 900 };

export const Root = () => (
  <>
    <Composition id="Tutorial" component={Tutorial} {...PHONE} fps={timeline.fps} durationInFrames={Math.round(timeline.length * timeline.fps)} />
    <Composition id="Barry" component={Film} {...PHONE} fps={barry.fps} durationInFrames={Math.round(barry.length * barry.fps)} />
  </>
);
