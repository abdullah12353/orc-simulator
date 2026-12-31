// Players who'll do anything: they do something legal most of the time, something daft some of the time, and they're how
// a whole night gets played in a test.
import { act, dice, pour, tick, view, wakeAt, type Dice, type State, type View } from './kit.ts';

type Do = { t: string } & Record<string, unknown>;
const CARGO_IN = 0.5;

/** What somebody might do, going by nothing but his own view. */
export function idea(v: View, now: number, d: Dice): Do | null {
  const r = v.round;
  if (!r?.play) return null;
  const others = r.seats.filter((id) => id !== v.me);
  switch (r.mini) {
    case 'milk': {
      if (r.play.charge[v.me]! >= 3 && d.chance(0.5)) return { t: 'splat', on: d.pick(others) };
      const up = r.play.pops.filter((p) => p.from <= now + r.play!.flight && now + r.play!.flight < p.to && !p.hit);
      return up.length > 0 && d.chance(0.6) ? { t: 'throw', spot: d.pick(up).spot } : d.chance(0.1) ? { t: 'throw', spot: 'bar' } : null;
    }
    case 'pour': {
      if (r.play.tricks.length > 0 && d.chance(0.3)) return { t: 'trick', on: d.pick(others) };
      const mine = r.play.pints[v.me]!;
      const o = pour.nth(r.play.orders, mine.length);
      return d.chance(0.08) ? { t: 'serve', n: mine.length, beer: o.beer + d.between(-0.15, 0.15), foam: Math.max(0, o.foam + d.between(-0.1, 0.1)), spilled: d.chance(0.2) ? 0.1 : 0 } : null;
    }
    case 'spin':
      if (r.play.kind === 'claim' && r.play.mine?.said === null) return { t: 'say', q: r.play.q, which: d.below(3) };
      if (r.play.kind === 'judge') {
        const t = r.play.told.find((x) => x.mine === null);
        return t ? { t: 'call', q: r.play.q, on: t.who, liar: d.chance(0.5) } : null;
      }
      if (r.play.kind === 'interview' && r.play.interview?.answer === null) return { t: 'answer', which: d.below(3) };
      return null;
    case 'harbour': {
      if (r.play.laws > 0) return { t: 'law', on: d.pick(others) };
      const b = r.play.queue[0];
      return b && d.chance(0.25) ? { t: 'stamp', id: b.id, to: d.chance(0.1) ? 'rwanda' : d.chance(CARGO_IN) ? 'in' : 'out' } : null;
    }
    case 'hide': {
      const places = ['barrel', 'fridge', 'loo', 'piano', 'curtain', 'bear', 'fruity', 'table'];
      if (r.play.hider === v.me) return r.play.wisdom && d.chance(0.25) ? { t: 'shush' } : d.chance(0.05) ? { t: 'move', place: d.pick(places) } : null;
      return d.chance(0.03) ? { t: 'pint' } : d.chance(0.2) ? { t: 'look', place: d.pick(places) } : null;
    }
    case 'roll':
      if (!r.play.now || r.play.now.over !== null) return null;
      return r.play.now.sold[v.me] ? (d.chance(0.2) ? { t: 'panic' } : null) : d.chance(0.04) ? { t: 'sell' } : null;
    case 'order': {
      const quiet = r.play.spells.some((x) => x.kind === 'order' && x.from <= now && now < x.to);
      if (quiet) return d.chance(0.03) ? { t: 'caught' } : null;
      return d.chance(0.02) ? { t: 'point' } : { t: 'shout', n: 1 + d.below(2) };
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
      if (v.phase === 'intro' || v.phase === 'result' || v.phase === 'honours') {
        if (d.chance(0.02)) s = act(s, p.id, { t: 'ready', at: v.at }, now);
        continue;
      }
      const going = v.happenings.find((h) => h.at <= now && now < h.at + h.ms);
      if (going && d.chance(0.05)) s = act(s, p.id, { t: 'happening', at: v.at, id: going.id, what: d.chance(0.5) ? 'won' : 'caught' }, now);
      const a = now >= (v.round?.startsAt ?? Infinity) ? idea(v, now, d) : null;
      if (a) s = act(s, p.id, { t: 'mini', at: v.at, do: a }, now);
    }
  }
  return { s, now };
}
