// The six sections of the tutorial (#83). The same six mates are in all of them, so that by the end you know what
// each of them is to you: a team-mate, a liar, somebody you send, somebody you grass on, somebody you drown.
import { Easing, Img, staticFile } from 'remotion';
import { BAZ, between, BLACKLETTER, Box, Bubble, cue, DAVE, GAZ, Goose, INK, Kicker, Mug, PAPER, pop, POSTER, rattle, RED, SHADE, SHAZ, slam, SOFT, STAGE_H, Stamp, TABLE, TEXT, TOM, useTime, YOU, type Mate } from './kit.tsx';

const W = 720;
const COLS = [30, 257, 484];
const seat = (i: number, top: number, row: number) => ({ x: COLS[i % 3]!, y: top + Math.floor(i / 3) * row });
const Title = ({ children, y = 22, size = 50 }: { children: React.ReactNode; y?: number; size?: number }) => (
  <Box x={20} y={y} w={680} style={{ font: `800 ${size}px/1.08 ${TEXT}`, letterSpacing: '-0.02em', textAlign: 'center', textWrap: 'balance' }}>
    {children}
  </Box>
);
const Page = ({ children, shake }: { children: React.ReactNode; shake?: string }) => <div style={{ position: 'absolute', inset: 0, background: PAPER, color: INK, translate: shake }}>{children}</div>;

// ---- 1. You lot

export function Lot() {
  const t = useTime();
  const why = cue('lot.5');
  const you = cue('lot.8') - 0.15;
  const gone = between(t, you, you + 0.3, 0, -760, Easing.in(Easing.cubic));
  return (
    <Page>
      <Title size={46}>The Cabinet: you and your mates, playing an orc each</Title>
      {TABLE.map((m, i) => {
        const { x, y } = seat(i, 142, 274);
        const up = pop(t, you + 0.25 + i * 0.07);
        return (
          <Box key={m.orc} x={x} y={y} style={{ scale: String(up), opacity: up > 0 ? 1 : 0 }}>
            <Mug mate={m} w={206} h={172} />
            <div style={{ width: 206, font: `600 22px/1.05 ${TEXT}`, textAlign: 'center', marginTop: 5 }}>{m.job}</div>
          </Box>
        );
      })}
      <div style={{ position: 'absolute', inset: 0, background: PAPER, translate: `0 ${gone}px`, borderBottom: `6px solid ${INK}`, textAlign: 'center' }}>
        <Box x={30} y={16} w={660} style={{ font: `400 92px/1.1 ${BLACKLETTER}`, borderBottom: `6px double ${INK}` }}>
          The Gutter Herald
        </Box>
        <Box x={20} y={146} w={680} style={{ font: `400 148px/1.08 ${POSTER}`, textTransform: 'uppercase' }}>
          We’ve left the valley
        </Box>
        <Box x={40} y={478} w={640} style={{ borderTop: `3px solid ${INK}`, paddingTop: 12, font: `600 31px/1.2 ${TEXT}`, color: SOFT }}>
          Elves “devastated”. Goblins “hadn’t noticed”. Turnips “stuck at the gate”.
        </Box>
        <Box x={0} y={572} w={W} style={{ ...slam(t, why + 0.05), rotate: '-3deg' }}>
          <Stamp size={76}>Nobody knows why</Stamp>
        </Box>
      </div>
    </Page>
  );
}

// ---- 2. The goose

