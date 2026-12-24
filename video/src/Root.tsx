import { Composition } from 'remotion';
import { Tutorial } from './Tutorial.tsx';
import timeline from './timeline.json';

export const Root = () => (
  <Composition id="Tutorial" component={Tutorial} width={720} height={900} fps={timeline.fps} durationInFrames={Math.round(timeline.length * timeline.fps)} />
);
