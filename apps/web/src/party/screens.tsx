import { useEffect, type CSSProperties } from 'react';
import { END_MS, MAX_PLAYERS, MIN_PLAYERS, orcName, type Action, type PlayerId, type View } from '@orc/party';
import { listed, Mug, Scraps, useMood } from './pieces.tsx';
import { buzz, playClip } from './sound.ts';
import { Again, Clock, isAloud, Lobby, nameOf, Next, orcOf, times, useClips, usePassed } from './table.tsx';

// Moat Means Moat (#83, #104). There are only three things to look at: the crisis, the moat, and who won.

interface Props {
  view: View;
  /** What to add to one of the room's times to get this phone's. */
  skew: number;
  act: (action: Action) => void;
}

export function Screen(props: Props) {
  const { view } = props;
  switch (view.phase) {
    case 'lobby':
      return (
        <Lobby
          view={view}
          act={props.act}
          path="party"
          title={<h1 className="nameplate-title">Moat Means Moat</h1>}
          invite={{ title: 'Moat Means Moat', text: 'Don’t be the odd one out. There’s a moat.' }}
          how={<HowTo />}
          least={MIN_PLAYERS}
          most={MAX_PLAYERS}
        />
      );
    case 'crisis':
      return view.seats.includes(view.me) ? <Crisis key={view.at} {...props} /> : <Watching />;
    case 'moat':
      return <Moat key={view.at} {...props} />;
    case 'end':
      return <End key={view.at} {...props} />;
  }
}

export const HowTo = () => (
  <div className="one-thing">
    <strong>Don’t be the odd one out</strong>
    <span>Or you’re in the moat</span>
  </div>
);
const Watching = () => (
  <>
    <HowTo />
    <p className="standfirst">They’ve started this one without you. You’re in the next.</p>
  </>
);

function Crisis({ view, skew, act }: Props) {
  const { swapping, picked } = view;
  useMood(swapping ? 'red' : 'paper');
  const aloud = isAloud(view);
  useClips(view.movedAt + skew, aloud ? [{ clip: ['say-crisis', 'say-crisis-2', 'say-crisis-3', 'say-crisis-4'][(view.round + view.game) % 4]!, after: 300 }] : []);
  useEffect(() => {
    if (!swapping) return;
    void playClip('horn', { loud: aloud ? 0.8 : 0 });
    buzz([80, 60, 80]);
  }, [swapping, aloud]);
  const c = view.crisis!;
  const slow = view.seats.filter((id) => !view.done.includes(id) && !view.players.find((p) => p.id === id)?.away);
  return (
    <>
      <header className="which-one">
        <b>
          Crisis {view.round} of {view.rounds}
        </b>
        <Clock view={view} skew={skew} beeps />
      </header>
      <h1 className="headline">{c.headline}</h1>
      <p className="standfirst">{c.line}</p>
      <div className="plans" role="group" aria-label="What are we going to do?">
        {c.plans.map((plan, i) => (
          <button
            key={plan.label}
            type="button"
            className={`plan${picked === i ? ' on' : ''}`}
            aria-pressed={picked === i}
            onClick={() => {
              buzz(25);
              void playClip('../pint/click', { loud: 0.6 });
              act({ t: 'pick', at: view.at, plan: i as 0 | 1 });
            }}
          >
            {plan.label}
          </button>
        ))}
      </div>
      <p className="mind" role="status" key={swapping ? 'swap' : 'pick'}>
        {swapping ? (
          <strong>Last chance to swap!</strong>
        ) : picked === null ? (
          <>
            <strong>Tap what the others’ll tap</strong>
            <span>You can tell them what you’re picking. You can lie.</span>
          </>
        ) : (
          <>
            <strong>Waiting for {slow.length > 2 ? `${slow.length} of them` : listed(slow.map((id) => nameOf(view, id)))}</strong>
            <span>You can still change your mind.</span>
          </>
        )}
      </p>
    </>
  );
}

