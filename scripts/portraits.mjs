// Imports the Captains' portraits (#82, the pipeline settled on #18). Put each picture in art/portraits/in/
// named after its Captain (krug.png, snarlbottom.jpg …), then:
//
//   npm run portraits            # import what's there, list it for the app, draw the contact sheet
//   npm run portraits -- --small # only the party games' small copies, from what's been imported already
//   npm run portraits -- --guide # redraw the guide image the prompts attach
//
// Each picture is cut out (its own transparency if it has any, else the flat background is keyed from the
// edges), fitted to the shared 512×640 template and written to apps/web/public/portraits/<id>.webp. A tall
// picture keeps its top and loses its bottom, so the guide's lines land the same whatever its shape. Where a
// face misses the box, art/portraits/adjust.json moves it: { "krug": { "x": 6, "y": -10, "scale": 1.05 } },
// in template pixels, scaled about the middle of the eye line. art/portraits/sheet.png shows them all against the box.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { parse } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const IN = at('art/portraits/in/');
const OUT = at('apps/web/public/portraits/');
const LIST = at('apps/web/src/portrait-art.json');
const [W, H] = [512, 640];
/** Work at 2×, then shrink: cleaner edges after the background goes. */
const X = 2;
const EYES = { x: W / 2, y: 246 };

/** The template face box in 512×640 pixels: the placeholder's 200×250 box (Portrait.tsx) times 2.56. */
const BOX = { crown: 102, eyes: 246, mouth: 364, chin: 440, halfWidth: 164 };
const boxLines = (stroke, width) => `
  <ellipse cx="256" cy="${(BOX.crown + BOX.chin) / 2}" rx="${BOX.halfWidth}" ry="${(BOX.chin - BOX.crown) / 2}" fill="none" stroke="${stroke}" stroke-width="${width}"/>
  <path d="M60 ${BOX.eyes}H452M130 ${BOX.mouth}H382" stroke="${stroke}" stroke-width="${width}"/>`;

const { looks } = JSON.parse(readFileSync(at('art/portraits/brief.json'), 'utf8'));

