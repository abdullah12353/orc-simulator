// Where's Barry? on your own Wi-Fi (#89): the pub's server and the page, on ports of their own. Nothing's deployed,
// and it can't touch the real thing or whatever `dev:web` and `dev:worker` are up to. `npm run barry` starts it and
// prints the address for the phones; Ctrl+C shuts the pub. The other game's there too, through the front door (#91).
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { createLogger, createServer } from 'vite';

const ROOT = join(import.meta.dirname, '..');
const WORKER = join(ROOT, 'apps', 'worker');
const WEB = join(ROOT, 'apps', 'web');
const PORTS = { web: 5199, worker: 8799 };
const { resolve } = createRequire(join(ROOT, 'package.json'));

/** This machine, as the phones see it. The real network card, not one belonging to a virtual machine. */
function address() {
  const cards = Object.entries(networkInterfaces()).filter(([name]) => !/vethernet|virtual|vmware|docker|wsl|loopback|tailscale|vpn/i.test(name));
  const found = cards.flatMap(([, at]) => at ?? []).filter((a) => a.family === 'IPv4' && !a.internal && /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./.test(a.address));
  return found[0]?.address ?? '127.0.0.1';
}
const ip = address();

// The page passes whatever the phones say on to the rooms. So there's one address to let through a firewall, and it's
// Node's, which Windows asks about once. The rooms run in a program of wrangler's that it blocks without a word.
const ROOMS = '/rooms';
const at = `http://${ip}:${PORTS.web}`;
const WHERE = `
  On the phones (same Wi-Fi):  ${at}/barry
  On your own, four at once:   ${at}/barry/table
  The goose game:              ${at}/goose
  That one on your own:        ${at}/goose/table
  A Pint Too Farage:           ${at}/pint
  Two phones (?phones=3):      ${at}/pint/table
  All of them, pick one:       ${at}/games
`;
/** There's a room to be had. */
const open = (url) => fetch(`${url}/barry`).then((r) => r.status === 405, () => false);
if (await open(`http://127.0.0.1:${PORTS.web}${ROOMS}`)) {
  console.log(`\n  The Leavers Arms is already open.\n${WHERE}`);
  process.exit(0);
}

// The real worker's settings, without the bits that would ring Cloudflare up: a pub only needs its own rooms.
const settings = JSON.parse(readFileSync(join(WORKER, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/,(\s*[}\]])/g, '$1'));
delete settings.ai;
delete settings.triggers;
const own = join(WORKER, '.wrangler', 'barry');
mkdirSync(own, { recursive: true });
const config = join(own, 'wrangler.json');
writeFileSync(config, JSON.stringify({ ...settings, name: 'orc-barry-try', main: join(WORKER, settings.main) }, null, 2));

// His picture, if there's one here (git-ignored). It's only ever used by this script, so it can't end up on the live site.
const picture = ['barry.webp', 'barry.jpg', 'barry.png'].map((f) => join(ROOT, f)).find(existsSync);
if (picture) process.env.VITE_BARRY_PICTURE = `/@fs/${picture.replaceAll('\\', '/')}`;
// And the drawing of him (#91), and the film of his day (#92).
const cartoon = join(ROOT, 'barry-cartoon.webp');
if (existsSync(cartoon)) process.env.VITE_BARRY_CARTOON = `/@fs/${cartoon.replaceAll('\\', '/')}`;
const film = join(ROOT, 'barry-film');
if (existsSync(`${film}.mp4`)) process.env.VITE_BARRY_FILM = `/@fs/${film.replaceAll('\\', '/')}`;

// The rooms, which only this machine can reach.
const wrangler = join(dirname(resolve('wrangler/package.json')), 'bin', 'wrangler.js');
const rooms = spawn(process.execPath, [wrangler, 'dev', '-c', config, '--ip', '127.0.0.1', '--port', String(PORTS.worker), '--persist-to', join(own, 'state')], { cwd: WORKER, stdio: ['ignore', 'pipe', 'pipe'] });
for (const out of [rooms.stdout, rooms.stderr]) out.on('data', (d) => /error|✘/i.test(String(d)) && process.stderr.write(d));
rooms.on('exit', () => process.exit(1));

/** Everybody out. On Windows, killing wrangler on its own leaves its rooms running. */
function shut() {
  if (process.platform === 'win32') spawnSync('taskkill', ['/T', '/F', '/PID', String(rooms.pid)]);
  else rooms.kill();
  process.exit(0);
}
for (const sign of ['SIGINT', 'SIGTERM']) process.on(sign, shut);
// If whatever opened it has gone, nobody's left to press Ctrl+C.
const opener = process.ppid;
setInterval(() => {
  try {
    process.kill(opener, 0);
  } catch {
    shut();
  }
}, 3_000);

while (!(await open(`http://127.0.0.1:${PORTS.worker}`))) await new Promise((r) => setTimeout(r, 500));

process.env.VITE_WORKER_URL = `${at}${ROOMS}`;
const logger = createLogger('error');
const complain = logger.error;
// A phone that's locked or walked off isn't news.
logger.error = (text, options) => void (/ws proxy/.test(text) || complain(text, options));
const page = await createServer({
  root: WEB,
  configFile: join(WEB, 'vite.config.ts'),
  customLogger: logger,
  server: {
    host: '0.0.0.0',
    port: PORTS.web,
    proxy: { [`^${ROOMS}/`]: { target: `http://127.0.0.1:${PORTS.worker}`, ws: true, rewrite: (path) => path.slice(ROOMS.length) } },
  },
});
await page.listen();
console.log(`
  The Leavers Arms is open.
${WHERE}${picture ? `  Behind the bar:              ${picture}\n` : ''}
  Ctrl+C shuts it.
`);
