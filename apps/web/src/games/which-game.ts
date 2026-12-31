// Which game a code belongs to (#91). All the games' rooms have the same sort of code, so this asks all of them. A room that's
// there answers a ping, and one that isn't hangs up. It never says hello, so nobody in the room knows it's been.
import { NO_ROOM_CODE } from '@orc/party';

/** Each one's page and its rooms have the same name. */
export const GAMES = ['party', 'barry', 'goose', 'pint'] as const;
export type Game = (typeof GAMES)[number];

/** Long enough for a bad signal, and not so long that he thinks it's broken. */
export const PATIENCE_MS = 8_000;

function hasRoom(line: WebSocket): Promise<boolean> {
  let slow: ReturnType<typeof setTimeout> | undefined;
  return new Promise<boolean>((resolve, reject) => {
    slow = setTimeout(() => reject(new Error('no answer')), PATIENCE_MS);
    line.onopen = () => line.send('ping');
    line.onmessage = () => resolve(true);
    line.onclose = ({ code }) => (code === NO_ROOM_CODE ? resolve(false) : reject(new Error(`cut off: ${code}`)));
  }).finally(() => {
    clearTimeout(slow);
    line.close();
  });
}

/** Which of `games` has a room by this code, or null if none of them's got one. Throws if one of them never answered, because that isn't a no. */
export function gameWith(ring: (game: Game) => WebSocket, games: readonly Game[] = GAMES): Promise<Game | null> {
  return new Promise((resolve, reject) => {
    const asked = games.map(async (game) => {
      const yes = await hasRoom(ring(game));
      // The first yes is the answer. Whatever comes after it doesn't count.
      if (yes) resolve(game);
    });
    void Promise.allSettled(asked).then((all) => {
      const lost = all.find((a) => a.status === 'rejected');
      if (lost) reject(lost.reason);
      else resolve(null);
    });
  });
}
