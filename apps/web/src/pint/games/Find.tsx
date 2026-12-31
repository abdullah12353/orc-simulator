import { useEffect, useRef, type ReactNode } from 'react';
import { find } from '@orc/pint';
import { Face } from '../../party/pieces.tsx';
import { buzz, honk } from '../../party/sound.ts';
import { Barry, Boris, Goose, Nigel, Rishi } from '../art.tsx';
import { everybody, noise } from '../noises.ts';
import { lastOf, useEachNew, useRoom, useTicking, type RoundOf } from '../room.ts';

// Find Barry. The same eight places on every phone, and somebody in all of them. Tap the one that sounds like Barry.

const NAME: Record<find.Place, string> = { barrel: 'Barrel', fridge: 'Fridge', loo: 'Gents', piano: 'Piano', curtain: 'Curtain', bear: 'Stuffed bear', fruity: 'Fruit machine', table: 'Table' };
/** They've all got the same idea. */
const isOrc = (who: find.Hidden): boolean => !['barry', 'boris', 'rishi', 'nigel', 'goose'].includes(who);
/** What it says when you open it and it isn't him. */
const excuse = (who: Exclude<find.Hidden, 'barry'>): string => (who === 'skagrot' || isOrc(who) ? 'I’M BARRY!' : find.MUTTERS[who]);

export function Find() {
  const room = useRoom();
  const { view, now, play, aloud } = room;
  const { play: v } = view.round as RoundOf<'find'>;
  useTicking(60);
  const t = now();

  useEachNew(
    v.looks,
    (l) => l.id,
    (l) => {
      const mine = l.by === view.me;
      if (l.who === 'barry') {
        noise('ding', mine ? 1 : 0.4);
        if (mine) buzz([30, 30, 80]);
        return;
      }
      noise('boing', mine ? 0.8 : 0.2);
      if (mine) buzz([80, 40, 80]);
      if (l.who === 'goose' && aloud) honk();
      if (l.who !== 'skagrot' && isOrc(l.who)) everybody(`pint/barry-${l.who}`, aloud);
    },
  );
  // Nobody got him.
  const away = v.over && !v.found;
  const was = useRef(away);
  useEffect(() => {
    if (away && !was.current) everybody('party/groan', aloud, 0.7);
    was.current = away;
  });

  const stuck = lastOf(v.looks, (l) => l.by === view.me && l.who !== 'barry' && t < l.at + find.WRONG_MS);
  const cue = v.over ? (v.found ? (v.found.by === view.me ? 'You found him!' : `${room.nameOf(v.found.by)} found him`) : 'He got away with it') : stuck ? 'Not him. Say sorry' : 'Which one’s Barry?';
  return (
    <div className={`find${v.over ? ' told' : ''}${stuck ? ' stuck' : ''}`}>
      <p className={`find-cue${v.found?.by === view.me ? ' mine' : ''}`} role="status">
        <span>{cue}</span>
        <small>
          {v.no} of {v.of}
        </small>
      </p>
      <div className="places">
        {find.PLACES.map((place) => {
          const his = v.place === place;
          const look = lastOf(v.looks, (l) => l.place === place && l.who !== 'barry' && t - l.at < 1_300);
          const bubble = v.over || look ? undefined : lastOf(v.bubbles, (b) => b.place === place && b.from <= t && t < b.to);
          const by = his && v.found ? v.found.by : look?.by;
          return (
            <button
              key={place}
              type="button"
              className={`place${his ? ' his' : ''}${bubble ? ' creaks' : ''}${his || look ? ' open' : ''}`}
              aria-label={bubble ? `${NAME[place]}: “${bubble.says}”` : NAME[place]}
              onPointerDown={() => {
                if (v.over || stuck || now() < v.from) return;
                play({ t: 'look', place });
              }}
            >
              <Thing place={place} />
              {(his || look) && <span className={`in-it${his ? ' barry' : ''}`}>{his ? <Barry mood={v.found ? 'panic' : 'proud'} /> : <Occupant who={look!.who} />}</span>}
              {by && (
                <span className="looker">
                  <Face orc={view.players.find((p) => p.id === by)?.orc ?? ''} />
                </span>
              )}
              {bubble && (
                <q key={bubble.id} className={bubble.says.length > 26 ? 'long' : ''}>
                  {bubble.says}
                </q>
              )}
              {look && look.who !== 'barry' && <q>{excuse(look.who)}</q>}
              <b>{NAME[place]}</b>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Occupant({ who }: { who: find.Hidden }) {
  switch (who) {
    case 'barry':
      return <Barry />;
    case 'boris':
      return <Boris />;
    case 'rishi':
      return <Rishi />;
    case 'nigel':
      return <Nigel />;
    case 'goose':
      return <Goose turnip={false} />;
    default:
      return <Face orc={who} />;
  }
}

const DRAWN: Record<find.Place, ReactNode> = {
  barrel: <path fill="#8a5a2c" d="M34 14h52c14 30 14 62 0 92H34C20 76 20 44 34 14zM24 40h72M24 80h72M60 14v92M44 14c-6 30-6 62 0 92M76 14c6 30 6 62 0 92" />,
  fridge: <path fill="#e9eef0" d="M28 6h64v106H28zM28 42h64M80 18v14M80 52v22M36 112v5M84 112v5" />,
  loo: <path fill="#3f6d5a" d="M28 6h64v108H28zM38 16h44v36H38zM38 62h44v42H38zM76 58v.500M54 30a5 5 0 1 0 .100 0M50 48c0-14 18-14 18 0" />,
  piano: <path fill="#4b2b1c" d="M12 22h96v50H12zM8 66h104v18H8zM18 84v30M102 84v30M22 66v16M34 66v16M46 66v16M58 66v16M70 66v16M82 66v16M94 66v16M42 34h36v18H42z" />,
  curtain: <path fill="#a81e14" d="M10 10h100M18 10c4 34-2 70-6 104h34c4-34 2-70 2-104zM102 10c-4 34 2 70 6 104H74c-4-34-2-70-2-104zM30 14c2 34-2 66-4 98M90 14c-2 34 2 66 4 98" />,
  bear: <path fill="#6b4a2c" d="M38 26c-10-14 6-22 12-10 6-4 14-4 20 0 6-12 22-4 12 10 4 8 2 18-4 24 16 8 20 30 14 62H28c-6-32-2-54 14-62-6-6-8-16-4-24zM52 32v.500M68 32v.500M54 42q6 6 12 0M22 60l-12-22M98 60l12-22" />,
  fruity: <path fill="#d98a1f" d="M26 8h68v106H26zM34 34h52v24H34zM51 34v24M69 34v24M34 70h52M40 82h14M66 82h14M46 98h28M94 40h12M106 40V24M34 14h52v12H34z" />,
  table: <path fill="#7a4a24" d="M8 40h104v12H8zM18 52l-6 62M102 52l6 62M30 52c4 16 56 16 60 0M44 40V22h12v18M70 40V26h14v14" />,
};
const Thing = ({ place }: { place: find.Place }) => (
  <svg className="doodle thing" viewBox="0 0 120 120" aria-hidden="true">
    <g stroke="#1d1a16" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      {DRAWN[place]}
    </g>
  </svg>
);
