// Records the lines in voices/pint.json, which are Barry's and Skagrot's in A Pint Too Farage, with ElevenLabs. It costs
// credits, about two for every five letters, so it's only ever run when somebody's said yes. Several lines go in one take, with a pause
// between them, and the pauses are where it's cut. It writes voices/takes/pint/<clip>.mp3 (git-ignored), and
// `npm run pint:audio` puts those in the game. A take that's already here isn't paid for again: delete it to redo it.
//
//   node scripts/pint-voices.mjs --dry    what it'd record, and what it'd cost
//   node scripts/pint-voices.mjs          record it
//
// The key's ELEVENLABS_API_KEY, or in .env.voices (git-ignored).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const TO = join(ROOT, 'voices', 'takes', 'pint');
const { model, between, takes } = JSON.parse(readFileSync(join(ROOT, 'voices', 'pint.json'), 'utf8'));
const dry = process.argv.includes('--dry');
mkdirSync(TO, { recursive: true });

function apiKey() {
  const file = join(ROOT, '.env.voices');
  const line = existsSync(file) ? readFileSync(file, 'utf8').split(/\r?\n/).find((l) => l.startsWith('ELEVENLABS_API_KEY=')) : '';
  const key = process.env.ELEVENLABS_API_KEY ?? line?.slice('ELEVENLABS_API_KEY='.length).trim().replace(/^['"]|['"]$/g, '');
  if (!key) throw new Error('No ELEVENLABS_API_KEY: put it in .env.voices');
  return key;
}
function ffmpeg(args) {
  const r = spawnSync('ffmpeg', ['-hide_banner', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(r.stderr?.slice(-400) ?? 'ffmpeg isn’t here');
  return r.stderr;
}
/** Where it's quiet, in seconds. */
function quiet(file) {
  const said = ffmpeg(['-i', file, '-af', 'silencedetect=noise=-38dB:d=0.18', '-f', 'null', '-']);
  const starts = [...said.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Math.max(0, Number(m[1])));
  const ends = [...said.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  return starts.map((from, i) => [from, ends[i] ?? Infinity]);
}

let letters = 0;
for (const [i, take] of takes.entries()) {
  const names = Object.keys(take.lines);
  let text = take.style ? `${take.style} ` : '';
  const from = {};
  names.forEach((name, k) => {
    if (k > 0) text += between;
    from[name] = text.length;
    text += take.lines[name];
  });
  const master = join(TO, `take-${i + 1}.master.mp3`);
  const times = join(TO, `take-${i + 1}.json`);
  if (!existsSync(master)) {
    letters += text.length;
    console.log(`take ${i + 1}: ${names.length} lines, ${text.length} letters`);
    if (dry) continue;
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${take.voice}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': apiKey(), 'content-type': 'application/json' },
      body: JSON.stringify({ text, model_id: model }),
    });
    if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${await res.text()}`);
    const { audio_base64, alignment } = await res.json();
    writeFileSync(master, Buffer.from(audio_base64, 'base64'));
    writeFileSync(times, JSON.stringify(alignment));
  }
  if (dry) continue;
  const { characters, character_start_times_seconds: at } = JSON.parse(readFileSync(times, 'utf8'));
  if (characters.length !== text.length) throw new Error(`take ${i + 1}: timed ${characters.length} letters, sent ${text.length}`);
  // Between two lines, in the middle of the longest quiet bit that's near where the second one's meant to start.
  const gaps = quiet(master);
  const cuts = names.slice(1).map((name) => {
    const pause = at[from[name] - between.length];
    const near = gaps.filter(([a, b]) => b > pause - 0.4 && a < at[from[name]] + 0.4).sort((x, y) => y[1] - y[0] - (x[1] - x[0]));
    if (near.length === 0) throw new Error(`take ${i + 1}: nowhere quiet before ${name}`);
    return (near[0][0] + near[0][1]) / 2;
  });
  names.forEach((name, k) => {
    const [a, b] = [cuts[k - 1] ?? 0, cuts[k]];
    ffmpeg(['-y', '-loglevel', 'error', '-ss', String(a), ...(b ? ['-t', String(b - a)] : []), '-i', master, '-b:a', '128k', join(TO, `${name}.mp3`)]);
    console.log(`  ${name}: ${a.toFixed(2)} to ${b?.toFixed(2) ?? 'the end'}`);
  });
}
console.log(dry ? `About ${Math.ceil(letters * 0.4)} credits.` : `${letters} letters recorded.`);
