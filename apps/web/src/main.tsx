import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Self-hosted (#82): the paper's text and masthead, and the Fight Night poster type.
import '@fontsource-variable/newsreader/standard.css';
import '@fontsource-variable/newsreader/standard-italic.css';
import '@fontsource/pirata-one/400.css';
import '@fontsource/anton/400.css';
import './styles.css';

// The party games (#83, #89) are their own pages with no sign-in, so they never load the app's Neon client, or
// the other way round.
const at = (path: string) => location.pathname.toLowerCase().split('/')[1] === path;
const page = at('party')
  ? import('./party/PartyPage.tsx').then((m) => m.PartyPage)
  : at('barry')
    ? import.meta.env.DEV && /^\/barry\/table/i.test(location.pathname)
      ? import('./barry/Table.tsx').then((m) => m.Table)
      : import('./barry/BarryPage.tsx').then((m) => m.BarryPage)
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
