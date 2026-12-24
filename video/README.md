# The tutorial video

The one-minute film that explains Moat Means Moat ([#83](https://github.com/abdullah12353/orc-simulator/issues/83)), made with [Remotion](https://www.remotion.dev). It isn't an npm workspace: the game's install, tests and build never touch it. What the game uses is only what it writes: `apps/web/public/video/how-it-works.{mp4,jpg}` and `apps/web/src/party/tutorial-parts.ts`.

```powershell
cd video
npm install          # the first render also fetches a headless Chrome, about 130 MB
npm run audio        # script.mjs and lines/ to the soundtrack, the timings and the section times
npm run still 3 12.5 # frames at those seconds, in out/
npm run render       # the video, one frame at a time. Needs ffmpeg
```

- **`script.mjs`**: what the announcer says, and when each word falls. Change a line and it has to be recorded again, which costs ElevenLabs credits.
- **`lines/`**: his six recordings, and Skagrot's one, as they came. Everything else you hear is one of the game's own clips.
- **`audio.mjs`**: the running order, and the national anthem, which is the game's own burps, whole, in time, till Skagrot takes over.
- **`src/`**: the pictures. They follow the words by name (`cue('law.6')` is the seventh word of that line), so they keep up if the timing changes.

Remotion is free for individuals and companies of up to 3 people, commercial use included. Bigger than that needs [their paid licence](https://www.remotion.dev/docs/license). The version's pinned to 4: 5 changes the terms.
