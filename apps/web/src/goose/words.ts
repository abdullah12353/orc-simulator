// What the phones say about the cards (#95). What everybody can read and what's only for one pair of eyes are kept
// apart: `said` is the same on every phone, so nobody learns anything off the one next to him.
import type { CardId, Hop, PlayerId, View, ViewMove } from '@orc/goose';

export const CARDS: Record<CardId, { name: string; does: string }> = {
  listen: { name: 'Listen', does: 'Pick two players. If either’s got the goose, everybody hears a honk. If not, a burp.' },
  peek: { name: 'Peek', does: 'Have a secret look at somebody’s card.' },
  swap: { name: 'Swap', does: 'Swap cards with somebody. Only you two know who it was.' },
  pass: { name: 'Pass', does: 'Everyone passes their card to the next player round.' },
  goose: { name: 'The goose', does: 'You can’t play it, so say nothing. If you’ve still got it at the bell, you get a turnip for everyone you’ve fooled.' },
};
/** "a Peek", "the goose". */
export const aCard = (card: CardId): string => (card === 'goose' ? 'the goose' : `a ${CARDS[card].name}`);

export const nameOf = (view: Pick<View, 'players'>, id: PlayerId | null | undefined): string => view.players.find((p) => p.id === id)?.name ?? 'somebody';
const you = (view: Pick<View, 'players' | 'me'>, id: PlayerId, start = false): string => (id === view.me ? (start ? 'You' : 'you') : nameOf(view, id));
export const both = (view: Pick<View, 'players' | 'me'>, ids: PlayerId[], word = 'and'): string => ids.map((id) => you(view, id)).join(` ${word} `);

/** A move, as everybody saw it. */
export function said(view: Pick<View, 'players' | 'me'>, m: ViewMove): string {
  const by = you(view, m.by, true);
  switch (m.card) {
    case 'listen':
      return `${by} listened to ${both(view, m.on)}`;
    case 'peek':
      return `${by} peeked at ${m.on[0] === view.me ? 'your' : `${nameOf(view, m.on[0])}’s`} card`;
    case 'swap':
      return `${by} swapped with somebody`;
    case 'pass':
      return `${by} made everyone pass`;
  }
}

/** What the last move did to you, for the top of your own hand: a swap you weren't in is worth being told about too. */
export function news(view: Pick<View, 'players' | 'me' | 'moves'>): string | null {
  const last = view.moves.at(-1);
  if (!last) return null;
  if (last.card === 'swap' && !last.mine) return `${nameOf(view, last.by)} didn’t swap with you. Your card’s the same.`;
  return secretly(view, last);
}

/** What only you know about it, if there's anything. */
export function secretly(view: Pick<View, 'players' | 'me'>, m: ViewMove): string | null {
  if (!m.mine) return null;
  if ('saw' in m.mine) return `You peeked. ${nameOf(view, m.on[0])} had ${aCard(m.mine.saw)}.`;
  const { gave, to, got, from } = m.mine;
  if (m.card === 'pass') return `Everyone passed. You gave ${nameOf(view, to)} ${aCard(gave)}, and ${nameOf(view, from)} gave you ${aCard(got)}.`;
  return `${m.by === view.me ? `You swapped with ${nameOf(view, to)}` : `${nameOf(view, m.by)} swapped with you`}. You gave ${aCard(gave)} and got ${aCard(got)}.`;
}

/** How the goose got to where it is, once it's all come out. */
export function hopped(view: Pick<View, 'players' | 'me' | 'moves'>, hop: Hop): string {
  const who = you(view, hop.who);
  const m = view.moves[hop.no - 1];
  if (!m) return hop.who === view.me ? 'You were dealt it.' : `${who} was dealt it.`;
  if (m.card === 'pass') return `${m.by === view.me ? 'You' : nameOf(view, m.by)} made everyone pass. It went to ${who}.`;
  // Whoever played the swap either got it, or got rid of it.
  return m.by === hop.who ? `${you(view, m.by, true)} swapped with ${you(view, m.on[0]!)}, and got it.` : `${you(view, m.by, true)} swapped it away, to ${who}.`;
}
