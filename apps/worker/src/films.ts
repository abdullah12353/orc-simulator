// The tutorial films, a piece at a time (#92). An iPhone asks for a video in pieces, and may not play one off a site
// that only sends it whole, which is all Cloudflare does with a plain file. So at the games' own address (#91) this
// stands in front of /video/ and cuts them up. It isn't part of the one Worker (./index.ts): scripts/provision.mjs
// deploys it along with the games' files.
interface Files {
  ASSETS: { fetch(req: Request): Promise<Response> };
}

/** The first and last byte that's been asked for, out of this many. Null is the lot: nobody said, or it makes no sense. */
export function piece(range: string | null, size: number): [first: number, last: number] | 'past the end' | null {
  const [, from = '', to = ''] = /^bytes=(\d*)-(\d*)$/.exec(range?.trim() ?? '') ?? [];
  if (!from && !to) return null;
  // `-500` is the last 500.
  const first = from ? Number(from) : Math.max(0, size - Number(to));
  const last = from && to ? Math.min(Number(to), size - 1) : size - 1;
  if (first >= size) return 'past the end';
  return last < first ? null : [first, last];
}

export default {
  async fetch(req: Request, { ASSETS }: Files): Promise<Response> {
    const plain = new Request(req);
    for (const name of ['range', 'if-range']) plain.headers.delete(name);
    const file = await ASSETS.fetch(plain);
    if (file.status !== 200) return file;

    const headers = new Headers(file.headers);
    headers.set('accept-ranges', 'bytes');
    // He's got some of it already, but it's been changed since. He'll want all of the new one.
    const had = req.headers.get('if-range');
    const range = had && had !== headers.get('etag') ? null : req.headers.get('range');
    if (req.method !== 'GET' || !range) return new Response(file.body, { headers });

    const film = await file.arrayBuffer();
    const size = film.byteLength;
    const cut = piece(range, size);
    if (!cut) return new Response(film, { headers });
    if (cut === 'past the end') return new Response(null, { status: 416, headers: { 'accept-ranges': 'bytes', 'content-range': `bytes */${size}` } });
    const [first, last] = cut;
    headers.set('content-range', `bytes ${first}-${last}/${size}`);
    headers.set('content-length', String(last - first + 1));
    return new Response(film.slice(first, last + 1), { status: 206, headers });
  },
};
