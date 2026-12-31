import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { hide } from '@orc/pint';
import { Face } from '../../party/pieces.tsx';
import { buzz } from '../../party/sound.ts';
import { Barry, SusansShadow } from '../art.tsx';
import { everybody, noise } from '../noises.ts';
import { lastOf, useEachNew, useRoom, useTicking, type RoundOf } from '../room.ts';

// Hide Barry! The same eight places on every phone. Whoever's got him can see him, and nobody else can.

const NAME: Record<hide.Place, string> = { barrel: 'Barrel', fridge: 'Fridge', loo: 'Gents', piano: 'Piano', curtain: 'Curtain', bear: 'Stuffed bear', fruity: 'Fruit machine', table: 'Table' };

export function Hide() {
  const room = useRoom();
  const { view, now, play, aloud } = room;
  const { play: v } = view.round as RoundOf<'hide'>;
  useTicking(60);
  const t = now();
  const mine = v.hider === view.me;
  const picking = t < v.from;
  const told = v.found !== null || t >= v.to;
  const who = room.nameOf(v.hider);
  const s = Math.max(0, Math.ceil(((picking ? v.from : v.to) - t) / 1000));

  useEachNew(
    v.clues,
    (c) => c.id,
    (c) => {
      if (c.kind === 'creak') noise(mine ? 'click' : 'boing', 0.7, 0.5);
      else if (c.kind === 'blurt') {
        everybody(['barry/country', 'barry/trousers', 'barry/not-here', 'barry/oi-oi'][c.id % 4]!, aloud);
        if (mine) buzz([90, 40, 90]);
      } else everybody('party/skagrot-heckle-2', aloud, 0.8);
    },
  );
  useEachNew(
    v.looks.filter((l) => l.found === null),
    (l) => l.id,
    () => {
      noise('click', 0.8, 0.7);
      if (mine) buzz(20);
    },
  );
  const end = `${v.no}.${told}`;
  const was = useRef(end);
  useEffect(() => {
    if (was.current === end) return;
    was.current = end;
    if (!told) return;
    everybody(v.found ? 'barry/wince-1' : 'barry/gone', aloud);
    noise(v.found ? 'wrong' : 'ding');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [end]);

  const looking = v.looks.find((l) => l.by === view.me && l.found === null);
  const cue = told
    ? v.found
      ? `${v.found.by === view.me ? 'You' : room.nameOf(v.found.by)} found him ${v.place ? inIt(v.place) : ''}`
      : `She’s gone. He was ${v.place ? inIt(v.place) : 'here'}`
    : picking
      ? mine
        ? 'You’ve got him. Put him somewhere'
        : `${who}’s hiding him. No peeking`
      : mine
        ? 'Move him when they get close'
        : 'Tap something. Is he in it?';

  const blurt = lastOf(v.clues, (c) => c.kind === 'blurt' && t - c.at < 2_300);
  const grass = lastOf(v.clues, (c) => c.kind === 'grass' && t - c.at < 3_200);
  const puffed = mine && !picking && !told && (v.moving !== null || t < v.puffedUntil);

  return (
    <div className={`hide${mine ? ' hiding' : ''}${told ? ' told' : ''}`}>
      <p className="hide-cue" role="status">
        {!told && <b>{s}</b>}
        <span>{cue}</span>
        <small>
          {v.no} of {v.of}
        </small>
      </p>
      <div className="places">
        {hide.PLACES.map((place) => {
          const his = v.place === place;
          const look = lastOf(v.looks, (l) => l.place === place && (l.found === null || t - l.to < 1_400));
          const creak = v.clues.some((c) => c.kind === 'creak' && c.places.includes(place) && t - c.at < 900);
          const can = mine ? !told && (picking || (!puffed && v.place !== null && hide.nextTo(v.place, place))) : !picking && !told && !looking;
          const open = look !== undefined && (look.found === null ? t - look.from > hide.LOOK_MS * 0.75 : true);
          return (
            <button
              key={place}
              type="button"
              className={`place${his ? ' his' : ''}${creak ? ' creaks' : ''}${look?.found === null ? ' looked' : ''}${open ? ' open' : ''}${mine && can && !picking && !his ? ' next-door' : ''}`}
              disabled={!can || (mine && his)}
              onPointerDown={() => {
                if (!can || (mine && his)) return;
                if (mine) {
                  noise('throw', 0.4, 0.6);
                  play({ t: 'move', place });
                } else play({ t: 'look', place });
              }}
            >
              <Thing place={place} />
              {his && (
                <span className={`in-it${v.moving ? ' moving' : ''}`}>
                  <Barry mood={told ? (v.found ? 'panic' : 'proud') : look?.found === null || v.wisdom ? 'panic' : 'smug'} />
                </span>
              )}
              {look && (
                <span className="looker" style={{ '--ms': `${hide.LOOK_MS}ms` } as CSSProperties}>
                  <Face orc={view.players.find((p) => p.id === look.by)?.orc ?? ''} />
                </span>
              )}
              {look?.found === false && !told && <em>{look.warm ? 'It’s still warm!' : 'Nothing'}</em>}
              <b>{NAME[place]}</b>
            </button>
          );
        })}
      </div>
      {blurt && <p className="blurt">“{blurt.says}”</p>}
      {grass && !told && (
        <p className="grass">
          <Face orc="skagrot" />
          <span>“PSST. HE’S {inIt(grass.places[0]!).toUpperCase()}. I’M BARRY, BY THE WAY.”</span>
        </p>
      )}
      <div className="hide-foot">{told ? null : mine ? <Shush /> : <PintHim />}</div>
      {picking && !mine && (
        <div className="eyes-shut">
          <SusansShadow />
          <p>Susan’s parking. {who}’s got {s} seconds to put him somewhere.</p>
        </div>
      )}
    </div>
  );
}

const inIt = (place: hide.Place): string => (place === 'table' ? 'under the table' : place === 'curtain' || place === 'bear' || place === 'fruity' ? `behind ${hide.CALLED[place]}` : `in ${hide.CALLED[place]}`);

/** He's got something to say, and she'll hear it. */
function Shush() {
  const { view, now, play } = useRoom();
  const { play: v } = view.round as RoundOf<'hide'>;
  const [shushed, setShushed] = useState({ from: 0, n: 0 });
  const w = v.wisdom;
  if (!w) return <p className="hang">He’s quiet. It won’t last.</p>;
  const mine = shushed.from === w.from ? shushed.n : 0;
  const left = Math.max(0, 1 - (now() - w.from) / hide.WISDOM_MS);
  if (left <= 0) return <p className="hang">Too late…</p>;
  return (
    <button
      type="button"
      className="shush"
      style={{ '--left': left } as CSSProperties}
      onPointerDown={() => {
        noise('click');
        buzz(20);
        setShushed({ from: w.from, n: mine + 1 });
        play({ t: 'shush' });
      }}
    >
      SHUSH!
      <small>{w.left > 1 ? `He’s had a pint. ${w.left} more` : 'He’s about to say something'}</small>
    </button>
  );
}

function PintHim() {
  const { view, now, play } = useRoom();
  const { play: v } = view.round as RoundOf<'hide'>;
  if (now() < v.from) return null;
  return (
    <button
      type="button"
      className="fire"
      disabled={!v.pint}
      onClick={() => {
        noise('serve');
        play({ t: 'pint' });
      }}
    >
      {v.pint ? 'Send him a pint' : 'You’ve bought him one'}
      <small>It gets him talking</small>
    </button>
  );
}

const DRAWN: Record<hide.Place, ReactNode> = {
  barrel: <path fill="#8a5a2c" d="M34 14h52c14 30 14 62 0 92H34C20 76 20 44 34 14zM24 40h72M24 80h72M60 14v92M44 14c-6 30-6 62 0 92M76 14c6 30 6 62 0 92" />,
  fridge: <path fill="#e9eef0" d="M28 6h64v106H28zM28 42h64M80 18v14M80 52v22M36 112v5M84 112v5" />,
  loo: <path fill="#3f6d5a" d="M28 6h64v108H28zM38 16h44v36H38zM38 62h44v42H38zM76 58v.500M54 30a5 5 0 1 0 .100 0M50 48c0-14 18-14 18 0" />,
  piano: <path fill="#4b2b1c" d="M12 22h96v50H12zM8 66h104v18H8zM18 84v30M102 84v30M22 66v16M34 66v16M46 66v16M58 66v16M70 66v16M82 66v16M94 66v16M42 34h36v18H42z" />,
  curtain: <path fill="#a81e14" d="M10 10h100M18 10c4 34-2 70-6 104h34c4-34 2-70 2-104zM102 10c-4 34 2 70 6 104H74c-4-34-2-70-2-104zM30 14c2 34-2 66-4 98M90 14c-2 34 2 66 4 98" />,
  bear: <path fill="#6b4a2c" d="M38 26c-10-14 6-22 12-10 6-4 14-4 20 0 6-12 22-4 12 10 4 8 2 18-4 24 16 8 20 30 14 62H28c-6-32-2-54 14-62-6-6-8-16-4-24zM52 32v.500M68 32v.500M54 42q6 6 12 0M22 60l-12-22M98 60l12-22" />,
  fruity: <path fill="#d98a1f" d="M26 8h68v106H26zM34 34h52v24H34zM51 34v24M69 34v24M34 70h52M40 82h14M66 82h14M46 98h28M94 40h12M106 40V24M34 14h52v12H34z" />,
  table: <path fill="#7a4a24" d="M8 40h104v12H8zM18 52l-6 62M102 52l6 62M30 52c4 16 56 16 60 0M44 40V22h12v18M70 40V26h14v14" />,
};
const Thing = ({ place }: { place: hide.Place }) => (
  <svg className="doodle thing" viewBox="0 0 120 120" aria-hidden="true">
    <g stroke="#1d1a16" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      {DRAWN[place]}
    </g>
  </svg>
);
