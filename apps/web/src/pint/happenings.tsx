import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { words, type nonsense, type PlayerId, type Talk, type View } from '@orc/pint';
import { Face } from '../party/pieces.tsx';
import { buzz, honk } from '../party/sound.ts';
import { Barry, Boris, Goose } from './art.tsx';
import { everybody, noise, speak } from './noises.ts';
import { useRoom, useTicking } from './room.ts';

// Everybody else in the pub: what they're shouting, and what they've done to it (@orc/pint's nonsense.ts decides that). None
// of it changes what you're supposed to be doing. It only makes it harder to do with a straight face.

type Happening = nonsense.Happening;
type Kind = nonsense.Kind;

export const whatsOn = (view: View, now: number): Happening[] => view.happenings.filter((h) => h.at <= now && now < h.at + h.ms);
export const isOn = (on: Happening[], kind: Kind): boolean => on.some((h) => h.kind === kind);

/** What he's called while Skagrot's in charge. */
export function aliasOf(view: View, now: number, id: PlayerId | null): string | null {
  const h = whatsOn(view, now).find((x) => x.kind === 'pm');
  const seat = view.players.findIndex((p) => p.id === id);
  return h && seat >= 0 ? words.RENAMED[(h.seed + seat * 2) % words.RENAMED.length]! : null;
}

/** Everything that's going on, over the top of the game. */
export function Happenings() {
  const { view, now, aloud } = useRoom();
  useTicking(80);
  const t = now();
  const on = whatsOn(view, t);
  // One that's been going a while when he gets here doesn't start again.
  const begun = useRef(new Set(view.happenings.filter((h) => h.at < t - 1_000).map((h) => h.id)));
  useEffect(() => {
    for (const h of on) {
      if (begun.current.has(h.id)) continue;
      begun.current.add(h.id);
      arrive(h, aloud);
    }
  });
  return (
    <>
      {on.map((h) => (
        <One key={h.id} h={h} />
      ))}
      <Chatter />
    </>
  );
}

/** Whoever's talking, out loud, with what he's saying underneath in case it's noisy. */
function Chatter() {
  const { view, now, aloud } = useRoom();
  useTicking(40);
  const t = now();
  const talking = view.talk.find((x) => x.at <= t && t < x.at + x.ms);
  const said = useRef(new Set<number>());
  useEffect(() => {
    if (!talking || said.current.has(talking.id) || talking.at < t - 1_500) return;
    said.current.add(talking.id);
    speak(talking.said, aloud);
  });
  return talking && !talking.shown ? <Caption key={talking.id} talk={talking} /> : null;
}
const Caption = ({ talk: { said } }: { talk: Talk }) => (
  <div className="wisdom" role="status">
    <span className="head">{said.who === 'barry' ? <Barry mood={said.line.endsWith('!') ? 'shout' : 'proud'} /> : <Face orc={said.who} />}</span>
    <p>{said.line}</p>
  </div>
);

/** What it sounds like. */
function arrive(h: Happening, aloud: boolean): void {
  switch (h.kind) {
    case 'wall':
      everybody('party/crash', aloud);
      buzz(200);
      break;
    case 'dark':
      everybody('party/bang', aloud);
      break;
    case 'pm':
      everybody('party/horn', aloud);
      break;
    case 'door':
      everybody('pint/whirl', aloud);
      break;
    case 'geese':
      if (aloud) [0, 420, 900].forEach((ms) => setTimeout(honk, ms));
      break;
    case 'clock':
      everybody('party/chew', aloud);
      setTimeout(() => everybody('party/burp', aloud), 1_100);
      break;
  }
}

function One({ h }: { h: Happening }) {
  switch (h.kind) {
    case 'wall':
      return (
        <Banner h={h} face="skagrot" title="Skagrot didn’t use the door">
          The pub’s upside down.
        </Banner>
      );
    case 'dark':
      return <Dark h={h} />;
    case 'pm':
      return (
        <Banner h={h} face="skagrot" title="PRIME MINISTER SKAGROT">
          “YOU’RE ALL CALLED KEITH. Some of you, other things.”
        </Banner>
      );
    case 'door':
      return (
        <>
          <div className="boris-goes-round" aria-hidden="true">
            <Boris />
          </div>
          <Banner h={h} title="Boris is stuck in the revolving door">It’s taking the pub with it.</Banner>
        </>
      );
    case 'geese':
      return (
        <>
          <Honker h={h} n={0} />
          <Honker h={h} n={1} />
          <Honker h={h} n={2} />
        </>
      );
    default:
      return null;
  }
}

/** Says what's happened, and then gets out of the way, though it's still happening. */
const BANNER_MS = 3_200;
function Banner({ h, face, title, children }: { h: Happening; face?: string; title: string; children: string }) {
  const { now } = useRoom();
  if (now() > h.at + BANNER_MS) return null;
  return (
    <div className="banner" role="status">
      {face && <Face orc={face} />}
      <p>
        <b>{title}</b>
        {children}
      </p>
    </div>
  );
}

/** Skagrot's headbutted the fruit machine. There's a torch, and it's wherever your thumb is. */
function Dark({ h }: { h: Happening }) {
  const night = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const el = night.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      el.style.setProperty('--x', `${e.clientX - box.left}px`);
      el.style.setProperty('--y', `${e.clientY - box.top}px`);
    };
    addEventListener('pointerdown', move, true);
    addEventListener('pointermove', move, true);
    return () => {
      removeEventListener('pointerdown', move, true);
      removeEventListener('pointermove', move, true);
    };
  }, []);
  return (
    <>
      <div className="dark" ref={night} aria-hidden="true" />
      <Banner h={h} face="skagrot" title="Skagrot’s headbutted the fruit machine">
        The lights went. The torch’s wherever your thumb is.
      </Banner>
    </>
  );
}

/** She's only passing through. Tap her and she'll tell you what she thinks. */
function Honker({ h, n }: { h: Happening; n: number }) {
  const { aloud } = useRoom();
  const [cross, setCross] = useState(0);
  const roll = Math.floor(h.seed / (n * 7 + 1));
  return (
    <button
      type="button"
      className={`honker${(roll + n) % 2 ? ' back' : ''}`}
      style={{ '--y': `${12 + ((roll * 13 + n * 24) % 60)}%`, '--ms': `${h.ms - n * 600}ms`, '--wait': `${n * 350}ms` } as CSSProperties}
      aria-label="A goose"
      onPointerDown={(e) => {
        e.stopPropagation();
        setCross(cross + 1);
        noise('boing', 0.6);
        if (aloud) honk();
      }}
    >
      <Goose turnip={cross % 2 === 0} />
      {cross > 0 && <b key={cross}>HONK</b>}
    </button>
  );
}