export function GooseScene() {
  const t = useTime();
  const together = cue('goose.5');
  const but = cue('goose.8');
  const goose = cue('goose.13');
  const wants = cue('goose.14');
  const suspicious = t >= but;
  return (
    <Page>
      <Title size={44} y={30}>
        {suspicious ? 'But one of these might be lying' : 'Most of you are on the same side'}
      </Title>
      {TABLE.map((m, i) => {
        const { x, y } = seat(i, 104, 214);
        // The suspicion goes round the table, and settles on nobody.
        const turn = t >= goose - 0.1 && t < wants + 0.9 && Math.floor((t - goose + 0.1) / 0.17) % 6 === [0, 4, 2, 5, 1, 3][i];
        return (
          <Box key={m.orc} x={x} y={y} style={{ rotate: suspicious ? `${Math.sin(t * 9 + i * 2) * 1.2}deg` : undefined }}>
            <Mug mate={m} w={206} h={164}>
              {turn && (
                <div style={{ position: 'absolute', inset: 0, background: RED, display: 'grid', placeItems: 'center' }}>
                  <Goose w={150} colour={INK} />
                </div>
              )}
              {suspicious && !turn && <div style={{ position: 'absolute', right: 8, top: -6, font: `400 72px/1.2 ${POSTER}`, color: RED, WebkitTextStroke: `2px ${PAPER}` }}>?</div>}
            </Mug>
          </Box>
        );
      })}
      {!suspicious && (
        <Box x={0} y={246} w={W} style={{ textAlign: 'center', ...slam(t, together), rotate: '-6deg' }}>
          <Stamp size={80} colour={INK}>
            You win together
          </Stamp>
        </Box>
      )}
      <Box x={30} y={544} w={322} h={132} style={{ background: INK, color: PAPER, padding: '10px 14px', textAlign: 'center', scale: String(pop(t, but + 0.1)) }}>
        <div style={{ font: `400 38px/1.2 ${POSTER}`, textTransform: 'uppercase' }}>Orcs</div>
        <div style={{ font: `600 27px/1.1 ${TEXT}` }}>want every crisis sorted</div>
      </Box>
      <Box x={368} y={544} w={322} h={132} style={{ background: RED, color: PAPER, padding: '10px 14px', textAlign: 'center', scale: String(pop(t, wants)) }}>
        <div style={{ font: `400 38px/1.2 ${POSTER}`, textTransform: 'uppercase' }}>The goose</div>
        <div style={{ font: `600 27px/1.1 ${TEXT}` }}>wants 2 disasters in 3</div>
      </Box>
    </Page>
  );
}

// ---- 3. The crisis

const ROW: { mate: Mate; x: number; y: number; says: string; bx: number; by: number; at: number }[] = [
  { mate: SHAZ, x: 24, y: 256, says: 'Geese did this!', bx: 14, by: 172, at: 0 },
  { mate: BAZ, x: 260, y: 236, says: 'Who pulled the plug?', bx: 250, by: 126, at: 0.3 },
  { mate: GAZ, x: 496, y: 256, says: 'Sack the moat!', bx: 490, by: 172, at: 0.65 },
  { mate: TOM, x: 60, y: 508, says: 'Can we eat it?', bx: 250, by: 552, at: 1 },
];

