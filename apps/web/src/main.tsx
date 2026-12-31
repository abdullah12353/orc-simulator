import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Self-hosted (#82): the paper's text and masthead, and the Fight Night poster type.
import '@fontsource-variable/newsreader/standard.css';
import '@fontsource-variable/newsreader/standard-italic.css';
import '@fontsource/pirata-one/400.css';
import '@fontsource/anton/400.css';
import './styles.css';
import { isShut } from './games/shut.ts';

// The party games (#83, #89, #95) are their own pages with no sign-in, so they never load the app's Neon client, or
// the other way round.
const at = (path: string) => location.pathname.toLowerCase().split('/')[1] === path;
// Their front door (#91) is at /games, and it's every other page there is at their own address (games.html).
const games = at('games') || 'games' in document.documentElement.dataset;
// One that's shut (./games/shut.ts) only says so, except in dev, where it's being mended.
const shut = import.meta.env.PROD && ((at('party') && isShut('party')) || (at('barry') && isShut('barry')));
const page = shut
  ? import('./games/ShutPage.tsx').then((m) => m.ShutPage)
  : at('party')
    ? import('./party/PartyPage.tsx').then((m) => m.PartyPage)
    : at('barry')
      ? import.meta.env.DEV && /^\/barry\/table/i.test(location.pathname)
        ? import('./barry/Table.tsx').then((m) => m.Table)
        : import('./barry/BarryPage.tsx').then((m) => m.BarryPage)
      : at('goose')
        ? import.meta.env.DEV && /^\/goose\/table/i.test(location.pathname)
          ? import('./goose/Table.tsx').then((m) => m.Table)
          : import('./goose/GoosePage.tsx').then((m) => m.GoosePage)
        : at('pint')
          ? import.meta.env.DEV && /^\/pint\/table/i.test(location.pathname)
            ? import('./pint/Table.tsx').then((m) => m.Table)
            : import('./pint/PintPage.tsx').then((m) => m.PintPage)
          : games
            ? import('./games/FrontDoor.tsx').then((m) => m.FrontDoor)
            : Promise.all([import('./App.tsx'), import('./push.ts')]).then(([app, push]) => {
                push.registerServiceWorker();
                return app.App;
              });

void page.then((Page) =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Page />
    </StrictMode>,
  ),
);
