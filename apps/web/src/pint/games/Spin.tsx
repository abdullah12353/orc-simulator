import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { spin, type PlayerId } from '@orc/pint';
import { Face } from '../../party/pieces.tsx';
import { buzz } from '../../party/sound.ts';
import { Barry, Boris, Nigel, Rishi } from '../art.tsx';
import { noise } from '../noises.ts';
import { useRoom, useTicking, type RoundOf } from '../room.ts';

// Spin or Sink. A lectern, three bits of paper, and somebody opposite who's just been handed a note about you.

const KIND = ['The truth', 'Spin', 'A whopper'] as const;
const PAYS = [spin.VALUE[0].got, spin.VALUE[1].got, spin.VALUE[2].got] as const;
/** Whoever's pulling a face at the bottom of it, if there's room. */
const GALLERY: Record<spin.StageKind, ReactNode> = { claim: <Rishi />, judge: <Boris />, truth: <Barry mood="shout" />, interview: <Nigel />, uturns: <Barry mood="weepy" /> };
const CUE: Record<spin.StageKind, string> = {
  claim: 'You’re on. Say something.',
  judge: 'Do you believe him?',
  truth: 'It’s all come out',
  interview: 'The Herald: “What was it you said, Minister?”',
  uturns: 'The lunchtime news',
};

export function Spin() {
  const room = useRoom();
  const { view, now, play } = room;
  const { play: v } = view.round as RoundOf<'spin'>;
  useTicking(100);
  const t = now();
  const place = `${v.kind}.${v.q}`;
  const was = useRef(place);
  useEffect(() => {
    if (was.current === place) return;
    was.current = place;
    if (v.kind === 'truth') {
      const caught = v.told.some((x) => x.who === view.me && x.was !== 0 && Object.values(x.calls ?? {}).some(Boolean));
      noise(caught ? 'wrong' : 'ding');
      if (caught) buzz([80, 50, 80]);
    } else noise(v.kind === 'uturns' ? 'whirl' : 'click');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place]);
  const him = (id: PlayerId) => (id === view.me ? 'You' : room.nameOf(id));
  const face = (id: PlayerId) => <Face orc={view.players.find((p) => p.id === id)?.orc ?? ''} />;
  const left = Math.max(0, Math.min(1, (v.ends - Math.max(t, v.began)) / Math.max(1, v.ends - v.began)));
  const waiting = v.waiting.filter((id) => id !== view.me);

  return (
    <div className={`spin on-${v.kind}`} key={place}>
      <i className="burns" style={{ '--left': left } as CSSProperties} />
      <h2 className="spin-cue">{v.kind === 'judge' && v.told.length > 1 ? 'Do you believe them?' : CUE[v.kind]}</h2>

      {v.mine && (
        <>
          <p className="question">
            <small>Everybody wants to know about</small>
            {v.mine.about}
          </p>
          <div className="statements">
            {v.mine.choices.map((c) => (
              <button
                key={c.which}
                type="button"
                className={`statement w${c.which}${v.mine!.said === c.which ? ' on' : ''}`}
                disabled={v.mine!.said !== null}
                onClick={() => {
                  noise('stamp', 0.6);
                  play({ t: 'say', q: v.q, which: c.which });
                }}
              >
                <small>
                  {KIND[c.which]} <b>{PAYS[c.which]}</b>
                </small>
                {c.says}
              </button>
            ))}
          </div>
          <Hang on={v.mine.said !== null} for={waiting.map(room.nameOf)}>
            If they believe you, you get what’s on it. If they don’t, they do.
          </Hang>
        </>
      )}

      {v.kind === 'judge' &&
        v.told.map((x) => (
          <article className="claim" key={x.who}>
            {face(x.who)}
            <div>
              <small>
                {him(x.who)} on {x.about.toLowerCase()}
              </small>
              <q>{x.says}</q>
            </div>
            <p className="leak">
              <b>Leaked to you</b> {x.leak}
            </p>
            <div className="either">
              <button type="button" className={x.mine === false ? 'on' : ''} disabled={x.mine !== null} onClick={() => { noise('click'); play({ t: 'call', q: v.q, on: x.who, liar: false }); }}>
                Fair enough
              </button>
              <button type="button" className={`liar${x.mine === true ? ' on' : ''}`} disabled={x.mine !== null} onClick={() => { noise('stamp'); play({ t: 'call', q: v.q, on: x.who, liar: true }); }}>
                Liar!
              </button>
            </div>
          </article>
        ))}
      {v.kind === 'judge' && <Hang on={v.told.every((x) => x.mine !== null)} for={waiting.map(room.nameOf)}>Call an honest one a liar and it costs you.</Hang>}

      {v.kind === 'truth' &&
        v.told.map((x) => {
          const called = Object.values(x.calls ?? {}).filter(Boolean).length;
          return (
            <article className={`claim out w${x.was}`} key={x.who}>
              {face(x.who)}
              <div>
                <small>{him(x.who)} said</small>
                <q>{x.says}</q>
              </div>
              <strong className="stamped">{KIND[x.was ?? 0]}</strong>
              <p className="leak">
                {x.was === 0
                  ? called > 0
                    ? `Every word of it. ${him(x.who)} got called a liar anyway, and ${x.who === view.me ? 'you get' : 'gets'} 3 for the hurt.`
                    : 'Every word of it. Nobody knows what to do.'
                  : called > 0
                    ? `Caught. What really happened: ${x.truth}`
                    : `And ${x.who === view.me ? 'they' : 'everybody'} believed it. What really happened: ${x.truth}`}
              </p>
            </article>
          );
        })}

      {v.interview && (
        <>
          <p className="question">
            <small>About</small>
            {v.interview.about}
          </p>
          <div className="statements">
            {v.interview.choices.map((c) => (
              <button
                key={c.which}
                type="button"
                className={`statement${v.interview!.answer === c.which ? ' on' : ''}`}
                disabled={v.interview!.answer !== null}
                onClick={() => {
                  noise('click');
                  play({ t: 'answer', which: c.which });
                }}
              >
                {c.says}
              </button>
            ))}
          </div>
          <Hang on={v.interview.answer !== null} for={waiting.map(room.nameOf)}>Pick what you said the first time. Not what’s true.</Hang>
        </>
      )}

      {v.uturns.map((x) => (
        <article className={`claim uturn${x.same ? '' : ' turned'}`} key={x.who}>
          {face(x.who)}
          <div>
            <small>{him(x.who)}</small>
            <q>{x.first}</q>
            {!x.same && <q className="then">{x.then ?? 'No comment. He’s hiding in a fridge.'}</q>}
          </div>
          <strong className="stamped">{x.same ? 'Consistent' : 'U-turn'}</strong>
        </article>
      ))}
      <div className="gallery" aria-hidden="true">
        {GALLERY[v.kind]}
      </div>
    </div>
  );
}

const Hang = ({ on, for: names, children }: { on: boolean; for: string[]; children: string }) => <p className="hang">{on ? (names.length > 0 ? `Waiting for ${names.join(' and ')}…` : 'Hold on…') : children}</p>;