export function Crisis() {
  const t = useTime();
  const obviously = cue('say-crisis') + 2.38;
  const argue = cue('crisis.0');
  const whisper = cue('crisis.6') - 0.15;
  const row = t >= argue - 0.1;
  const phone = between(t, whisper, whisper + 0.35, 700, 0, Easing.out(Easing.back(1.1)));
  return (
    <Page shake={rattle(t, cue('say-crisis') + 0.36, 12)}>
      {!row && (
        <div style={{ textAlign: 'center' }}>
          <Box x={0} y={40} w={W}>
            <Kicker>Crisis 1 of 3</Kicker>
          </Box>
          <Box x={20} y={112} w={680} style={{ font: `400 172px/1.05 ${POSTER}`, textTransform: 'uppercase', ...slam(t, cue('say-crisis') + 0.2) }}>
            The moat has left
          </Box>
          <Box x={50} y={500} w={620} style={{ font: `600 36px/1.2 ${TEXT}`, opacity: between(t, obviously - 0.9, obviously - 0.6) }}>
            It left a note: “You’re not the only one who can leave.”
          </Box>
          <Box x={50} y={606} w={620} style={{ font: `italic 400 32px/1.2 ${TEXT}`, color: SOFT, opacity: between(t, obviously - 0.2, obviously + 0.1) }}>
            One of you reads it out loud.
          </Box>
        </div>
      )}
      {row && (
        <>
          <Title size={44} y={18}>
            Then have a proper row about it, out loud, in character
          </Title>
          {ROW.map(({ mate, x, y, says, bx, by, at }, i) => (
            <div key={mate.orc}>
              <Box x={x} y={y} style={{ rotate: `${Math.sin(t * 22 + i * 2) * 2.4}deg` }}>
                <Mug mate={mate} w={196} h={i === 3 ? 120 : 176} />
              </Box>
              <Box x={bx} y={by} w={i === 3 ? 330 : 218} style={{ scale: String(pop(t, argue + at) * (1 + 0.03 * Math.sin(t * 16 + i))) }}>
                <Bubble>{says}</Bubble>
              </Box>
            </div>
          ))}
          <div style={{ position: 'absolute', inset: 0, background: INK, opacity: between(t, whisper, whisper + 0.3, 0, 0.55) }} />
          <Box x={150} y={42} w={420} h={760} style={{ background: PAPER, border: `14px solid ${INK}`, borderRadius: 48, translate: `0 ${phone}px`, padding: '42px 24px', textAlign: 'center' }}>
            <Kicker style={{ fontSize: 32 }}>A word in your ear</Kicker>
            <div style={{ font: `800 54px/1.08 ${TEXT}`, letterSpacing: '-0.02em', marginTop: 34 }}>Blame everything on the elves. Everything.</div>
            <div style={{ font: `600 32px/1.2 ${TEXT}`, color: RED, marginTop: 30 }}>Everyone gets a different one. Don’t show your mates.</div>
          </Box>
        </>
      )}
    </Page>
  );
}

// ---- 4. The Chair

const SENT = [DAVE, GAZ, TOM];

