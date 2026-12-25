// #92 The films come in pieces when a phone asks for them that way, and whole when it doesn't. It needs no Postgres, but
// it runs with the other Worker tests (`npm run test:db`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import films, { piece } from '../src/films.ts';

const FILM = 'Has she gone? Same again, lads?';
/** Cloudflare's side of it: the whole file, whatever's been asked for, unless it's the one he's got. */
const ASSETS = {
  asked: [] as Request[],
  async fetch(req: Request): Promise<Response> {
    ASSETS.asked.push(req);
    if (!req.url.endsWith('.mp4')) return new Response(null, { status: 404 });
    const headers = { 'content-type': 'video/mp4', 'content-length': String(FILM.length), etag: '"round-1"', 'cache-control': 'public, max-age=0, must-revalidate' };
    if (req.headers.get('if-none-match') === '"round-1"') return new Response(null, { status: 304, headers: { etag: '"round-1"' } });
    return new Response(req.method === 'HEAD' ? null : FILM, { headers });
  },
};
const ask = (headers: Record<string, string> = {}, { method = 'GET', file = 'day.mp4' } = {}) => films.fetch(new Request(`https://games.example.com/video/${file}`, { method, headers }), { ASSETS });

test('the first two bytes, which is how an iPhone finds out if it can have the rest', async () => {
  const res = await ask({ range: 'bytes=0-1' });
  assert.equal(res.status, 206);
  assert.equal(await res.text(), 'Ha');
  assert.equal(res.headers.get('content-range'), `bytes 0-1/${FILM.length}`);
  assert.equal(res.headers.get('content-length'), '2');
  assert.equal(res.headers.get('content-type'), 'video/mp4');
  assert.equal(res.headers.get('etag'), '"round-1"');
});

test('from the middle, to the end, and off the end', async () => {
  const text = async (range: string) => (await ask({ range })).text();
  assert.equal(await text('bytes=4-7'), 'she ');
  assert.equal(await text('bytes=14-'), 'Same again, lads?');
  assert.equal(await text('bytes=-5'), 'lads?');
  assert.equal(await text(`bytes=14-${FILM.length + 900}`), 'Same again, lads?');
  assert.equal(await text(`bytes=0-${FILM.length - 1}`), FILM);

  const past = await ask({ range: `bytes=${FILM.length}-` });
  assert.equal(past.status, 416);
  assert.equal(past.headers.get('content-range'), `bytes */${FILM.length}`);
});

test('whole, for anybody who didn’t ask for a piece or asked for nonsense', async () => {
  for (const headers of [{}, { range: 'bytes=-' }, { range: 'bytes=9-3' }, { range: 'bytes=0-1,4-7' }, { range: 'pints=0-1' }] as Record<string, string>[]) {
    const res = await ask(headers);
    assert.equal(res.status, 200, JSON.stringify(headers));
    assert.equal(res.headers.get('accept-ranges'), 'bytes');
    assert.equal(res.headers.get('content-range'), null);
    assert.equal(await res.text(), FILM);
  }
});

test('he’s got some of it already: the rest of the same one, or all of a new one', async () => {
  assert.equal((await ask({ range: 'bytes=4-7', 'if-range': '"round-1"' })).status, 206);
  const newer = await ask({ range: 'bytes=4-7', 'if-range': '"round-0"' });
  assert.equal(newer.status, 200);
  assert.equal(await newer.text(), FILM);
  assert.equal((await ask({ 'if-none-match': '"round-1"' })).status, 304);
});

test('just asking about it, and one that isn’t there', async () => {
  const head = await ask({}, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('accept-ranges'), 'bytes');
  assert.equal(await head.text(), '');
  assert.equal((await ask({ range: 'bytes=0-1' }, { file: 'night' })).status, 404);
});

test('the files never hear about the pieces, so they can’t cut one up twice', () => {
  assert.ok(ASSETS.asked.length > 0);
  assert.ok(ASSETS.asked.every((req) => !req.headers.has('range') && !req.headers.has('if-range')));
});

test('the arithmetic', () => {
  assert.deepEqual(piece('bytes=0-0', 10), [0, 0]);
  assert.deepEqual(piece('bytes=9-', 10), [9, 9]);
  assert.deepEqual(piece('bytes=-99', 10), [0, 9]);
  assert.equal(piece('bytes=-0', 10), 'past the end');
  assert.equal(piece('bytes=10-12', 10), 'past the end');
  assert.equal(piece(null, 10), null);
});