/** "Into the moat… goes…" */
const LEAD_MS = 2_500;
function Moat({ view, skew, act }: Props) {
  useMood('ink');
  const { plan, wet, dry, asleep } = view.result!;
  const from = view.movedAt + skew;
  const gap = wet.length <= 3 ? 1_900 : 650;
  const goes = wet.map((_, i) => LEAD_MS + i * gap);
  const told = (wet.length === 0 ? 700 : goes.at(-1)! + 1_700) as number;
  const passed = usePassed([...goes.map((ms) => from + ms + 800), from + told]);
  const inIt = Math.min(passed, wet.length);
  const over = passed > wet.length;
  const last = wet.at(-1);
  useClips(
    from,
    isAloud(view)
      ? wet.length === 0
        ? [{ clip: ['say-nobody', 'say-nobody-2'][view.round % 2]!, after: 300 }, { clip: 'cheer', after: 1_600, loud: 0.6 }]
        : [
            { clip: ['say-moat', 'say-moat-2'][view.round % 2]!, after: 200 },
            ...wet.flatMap((id, i) => [
              { clip: `${orcOf(view, id)}-name`, or: 'growl', after: goes[i]!, loud: gap < 1_000 ? 0.7 : 1 },
              { clip: 'splash', after: goes[i]! + 900 },
            ]),
            { clip: `${orcOf(view, last)}-caught-${(view.round % 2) * 2 + 1}`, or: 'growl', after: told + 400 },
          ]
      : [],
  );
  const mine = wet.includes(view.me);
  useEffect(() => {
    if (mine && inIt > wet.indexOf(view.me)) buzz([200, 80, 300]);
  }, [mine, inIt, wet, view.me]);
  const c = view.crisis!;
  const who = (ids: readonly PlayerId[]) => listed(ids.map((id) => (id === view.me ? 'you' : nameOf(view, id))));
  const title = wet.length === 0 ? 'Nobody’s wet' : !over ? 'Into the moat goes…' : dry.length === 0 ? 'Everybody’s in the moat' : mine ? 'You’re in the moat' : wet.length > 2 ? `${wet.length} of them in the moat` : `${who(wet)} ${wet.length > 1 ? 'are' : 'is'} in the moat`;
  return (
    <>
      <h1 className="in-the-moat" role="status">
        {title}
      </h1>
      <div className={`moat-scene${view.seats.length > 5 ? ' full' : ''}`} style={{ '--n': view.seats.length > 5 ? 4 : Math.max(3, view.seats.length) } as CSSProperties}>
        <ol>
          {view.seats.map((id) => {
            const i = wet.indexOf(id);
            return (
              <li key={id} className={i < 0 ? (over ? 'smug' : '') : i < inIt ? 'wet' : i === inIt && !over ? 'next' : ''}>
                <Mug view={view} id={id} />
              </li>
            );
          })}
        </ol>
        <i className="deep" aria-hidden="true" />
      </div>
      {over && (
        <section className="so" aria-label="What came of it">
          {plan === null ? (
            <p>{asleep.length === view.seats.length ? 'Nobody touched anything, so nothing got done, and it was still a disaster.' : 'Half of you said one thing and half of you said the other. So nothing got done, and it’s nobody’s fault but yours.'}</p>
          ) : (
            <>
              <h2>{c.plans[plan].label}</h2>
              <p>{c.plans[plan].so}</p>
            </>
          )}
          {asleep.length > 0 && plan !== null && <p className="quiet">{who(asleep)} never tapped anything. The moat isn’t interested in excuses.</p>}
        </section>
      )}
      {over && (
        <Next view={view} act={act} ready={view.ready}>
          {view.round === view.rounds ? 'Who’s won, then?' : 'Next crisis'}
        </Next>
      )}
    </>
  );
}

function End({ view, skew, act }: Props) {
  useMood('paper');
  const won = view.champions;
  const mine = won.includes(view.me);
  useClips(view.movedAt + skew, isAloud(view) ? [{ clip: ['say-paper', 'say-paper-2'][view.game % 2]!, after: 300 }, { clip: 'cheer', after: 3_000, loud: 0.6 }] : []);
  const table = [...view.players].sort((a, b) => b.turnips - a.turnips || a.dips - b.dips);
  const wettest = [...view.players].sort((a, b) => b.dips - a.dips)[0]!;
  const them = listed(won.map((id) => nameOf(view, id)));
  return (
    <>
      {mine && <Scraps />}
      <p className="nameplate-title small-herald">The Gutter Herald</p>
      <h1 className="headline">{won.length === 0 ? 'Whole Cabinet found in moat' : won.length === 1 ? `${them} is Prime Minister until somebody notices` : `${them} ${won.length === 2 ? 'both' : 'all'} say they’re Prime Minister`}</h1>
      <p className="standfirst">
        {wettest.dips === 0
          ? 'In a dark day for the moat, nobody went in it once. It’s asked for a transfer.'
          : `${wettest.name}, playing ${orcName(wettest.orc)}, went in the moat ${times(wettest.dips)}. The moat’s asked not to be put next to him again.`}
      </p>
      <ol className="final-table">
        {table.map((p) => (
          <li key={p.id} className={p.id === view.me ? 'me' : ''}>
            <Mug view={view} id={p.id} />
            <p>
              <b>
                {p.turnips} {p.turnips === 1 ? 'turnip' : 'turnips'}
              </b>
              <span>{p.dips === 0 ? 'Bone dry' : `In the moat ${times(p.dips)}`}</span>
              {p.wins > 0 && <small>{p.wins === 1 ? 'Won a game' : `Won ${p.wins} games`}</small>}
            </p>
          </li>
        ))}
      </ol>
      <Again view={view} skew={skew} after={END_MS} act={act} />
    </>
  );
}