export function Chair() {
  const t = useTime();
  const you = cue('chair.4');
  const picks = cue('chair.6');
  const each = cue('chair.10');
  const helps = cue('chair.13');
  const wrecks = cue('chair.15');
  const one = cue('chair.17');
  const nobody = cue('chair.21');
  const crash = cue('crash');
  const secret = t >= each - 0.1;
  // The gavel goes round until it's you.
  const on = t < you ? [DAVE, GAZ, YOU, BAZ, TOM, SHAZ][Math.floor((t - cue('chair.0')) / 0.13 + 60) % 6] : YOU;
  if (!secret) {
    return (
      <Page>
        <Title size={42} y={34}>
          {t < picks ? 'You take turns being the Chair' : 'The Chair picks a plan and a team'}
        </Title>
        {TABLE.map((m, i) => {
          const { x, y } = seat(i, 126, 272);
          const n = SENT.indexOf(m);
          const sent = n >= 0 && t >= picks + n * 0.3;
          const left = n < 0 && m !== YOU ? between(t, picks + 0.9, picks + 1.2, 1, 0.3) : 1;
          return (
            <Box key={m.orc} x={x} y={y + (sent ? -8 : 0)} style={{ opacity: left }}>
              <Mug mate={m} w={206} h={184} style={{ outline: sent ? `7px solid ${INK}` : undefined }} />
              {on === m && (
                <Box x={-8} y={-22} w={222} style={{ textAlign: 'center', rotate: '-4deg' }}>
                  <Stamp size={44}>The Chair</Stamp>
                </Box>
              )}
              {sent && (
                <Box x={0} y={92} w={206} style={{ textAlign: 'center', ...slam(t, picks + n * 0.3), rotate: '-7deg' }}>
                  <Stamp size={54} colour={INK}>
                    Sent
                  </Stamp>
                </Box>
              )}
            </Box>
          );
        })}
      </Page>
    );
  }
  return (
    <Page shake={rattle(t, crash, 16, 0.8)}>
      <Title size={42} y={30}>
        {t < one - 0.1 ? 'On their own phones, in secret' : 'You’re told how many. Never who'}
      </Title>
      {SENT.map((m, i) => (
        <Box key={m.orc} x={COLS[i]!} y={96}>
          <Mug mate={m} w={206} h={196}>
            {t >= nobody && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', font: `400 170px/1 ${POSTER}`, color: RED, WebkitTextStroke: `4px ${PAPER}`, rotate: `${Math.sin(t * 6 + i * 2) * 8}deg` }}>?</div>}
          </Mug>
        </Box>
      ))}
      {t < one - 0.1
        ? SENT.map((m, i) => (
            <Box key={m.orc} x={COLS[i]!} y={356} w={206} h={300} style={{ border: `10px solid ${INK}`, borderRadius: 28, background: SHADE, padding: 12, scale: String(pop(t, each + i * 0.1)) }}>
              {[
                ['Do your bit', helps],
                ['Wreck it', wrecks],
              ].map(([label, at]) => (
                <div key={label} style={{ height: 116, margin: '8px 0 16px', display: 'grid', placeItems: 'center', textAlign: 'center', border: `4px solid ${INK}`, font: `800 34px/1.05 ${TEXT}`, background: t >= Number(at) && t < Number(at) + 0.95 ? (label === 'Wreck it' ? RED : INK) : PAPER, color: t >= Number(at) && t < Number(at) + 0.95 ? PAPER : INK }}>
                  {label}
                </div>
              ))}
            </Box>
          ))
        : (
            // Never lined up with a face: the whole point is that you can't tell.
            <Box x={0} y={344} w={W} style={{ textAlign: 'center', font: `800 60px/1.1 ${TEXT}`, letterSpacing: '-0.02em', scale: String(pop(t, one)) }}>
              One of them wrecked it.
            </Box>
          )}
      {t >= one - 0.1 && (
        <Box x={0} y={446} w={W} style={{ textAlign: 'center', ...slam(t, cue('chair.19')), rotate: '-4deg', zIndex: 2 }}>
          <Stamp size={110}>Disaster</Stamp>
        </Box>
      )}
      <Box x={20} y={630} w={680} style={{ font: `700 36px/1.1 ${TEXT}`, textAlign: 'center', opacity: between(t, nobody, nobody + 0.25) }}>
        The goose? Or an orc who took a bribe?
      </Box>
    </Page>
  );
}

// ---- 5. The law

export function Law() {
  const t = useTime();
  const law = cue('law.3');
  const catches = cue('law.6') - 0.1;
  const snitch = cue('law.12');
  const who = cue('grizzock-caught-1');
  const up = between(t, catches, catches + 0.3);
  return (
    <Page shake={rattle(t, who + 1.3, 14, 0.9)}>
      <Box x={60 - up * 30} y={34 - up * 10} w={600 + up * 60} style={{ background: '#fbf4e2', border: `6px double ${INK}`, textAlign: 'center', padding: `${28 - up * 14}px 26px`, ...(t < catches ? slam(t, cue('law.0') + 0.05) : {}), rotate: `${-1.5 + up * 1.5}deg` }}>
        <div style={{ font: `400 ${74 - up * 24}px/1 ${BLACKLETTER}` }}>It is the law</div>
        <div style={{ font: `800 ${58 - up * 18}px/1.08 ${TEXT}`, letterSpacing: '-0.02em', marginTop: 14 - up * 8 }}>Anyone who scratches anything must salute the nearest door.</div>
      </Box>
      {t < catches && (
        <Box x={30} y={566} w={660} style={{ font: `700 38px/1.15 ${TEXT}`, textAlign: 'center', opacity: between(t, law, law + 0.3) }}>
          You write them, you vote on them, and you do them for real. All game.
        </Box>
      )}
      {t >= catches && (
        <>
          <Box x={40} y={230} style={{ scale: String(pop(t, catches)), rotate: `${Math.sin(t * (t >= who ? 40 : 18)) * (t >= who ? 4 : 1.5)}deg` }}>
            <Mug mate={BAZ} w={300} h={236} />
          </Box>
          {t < snitch && (
            <Box x={56} y={400} style={{ zIndex: 1, font: `400 44px/1 ${POSTER}`, color: INK, rotate: '-10deg', opacity: Math.sin(t * 24) > -0.3 ? 1 : 0.2, background: PAPER, padding: '4px 10px' }}>
              Scratch scratch
            </Box>
          )}
          <Box x={392} y={230} style={{ scale: String(pop(t, catches + 0.35)) }}>
            <Mug mate={YOU} w={290} h={140} />
            <div style={{ marginTop: 12, background: t >= snitch ? RED : INK, color: PAPER, font: `800 50px/1.7 ${TEXT}`, textAlign: 'center', scale: t >= snitch && t < snitch + 0.2 ? '0.93' : '1' }}>Snitch!</div>
          </Box>
          <Box x={0} y={550} w={W} h={140} style={{ background: INK, color: PAPER, textAlign: 'center', translate: `0 ${between(t, snitch + 0.25, snitch + 0.5, 150, 0)}px`, paddingTop: 12 }}>
            <div style={{ font: `400 58px/1.15 ${POSTER}`, textTransform: 'uppercase' }}>Baz has been caught</div>
            <div style={{ font: `600 32px/1.2 ${TEXT}` }}>Grassed up by you. Every phone says so.</div>
          </Box>
        </>
      )}
    </Page>
  );
}

// ---- 6. The moat

const VOTES: [Mate, number[]][] = [
  [DAVE, [0, 2, 3, 5]],
  [SHAZ, [1]],
  [GAZ, [4]],
];

const Water = ({ t, y, dark }: { t: number; y: number; dark?: boolean }) => (
  <svg width={W} height={STAGE_H} style={{ position: 'absolute', inset: 0 }}>
    <path d={`M0 ${y} ${Array.from({ length: 37 }, (_, i) => `L${i * 20} ${y + Math.sin(i * 0.7 + t * (dark ? 2.2 : 3)) * 9}`).join(' ')} L${W} ${STAGE_H} L0 ${STAGE_H} Z`} fill={dark ? '#2a2b1c' : '#4b4a2b'} />
  </svg>
);

export function Moat() {
  const t = useTime();
  const vote = cue('moat.1');
  const right = cue('moat.7') - 0.1;
  const win = cue('moat.10');
  const wrong = cue('moat.14') - 0.1;
  const splash = cue('splash');
  const honk = cue('krug-float-2') + 1.7;
  if (t < right) {
    return (
      <Page>
        <Title size={54} y={24}>
          Which of your mates is it?
        </Title>
        {TABLE.map((m, i) => {
          const { x, y } = seat(i, 112, 284);
          const votes = VOTES.find(([v]) => v === m)?.[1] ?? [];
          const doomed = m === DAVE && t > right - 0.55;
          return (
            <Box key={m.orc} x={x} y={y} style={{ scale: doomed ? '1.05' : '1' }}>
              <Mug mate={m} w={206} h={190} style={{ outline: doomed ? `10px solid ${RED}` : undefined }}>
                {votes.map((v, n) => (
                  <Box key={v} x={14 + n * 44} y={54} style={{ ...slam(t, vote + 0.1 + v * 0.24), font: `400 110px/1 ${POSTER}`, color: RED, WebkitTextStroke: `3px ${PAPER}`, rotate: `${10 - n * 4}deg` }}>
                    |
                  </Box>
                ))}
              </Mug>
            </Box>
          );
        })}
        <Box x={20} y={640} w={680} style={{ font: `700 34px/1.1 ${TEXT}`, textAlign: 'center', opacity: between(t, vote + 0.9, vote + 1.2) }}>
          Reckon there’s no goose? Vote for nobody.
        </Box>
      </Page>
    );
  }
  if (t < splash) {
    return (
      <Page>
        <Title size={46} y={26}>
          Somebody’s going in the moat
        </Title>
        <Box x={24} y={96} w={328} h={580} style={{ border: `6px solid ${INK}`, textAlign: 'center', padding: '12px 10px', background: SHADE }}>
          <div style={{ font: `800 42px/1.05 ${TEXT}` }}>You throw in the goose</div>
          <Goose w={250} style={{ marginTop: 12, rotate: `${Math.sin(t * 7) * 5}deg` }} />
          <div style={{ ...slam(t, win), marginTop: 6 }}>
            <Stamp size={66} colour={INK}>
              Orcs win
            </Stamp>
          </div>
          <div style={{ font: `600 30px/1.12 ${TEXT}`, marginTop: 14, opacity: between(t, win + 0.2, win + 0.5) }}>however badly it’s gone</div>
        </Box>
        {t >= wrong && (
          <Box x={368} y={96} w={328} h={580} style={{ border: `6px solid ${RED}`, textAlign: 'center', padding: '12px 10px', background: SHADE, scale: String(pop(t, wrong)) }}>
            <div style={{ font: `800 42px/1.05 ${TEXT}` }}>You throw in a mate</div>
            <div style={{ margin: '24px auto 0', width: 218, height: 262, borderRadius: '110px 110px 0 0', border: `6px solid ${INK}`, background: '#cfc5ab', paddingTop: 34 }}>
              <div style={{ font: `400 58px/1 ${BLACKLETTER}` }}>R.I.P.</div>
              <div style={{ font: `400 48px/1.25 ${POSTER}`, textTransform: 'uppercase' }}>Big Tom</div>
              <div style={{ font: `italic 600 27px/1.1 ${TEXT}` }}>Wasn’t a goose. Can’t swim.</div>
            </div>
            <div style={{ font: `700 34px/1.12 ${TEXT}`, marginTop: 22, color: RED, opacity: between(t, cue('moat.19'), cue('moat.19') + 0.3) }}>2 disasters as well? The goose wins</div>
          </Box>
        )}
      </Page>
    );
  }
  // In he goes, under, and up again. Orcs sink.
  const fall = between(t, splash - 0.05, splash + 0.3, -330, 330, Easing.in(Easing.quad));
  const rise = between(t, splash + 0.6, splash + 1.4, 0, 186, Easing.out(Easing.back(1.3)));
  const y = fall - rise + Math.sin(t * 3) * 8;
  return (
    <Page>
      <Water t={t} y={420} />
      <Img src={staticFile('krug.webp')} style={{ position: 'absolute', left: 190, top: y, width: 340, rotate: `${Math.sin(t * 2.4) * 6}deg` }} />
      {t < splash + 0.75 &&
        Array.from({ length: 16 }, (_, i) => {
          const s = t - splash - 0.2;
          return s > 0 && <Box key={i} x={360 + (i - 7.5) * 60 * s * 1.7} y={420 - (620 + ((i * 7) % 11) * 75) * s + 1700 * s * s} w={14 + ((i * 5) % 4) * 7} h={14 + ((i * 5) % 4) * 7} style={{ background: '#4b4a2b', borderRadius: 20 }} />;
        })}
      <Water t={t + 1} y={472} dark />
      <Box x={0} y={26} w={W} style={{ textAlign: 'center', ...slam(t, honk), rotate: '-4deg' }}>
        <Stamp size={96}>Dave’s a goose</Stamp>
      </Box>
      <Box x={40} y={578} w={640} style={{ color: PAPER, font: `800 46px/1.1 ${TEXT}`, textAlign: 'center', opacity: between(t, splash + 1.1, splash + 1.4) }}>
        Orcs sink. Geese float.
      </Box>
    </Page>
  );
}
