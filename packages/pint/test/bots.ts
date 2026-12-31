// Players who'll do anything: they do something sensible most of the time, something daft some of the time, and they're how
// a whole night gets played in a test.
import { act, dice, find, tick, view, wakeAt, type Dice, type State, type View } from './kit.ts';

type Do = { t: string } & Record<string, unknown>;

/** What somebody might do, going by nothing but his own view. */
export function idea(v: View, now: number, d: Dice): Do | null {
  const r = v.round;
  if (!r?.play) return null;
  switch (r.mini) {
    case 'milk': {
      const up = r.play.pops.filter((p) => p.from <= now && now < p.to && !p.hit && (p.face !== 'susan' || d.chance(0.04)));
      return up.length > 0 && d.chance(0.15) ? { t: 'throw', spot: d.pick(up).spot } : d.chance(0.01) ? { t: 'throw', spot: 'bar' } : null;
    }
    case 'drink': {
      const { looks, grace, since, outUntil } = r.play;
      const her = looks.some((l) => l.who === 'susan' && l.from + 200 <= now && now < l.to);
      if (since[v.me] === null) return !her && now >= outUntil[v.me]! && d.chance(0.3) ? { t: 'down' } : null;
      return her && d.chance(1 - 0.5 ** (100 / (grace / 3))) ? { t: 'up' } : null;
    }
    case 'find': {
      if (r.play.over || now < r.play.outUntil[v.me]!) return null;
      const heard = r.play.bubbles.filter((b) => now - b.from > 500);
      return heard.length > 0 && d.chance(0.12) ? { t: 'look', place: d.pick(heard).place } : d.chance(0.004) ? { t: 'look', place: d.pick(find.PLACES) } : null;
    }
    case 'order': {
      const quiet = r.play.spells.some((x) => x.kind === 'order' && x.from + 300 <= now && now < x.to);
      return quiet ? (d.chance(0.02) ? { t: 'caught' } : null) : { t: 'shout', n: 1 };
    }
  }
}

/** Plays on from here until `until` says so. `look` sees every phone's view at every step. */
export function playOn(s: State, now: number, seed: number, until: (s: State) => boolean, look?: (s: State, v: View, now: number) => void): { s: State; now: number } {
  const d = dice({ rng: seed });
  for (let step = 0; !until(s); step++) {
    if (step > 12_000) throw new Error(`stuck in ${s.phase}, ${s.round?.mini}`);
    now += 100;
    const due = wakeAt(s);
    if (due !== null && due <= now) s = tick(s, now);
    for (const p of s.players) {
      if (p.away) continue;
      const v = view(s, p.id, now);
      look?.(s, v, now);
      if (v.phase === 'result' || v.phase === 'honours') {
        if (d.chance(0.02)) s = act(s, p.id, { t: 'ready', at: v.at }, now);
        continue;
      }
      const a = now >= (v.round?.startsAt ?? Infinity) ? idea(v, now, d) : null;
      if (a) s = act(s, p.id, { t: 'mini', at: v.at, do: a }, now);
    }
  }
  return { s, now };
}
