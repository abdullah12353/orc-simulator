import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Self-hosted (#82): the paper's text and masthead, and the Fight Night poster type.
import '@fontsource-variable/newsreader/standard.css';
import '@fontsource-variable/newsreader/standard-italic.css';
import '@fontsource/pirata-one/400.css';
import '@fontsource/anton/400.css';
import './styles.css';

// The party game (#83) is its own page with no sign-in, so it never loads the app's Neon client, or the
// other way round.
const page = /^\/party(\/|$)/i.test(location.pathname)
  ? import('./party/PartyPage.tsx').then((m) => m.PartyPage)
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
