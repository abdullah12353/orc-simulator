# The tutorial videos

The one-minute films that explain the party games, made with [Remotion](https://www.remotion.dev): Moat Means Moat's ([#83](https://github.com/abdullah12353/orc-simulator/issues/83)) and Where's Barry?'s ([#92](https://github.com/abdullah12353/orc-simulator/issues/92)). They teach the old rules, from before [#104](https://github.com/abdullah12353/orc-simulator/issues/104), so neither game plays its film now, and nothing reads those two files. It isn't an npm workspace: the game's install, tests and build never touch it. What the games use is only what it writes: the films, and when each part of them starts, in `apps/web/src/party/tutorial-parts.ts` and `apps/web/src/barry/film-parts.ts`.

```powershell
cd video
npm install                # the first render also fetches a headless Chrome, about 130 MB
npm run audio              # Moat's script and lines to the soundtrack, the timings and the part times
npm run still 3 12.5       # frames at those seconds, in out/
npm run render             # the video, one frame at a time, into apps/web/public/video/. Needs ffmpeg

npm run audio:barry        # and the same for Barry's
npm run still barry 3 12.5
npm run render barry       # into barry-film.mp4 and .jpg, at the top of the checkout. `npm run render barry out` puts it in out/
```

## Moat Means Moat

- **`script.mjs`**: what the announcer says, and when each word falls. Change a line and it has to be recorded again, which costs ElevenLabs credits.
- **`lines/`**: his six recordings, and Skagrot's one, as they came. Everything else you hear is one of the game's own clips.
- **`audio.mjs`**: the running order, and the national anthem, which is the game's own burps, whole, in time, till Skagrot takes over.
- **`src/`**: the pictures. They follow the words by name (`cue('law.6')` is the seventh word of that line), so they keep up if the timing changes.

## Where's Barry?

A day in the life of Barry: 26 stills with hard cuts. He's proud of all of it, the picture shows what really happened, and the sign along the bottom gives the rule. So it can be followed with the sound off.

- **`barry/script.mjs`**: every stop of his day. What he says, which bit of which recording that is, the rule on the sign, and what else you hear. It has the words and directions of every recording too.
- **`barry/lines/`**: his three recordings and the orcs' six, as they came. Three more of his lines and all the noises are the game's own clips.
- **`barry/tune.mjs`**: his strut, played by the code itself. It stops dead whenever it's Susan.
- **`barry/audio.mjs`**: mixes it all, and lands the cuts on the beat.
- **`src/barry/`**: the pictures. Things turn up when they're heard (`<After mark="busted">`).

His photo isn't in here, because he's a real man and this is public. The film wants it as `barry.webp` at the top of the checkout, which git ignores. The film's got the photo in it, so git ignores that too: `npm run barry` plays it from there, and to put it on the site, move it next to `.env.deploy` and `npm run provision` takes it from there.

Remotion is free for individuals and companies of up to 3 people, commercial use included. Bigger than that needs [their paid licence](https://www.remotion.dev/docs/license). The version's pinned to 4: 5 changes the terms.
