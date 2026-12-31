// The sums behind a pint (./pour.ts), which every phone does for itself, many times a second.

export interface Glass {
  /** How much of the glass, out of 1, and the froth on top of it. */
  beer: number;
  foam: number;
  spilled: number;
  /** How hard it's coming out, 0 to 1. It lags behind the hand. */
  flow: number;
}
export const EMPTY: Glass = { beer: 0, foam: 0, spilled: 0, flow: 0 };

/**
 * `pull` is how far down the pump is, 0 to 1, for `dt` seconds.
 * A soft pull's nearly all beer. A hard one's three times as fast, and most of it's froth.
 */
export function pour(g: Glass, pull: number, dt: number, { allFroth = false, leaks = false } = {}): Glass {
  const flow = g.flow + (pull - g.flow) * Math.min(1, dt * (pull > g.flow ? 7 : 14));
  const out = 0.06 * Math.min(1, flow * 8) * (flow > 0.03 ? 1 : 0) + flow * 0.42;
  const froth = allFroth ? 0.95 : Math.min(0.75, 0.03 + 0.72 * flow * flow);
  // Froth goes back to being beer, but there's not much in it.
  const settles = g.foam * Math.min(1, dt * 0.09);
  let beer = g.beer + out * dt * (1 - froth) + settles * 0.3;
  let foam = g.foam + out * dt * froth * 1.35 - settles;
  if (leaks) beer = Math.max(0, beer - dt * 0.035);
  const over = Math.max(0, beer + foam - 1);
  // It's the froth that goes over the side first.
  const lost = Math.min(foam, over);
  foam -= lost;
  beer -= over - lost;
  return { beer, foam, spilled: g.spilled + over, flow };
}
