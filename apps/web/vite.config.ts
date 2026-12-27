import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * What to do when the page has turned up and the code hasn't (./late.js). It's in the page, or it'd be late too. It goes
 * straight after the charset, which has to be in the first 1,024 bytes, and before anything that could fail.
 */
const CHARSET = '<meta charset="UTF-8" />';
const late: Plugin = {
  name: 'late',
  apply: 'build',
  transformIndexHtml(html) {
    if (!html.includes(CHARSET)) throw new Error(`No ${CHARSET} to put late.js after`);
    const code = readFileSync(new URL('./late.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*\n/gm, '');
    return html.replace(CHARSET, () => `${CHARSET}\n    <script>\n${code}</script>`);
  },
};

export default defineConfig({
  plugins: [react(), late],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  // Two front pages, one build: the app, and the party games (#91).
  build: { rollupOptions: { input: ['index.html', 'games.html'] } },
});
