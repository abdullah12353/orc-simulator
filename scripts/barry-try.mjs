// Where's Barry? on your own Wi-Fi (#89): the pub's server and the page, on ports of their own. Nothing's deployed,
// and it can't touch the real thing or whatever `dev:web` and `dev:worker` are up to. `npm run barry` starts it and
// prints the address for the phones; Ctrl+C shuts the pub.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';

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
const hung = picture ? { VITE_BARRY_PICTURE: `/@fs/${picture.replaceAll('\\', '/')}` } : {};

const run = (script, args, options) => {
  const p = spawn(process.execPath, [script, ...args], { stdio: ['ignore', 'pipe', 'pipe'], ...options });
  const tell = (d) => /error|✘/i.test(String(d)) && process.stderr.write(d);
  p.stdout.on('data', tell);
  p.stderr.on('data', tell);
  p.on('exit', () => process.exit(1));
  return p;
};
const bin = (name, file) => join(dirname(resolve(`${name}/package.json`)), file);
const both = [
  run(bin('wrangler', 'bin/wrangler.js'), ['dev', '-c', config, '--ip', '0.0.0.0', '--port', String(PORTS.worker), '--persist-to', join(own, 'state')], { cwd: WORKER }),
  run(bin('vite', 'bin/vite.js'), ['--host', '0.0.0.0', '--port', String(PORTS.web)], { cwd: WEB, env: { ...process.env, VITE_WORKER_URL: `http://${ip}:${PORTS.worker}`, ...hung } }),
];
for (const sign of ['SIGINT', 'SIGTERM']) process.on(sign, () => (both.forEach((p) => p.kill()), process.exit(0)));

/** Until both of them answer. */
async function open() {
  for (;;) {
    const up = await Promise.all([`http://127.0.0.1:${PORTS.web}/barry`, `http://127.0.0.1:${PORTS.worker}/barry`].map((url) => fetch(url).then(() => true, () => false)));
    if (up.every(Boolean)) return;
    await new Promise((r) => setTimeout(r, 500));
  }
}
await open();
console.log(`
  The Leavers Arms is open.

  On the phones (same Wi-Fi):  http://${ip}:${PORTS.web}/barry
  On your own, four at once:   http://localhost:${PORTS.web}/barry/table
${picture ? `  Behind the bar:              ${picture}\n` : ''}
  Ctrl+C shuts it.
`);
