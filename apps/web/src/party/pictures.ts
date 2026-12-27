import art from '../portrait-art.json';

// The orcs' faces for the party games (#95). A phone in a pub's got one bar, so they're small copies (portraits/small/,
// from `npm run portraits`), they're all asked for as soon as a game's opened, and one that doesn't come is asked for
// again until it does. Once it's here it's kept, so no screen after that has to fetch it or can lose it.

const here = new Map<string, string>();
const asked = new Set<string>();
const waiting = new Set<() => void>();
const DRAWN = new Set<string>(art.portraits);

/** Whether there's a picture of him at all. If not, he's drawn on the spot (../Portrait.tsx). */
export const hasPicture = (key: string): boolean => DRAWN.has(key);
/** His picture, once it's come. */
export const pictureOf = (key: string): string | undefined => here.get(key);
export const onPicture = (told: () => void): (() => void) => {
  waiting.add(told);
  return () => void waiting.delete(told);
};

const SOONEST_MS = 1_000;
const LATEST_MS = 8_000;
/** Signal that's this slow's as good as none: let go, and ask again. */
const GIVE_UP_MS = 20_000;

export function fetchPicture(key: string, wait = SOONEST_MS): void {
  if (wait === SOONEST_MS) {
    if (asked.has(key) || !hasPicture(key)) return;
    asked.add(key);
  }
  const stop = new AbortController();
  const late = setTimeout(() => stop.abort(), GIVE_UP_MS);
  fetch(`${import.meta.env.BASE_URL}portraits/small/${key}.webp`, { signal: stop.signal })
    // For a minute after a deploy, what comes can be a web page (../../late.js).
    .then((r) => (r.ok && r.headers.get('content-type')?.startsWith('image/') ? r.blob() : Promise.reject(new Error(String(r.status)))))
    .then((picture) => {
      here.set(key, URL.createObjectURL(picture));
      for (const told of waiting) told();
    })
    .catch(() => void setTimeout(() => fetchPicture(key, Math.min(wait * 2, LATEST_MS)), wait))
    .finally(() => clearTimeout(late));
}

export const fetchPictures = (): void => art.portraits.forEach((key) => fetchPicture(key));
