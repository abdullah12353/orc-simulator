// The front door's one box for a code (#91): it finds the game the room's in, and never takes silence for a no.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NO_ROOM_CODE } from '@orc/party';
import { gameWith, GAMES, PATIENCE_MS, type Game } from '../src/games/which-game.ts';

/** The far end of a line: what it said, and whether it's been hung up on. */
class Line {
  onopen: (() => void) | null = null;
  onmessage: (() => void) | null = null;
  onclose: ((e: { code: number }) => void) | null = null;
  said: string[] = [];
  hungUp = false;
  send = (text: string) => void this.said.push(text);
  close = () => void (this.hungUp = true);
  /** The room's there. */
  answers() {
    this.onopen!();
    this.onmessage!();
  }
  /** It isn't: the server picks up only to say so. */
  noRoom() {
    this.onopen!();
    this.onclose!({ code: NO_ROOM_CODE });
  }
  dies() {
    this.onclose!({ code: 1006 });
  }
}
function ringing() {
  const lines = Object.fromEntries(GAMES.map((g) => [g, new Line()])) as Record<Game, Line>;
  return { lines, answer: gameWith((game) => lines[game] as unknown as WebSocket) };
}
const settled = () => new Promise((r) => setImmediate(r));

test('it finds the room, whichever game it’s in', async () => {
  for (const game of GAMES) {
    const { lines, answer } = ringing();
    for (const g of GAMES) if (g !== game) lines[g].noRoom();
    lines[game].answers();
    assert.equal(await answer, game);
  }
});

test('the room never hears a word: it’s pinged, and then left alone', async () => {
  const { lines, answer } = ringing();
  lines.party.answers();
  lines.barry.noRoom();
  lines.goose.noRoom();
  lines.pint.noRoom();
  await answer;
  await settled();
  for (const g of GAMES) {
    assert.deepEqual(lines[g].said, ['ping']);
    assert.ok(lines[g].hungUp);
  }
});

test('it doesn’t wait for the others once it’s found it', async () => {
  const { lines, answer } = ringing();
  lines.barry.answers();
  assert.equal(await answer, 'barry');
});

test('none of them’s got it', async () => {
  const { lines, answer } = ringing();
  for (const g of GAMES) lines[g].noRoom();
  assert.equal(await answer, null);
});

test('one that never answered isn’t a no, unless another one’s a yes', async () => {
  const lost = ringing();
  lost.lines.party.dies();
  lost.lines.barry.noRoom();
  lost.lines.goose.noRoom();
  lost.lines.pint.noRoom();
  await assert.rejects(lost.answer);

  const found = ringing();
  found.lines.party.dies();
  await settled();
  found.lines.barry.answers();
  assert.equal(await found.answer, 'barry');
});

test('and it doesn’t wait for ever', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { lines, answer } = ringing();
  lines.party.noRoom();
  t.mock.timers.tick(PATIENCE_MS);
  await assert.rejects(answer, /no answer/);
  assert.ok(lines.barry.hungUp);
});

test('it only asks the games it’s told to, so one that’s shut is never rung', async () => {
  const rung: Game[] = [];
  const answer = gameWith((game) => {
    rung.push(game);
    const line = new Line();
    setImmediate(() => line.noRoom());
    return line as unknown as WebSocket;
  }, ['goose', 'pint']);
  assert.equal(await answer, null);
  assert.deepEqual(rung, ['goose', 'pint']);
});