async function guide() {
  // 2:3, the shape image models draw; the app keeps the top 4:5 of it.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1536" viewBox="0 0 512 768"><rect width="512" height="768" fill="#fff"/>
    <path d="M196 430V500Q70 520 30 768H482Q442 520 316 500V430" fill="#eee" stroke="#777" stroke-width="3"/>
    <ellipse cx="256" cy="271" rx="164" ry="169" fill="#eee"/>${boxLines('#777', 3)}
    <path d="M92 226L36 196L98 290ZM420 226L476 196L414 290Z" fill="#eee" stroke="#777" stroke-width="3"/>
    <g font-family="Arial" font-size="17" fill="#777"><text x="462" y="${BOX.eyes + 6}">eyes</text><text x="426" y="${BOX.mouth + 6}">mouth</text></g></svg>`;
  await sharp(Buffer.from(svg)).png().toFile(at('art/portraits/guide.png'));
  console.log('✓ art/portraits/guide.png');
}

/** How magenta a colour is, 0 to 255. Nothing on an orc is, bar a little in a purple coat. */
const magenta = (r, g, b) => Math.min(r, b) - g;

/**
 * Takes a magenta background out of the whole picture, gaps in his hair included. A pixel that's part ink and
 * part background becomes that much ink, see-through by the rest, so no pink is left on an edge.
 */
function unmix(data, w, h, bg) {
  const full = magenta(...bg);
  const part = new Float32Array(w * h);
  for (let p = 0; p < part.length; p++) part[p] = Math.min(1, Math.max(0, magenta(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]) / full));
  // A faint tint only counts beside a strong one: elsewhere it's his own colour (Snarlbottom's coat is under 0.2).
  const beside = (p) => {
    const [x, y] = [p % w, (p / w) | 0];
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h && part[p + dy * w + dx] > 0.35) return true;
    }
    return false;
  };
  for (let p = 0; p < part.length; p++) {
    const m = part[p];
    if (m < 0.03 || !beside(p)) continue;
    const i = p * 4;
    const a = 1 - m;
    data[i + 3] = a < 0.08 ? 0 : Math.round(255 * a);
    if (a >= 0.08) for (let c = 0; c < 3; c++) data[i + c] = Math.min(255, Math.max(0, Math.round((data[i + c] - m * bg[c]) / a)));
  }
}

/** RGBA pixels with the background gone. */
async function cutOut(file) {
  const { data, info } = await sharp(file).rotate().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const corner = (x, y) => [...data.subarray((y * w + x) * 4, (y * w + x) * 4 + 4)];
  const corners = [corner(2, 2), corner(w - 3, 2)];
  if (corners.every((c) => c[3] < 16)) return { data, info, how: 'transparent already' };
  // Key the background from the two top corners' colour, flooding in from the edges, so the same colour
  // inside the figure (a white of an eye) stays.
  const bg = [0, 1, 2].map((i) => (corners[0][i] + corners[1][i]) / 2);
  if (magenta(...bg) > 180) {
    unmix(data, w, h, bg);
    return { data, info, how: `magenta taken out, rgb(${bg.map(Math.round).join(', ')})` };
  }
  const off = (i) => Math.hypot(data[i] - bg[0], data[i + 1] - bg[1], data[i + 2] - bg[2]);
  const [SOLID, SOFT] = [70, 150];
  const seen = new Uint8Array(w * h);
  const stack = [];
  const visit = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const p = y * w + x;
    if (seen[p]) return;
    const d = off(p * 4);
    if (d >= SOFT) return;
    seen[p] = d < SOLID ? 1 : 2; // 2: the blended edge; keep it part-covered and don't flood past it
    if (d < SOLID) stack.push(p);
  };
  for (let x = 0; x < w; x++) visit(x, 0);
  for (let y = 0; y < h; y++) visit(0, y), visit(w - 1, y);
  while (stack.length) {
    const p = stack.pop();
    const [x, y] = [p % w, (p / w) | 0];
    visit(x + 1, y), visit(x - 1, y), visit(x, y + 1), visit(x, y - 1);
  }
  for (let p = 0; p < w * h; p++) {
    if (!seen[p]) continue;
    const i = p * 4;
    if (seen[p] === 1) data[i + 3] = 0;
    else {
      const a = (off(i) - SOLID) / (SOFT - SOLID);
      data[i + 3] = Math.round(255 * a);
      for (let c = 0; c < 3; c++) data[i + c] = 20; // the outline is ink: no background colour left in its edge
    }
  }
  return { data, info, how: `keyed from rgb(${bg.map(Math.round).join(', ')})` };
}

async function importOne(id, file, adjust = {}) {
  const { data, info, how } = await cutOut(file);
  const { x = 0, y = 0, scale = 1 } = adjust;
  // Wider than 4:5: fit the height and centre it. Taller: fit the width and keep the top.
  const fit = Math.max(info.width / info.height > W / H ? (H * X) / info.height : (W * X) / info.width, 0) * scale;
  const [w, h] = [Math.round(info.width * fit), Math.round(info.height * fit)];
  const base = info.width / info.height > W / H ? (W * X - w / scale) / 2 : 0;
  const left = Math.round(EYES.x * X + (base - EYES.x * X) * scale + x * X);
  const top = Math.round(EYES.y * X - EYES.y * X * scale + y * X);
  const big = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).resize(w, h).png().toBuffer();
  // Composite wants an overlay no bigger than its canvas, so take the part that lands on it.
  const cut = { left: Math.max(0, -left), top: Math.max(0, -top) };
  const width = Math.min(w - cut.left, W * X - Math.max(0, left));
  const height = Math.min(h - cut.top, H * X - Math.max(0, top));
  const part = await sharp(big).extract({ ...cut, width, height }).png().toBuffer();
  const full = await sharp({ create: { width: W * X, height: H * X, channels: 4, background: '#0000' } })
    .composite([{ input: part, left: Math.max(0, left), top: Math.max(0, top) }])
    .png()
    .toBuffer();
  const out = await sharp(full).resize(W, H).webp({ quality: 82, alphaQuality: 90 }).toFile(`${OUT}${id}.webp`);
  const { channels } = await sharp(`${OUT}${id}.webp`).stats();
  const cover = channels[3].mean / 255;
  console.log(`✓ ${id}: ${info.width}×${info.height}, ${how}, ${Math.round(out.size / 1024)} KB`);
  if (cover > 0.92) console.warn(`  ⚠ ${id} has almost no transparent background: is the backdrop flat?`);
  if (cover < 0.2) console.warn(`  ⚠ ${id} is mostly transparent: the cut-out ate the orc.`);
}

/** For the party games (apps/web/src/party/pictures.ts): a quarter of the size, for phones on a bad signal. */
async function small(id) {
  mkdirSync(`${OUT}small/`, { recursive: true });
  await sharp(`${OUT}${id}.webp`).resize(320).webp({ quality: 60, alphaQuality: 80, effort: 6 }).toFile(`${OUT}small/${id}.webp`);
}

async function sheet(ids) {
  const cols = 5;
  const [cw, ch] = [256, 350];
  const tiles = await Promise.all(
    ids.map(async (id, i) => {
      const [left, top] = [(i % cols) * cw, Math.floor(i / cols) * ch];
      const face = await sharp(`${OUT}${id}.webp`).resize(cw, 320).png().toBuffer();
      const lines = `<svg xmlns="http://www.w3.org/2000/svg" width="${cw}" height="${ch}" viewBox="0 0 512 700">${boxLines('#e11d1d', 3)}<text x="256" y="686" text-anchor="middle" font-family="Arial" font-size="40">${id}</text></svg>`;
      return [
        { input: face, left, top },
        { input: Buffer.from(lines), left, top },
      ];
    }),
  );
  await sharp({ create: { width: cols * cw, height: Math.ceil(ids.length / cols) * ch, channels: 3, background: '#cfc5ab' } })
    .composite(tiles.flat())
    .png()
    .toFile(at('art/portraits/sheet.png'));
}

if (process.argv.includes('--guide')) await guide();
else if (process.argv.includes('--small')) {
  for (const id of JSON.parse(readFileSync(LIST, 'utf8')).portraits) await small(id);
} else {
  mkdirSync(IN, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  const adjustFile = at('art/portraits/adjust.json');
  const adjust = existsSync(adjustFile) ? JSON.parse(readFileSync(adjustFile, 'utf8')) : {};
  for (const name of readdirSync(IN).filter((f) => /\.(png|jpe?g|webp)$/i.test(f))) {
    const id = parse(name).name.toLowerCase().trim();
    if (!looks[id]) console.warn(`⚠ ${name}: no Captain has that id, so it was skipped. The ids are in art/portraits/brief.json.`);
    else {
      await importOne(id, IN + name, adjust[id]);
      await small(id);
    }
  }
  const done = Object.keys(looks).filter((id) => existsSync(`${OUT}${id}.webp`));
  const list = JSON.parse(readFileSync(LIST, 'utf8'));
  writeFileSync(LIST, `${JSON.stringify({ ...list, portraits: done }, null, 2)}\n`);
  if (done.length) await sheet(done);
  const left = Object.keys(looks).filter((id) => !done.includes(id));
  console.log(`\n${done.length} of ${Object.keys(looks).length} portraits in.${left.length ? ` Still placeholders: ${left.join(', ')}.` : ''}`);
}
