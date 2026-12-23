// The party game's sounds (#83): turns the ElevenLabs masters in voices/takes/party/ (git-ignored) into the
// small, evened-out MP3s in apps/web/public/audio/party/. What each one is, and the words or prompt that
// made it, is voices/party.json. Needs ffmpeg. `npm run party:audio`
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const FROM = join(ROOT, 'voices', 'takes', 'party');
const TO = join(ROOT, 'apps', 'web', 'public', 'audio', 'party');
const { loops, effects, lines } = JSON.parse(readFileSync(join(ROOT, 'voices', 'party.json'), 'utf8'));
mkdirSync(TO, { recursive: true });

const quiet = 'silenceremove=start_periods=1:start_threshold=-48dB';
// A loop keeps its ends: the game cross-fades it into itself. Everything else loses the silence round it.
const kinds = [
  [loops, 'loudnorm=I=-22:TP=-2', '64k'],
  [effects, `${quiet},areverse,${quiet},areverse,loudnorm=I=-16:TP=-1.5`, '80k'],
  [lines, `${quiet},areverse,${quiet},areverse,loudnorm=I=-14:TP=-1.5`, '80k'],
];
let missing = 0;
for (const [bank, filter, rate] of kinds) {
  for (const name of Object.keys(bank)) {
    const from = join(FROM, `${name}.mp3`);
    if (!existsSync(from)) {
      if (!existsSync(join(TO, `${name}.mp3`))) console.log(`✗ no master for ${name}`), missing++;
      continue;
    }
    const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', from, '-af', filter, '-ac', '1', '-ar', '44100', '-map_metadata', '-1', '-b:a', rate, join(TO, `${name}.mp3`)], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error(`ffmpeg failed on ${name}`);
  }
}
console.log(missing ? `${missing} missing` : 'All there.');
