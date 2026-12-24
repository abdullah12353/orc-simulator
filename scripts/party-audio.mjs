// The party game's sounds (#83): turns the ElevenLabs masters in voices/takes/party/ (git-ignored) into the
// small, evened-out MP3s in apps/web/public/audio/party/. What each one is, and the words or prompt that
// made it, is voices/party.json. It also writes down how long each one lasts, in apps/web/src/party/clips.ts,
// so the phones can take turns. Needs ffmpeg. `npm run party:audio`
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const FROM = join(ROOT, 'voices', 'takes', 'party');
const TO = join(ROOT, 'apps', 'web', 'public', 'audio', 'party');
const { loops, effects, lines } = JSON.parse(readFileSync(join(ROOT, 'voices', 'party.json'), 'utf8'));
mkdirSync(TO, { recursive: true });

/** How long a clip lasts, in milliseconds. */
function ms(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' });
  if (!(Number(r.stdout) > 0)) throw new Error(`ffprobe can’t time ${file}`);
  return Math.round(Number(r.stdout) * 1000);
}

const quiet = 'silenceremove=start_periods=1:start_threshold=-48dB';
// A loop keeps its ends: the game cross-fades it into itself. Everything else loses the silence round it.
const kinds = [
  [loops, 'loudnorm=I=-22:TP=-2', '64k'],
  [effects, `${quiet},areverse,${quiet},areverse,loudnorm=I=-16:TP=-1.5`, '80k'],
  [lines, `${quiet},areverse,${quiet},areverse,loudnorm=I=-14:TP=-1.5`, '80k'],
];
let missing = 0;
const lengths = {};
for (const [bank, filter, rate] of kinds) {
  for (const name of Object.keys(bank)) {
    const to = join(TO, `${name}.mp3`);
    const from = join(FROM, `${name}.mp3`);
    if (!existsSync(from)) {
      if (!existsSync(to)) console.log(`✗ no master for ${name}`), missing++;
      else lengths[name] = ms(to);
      continue;
    }
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', from, '-af', filter, '-ac', '1', '-ar', '44100', '-map_metadata', '-1', '-b:a', rate, to], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error(`ffmpeg failed on ${name}`);
    lengths[name] = ms(to);
  }
}
const rows = Object.keys(lengths).sort().map((n) => `  ${JSON.stringify(n)}: ${lengths[n]},\n`);
writeFileSync(
  join(ROOT, 'apps', 'web', 'src', 'party', 'clips.ts'),
  `// Written by scripts/party-audio.mjs: how long each of the party’s clips lasts, in milliseconds.\nexport const LENGTHS: Record<string, number> = {\n${rows.join('')}};\n`,
);
console.log(missing ? `${missing} missing` : 'All there.');
