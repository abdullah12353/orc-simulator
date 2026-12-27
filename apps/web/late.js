// Goes into the top of both front pages as they're built (./vite.config.ts), because it's for when nothing else has
// turned up (#95). For a minute or so after a deploy, some of Cloudflare's machines have the new page and not the new
// code, and they send a web page where the code should be. So: say so, and keep trying until it's there. How many goes
// it's had is kept with the page in the browser's history, which a reload keeps and a phone never refuses.
(() => {
  const EVERY_MS = 3_000;
  const GOES = 30;
  let done = false;

  const again = () => {
    if (done) return;
    done = true;
    const was = history.state?.late;
    const goes = was && Date.now() - was.at < 60_000 ? was.goes + 1 : 1;
    const stop = goes > GOES;
    history.replaceState({ ...history.state, late: stop ? null : { goes, at: Date.now() } }, '');

    const says = document.createElement('div');
    says.setAttribute('role', 'status');
    says.style.cssText = 'position:fixed;z-index:999;inset:0;display:grid;place-content:center;justify-items:center;gap:1rem;padding:1.5rem;background:#1d1a16;color:#fff6e6;font:600 1.3rem/1.4 Georgia,serif;text-align:center';
    says.textContent = stop ? 'It won’t open. Check your signal, then try again.' : 'Hang on. Still fetching it…';
    if (stop) {
      const button = document.createElement('button');
      button.textContent = 'Try again';
      button.style.cssText = 'min-height:3rem;padding:0 1.5rem;border:0;background:#f09a2b;color:#1d1a16;font:inherit';
      button.onclick = () => location.reload();
      says.append(button);
    } else setTimeout(() => location.reload(), EVERY_MS);
    if (document.body) document.body.append(says);
    else addEventListener('DOMContentLoaded', () => document.body.append(says));
  };

  const ours = (el) => /^(SCRIPT|LINK)$/.test(el?.tagName) && /\/assets\//.test(el.src || el.href);
  /** Something's on the screen already, so whatever's not come isn't stopping anybody. */
  const up = () => document.getElementById('root')?.hasChildNodes();
  // Neither of these bubbles, so they have to be caught on the way down, and a load never goes past the document. A page
  // with no styles is no good either, and Chrome says a stylesheet's loaded when what came was a web page: there's just
  // nothing in it.
  addEventListener('error', (e) => ours(e.target) && (e.target.rel === 'stylesheet' || !up()) && again(), true);
  document.addEventListener('load', (e) => ours(e.target) && e.target.rel === 'stylesheet' && !e.target.sheet?.cssRules.length && again(), true);
  // And whatever the first script asks for.
  addEventListener('vite:preloadError', () => up() || again());
})();
