import type { CSSProperties, ReactNode } from 'react';
import type { milk } from '@orc/pint';

// Everybody and everything that's drawn in A Pint Too Farage: thick ink and flat colour, like a beer mat somebody's
// doodled on. The politicians are cartoons, and nobody could mistake one for a photograph. Barry's drawn here too, because the
// one behind the bar (../barry/pieces.tsx) is made from a photo and can't pull faces.

const INK = '#1d1a16';
const SKIN = '#e6a78c';
const SHAKE = '#f7c6d4';

const Doodle = ({ children, box = '0 0 200 200', label, className = '', style }: { children: ReactNode; box?: string; label?: string; className?: string; style?: CSSProperties }) => (
  <svg className={`doodle ${className}`} viewBox={box} style={style} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
    <g stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" fill="none">
      {children}
    </g>
  </svg>
);

/** What he looks like once it's landed. */
const Dripping = () => (
  <g fill={SHAKE}>
    <path d="M48 62C44 34 72 16 100 18c34-2 58 20 54 48 6 22-2 40-10 40-7 0-6-14-13-14-8 0-4 32-14 32-9 0-6-26-15-26-8 0-6 14-14 14-9 0-5-22-14-22-7 0-6 12-13 12-8 0-14-18-13-40z" />
    <path d="M84 34l22-26" stroke="#c22a1e" strokeWidth="9" />
    <circle cx="66" cy="50" r="7" fill="#c22a1e" />
  </g>
);
type Look = 'up' | 'hit';

/** All teeth, a coat with a velvet collar, and a pint he's not going to finish. */
export const Nigel = ({ look = 'up' }: { look?: Look }) => (
  <Doodle label="Nigel">
    <path fill="#a98a55" d="M12 204c2-34 30-48 62-54h52c32 6 60 20 62 54z" />
    <path fill="#5b3a24" d="M70 150l30 40 30-40 14 5-20 49H76L56 155z" />
    <path fill="#f3efe4" d="M80 150l20 26 20-26z" />
    <path fill="#6d3b9b" d="M93 170h14l6 34H87z" />
    <path fill={SKIN} d="M100 26c36 0 50 26 50 58 0 40-20 74-50 74s-50-34-50-74c0-32 14-58 50-58z" />
    <path fill={SKIN} d="M50 84c-10-4-14 6-12 16s9 14 15 10M150 84c10-4 14 6 12 16s-9 14-15 10" />
    <path fill="#8a7358" d="M49 78c-6-36 18-60 52-58 34-1 54 22 49 56-6-14-14-24-26-29-22 8-44 8-58 2-8 6-14 16-17 29z" />
    <path d="M70 44c16 6 38 4 54-4" strokeWidth="3" />
    {look === 'hit' ? (
      <>
        <path d="M66 88l16 8-16 6M134 88l-16 8 16 6" />
        <ellipse cx="100" cy="134" rx="17" ry="14" fill="#5a120c" />
        <Dripping />
      </>
    ) : (
      <>
        <path d="M62 78q12-9 24-2M114 76q12-7 24 2" />
        <path fill="#fff" d="M64 90q11-9 22 0-11 8-22 0zM114 90q11-9 22 0-11 8-22 0z" strokeWidth="4" />
        <circle cx="76" cy="90" r="3" fill={INK} />
        <circle cx="126" cy="90" r="3" fill={INK} />
        <path fill="#5a120c" d="M58 114c26 10 58 10 84 0-1 21-18 31-42 31s-41-10-42-31z" />
        <path fill="#fff" d="M61 117c25 8 53 8 78 0-3 15-17 23-39 23s-36-8-39-23z" strokeWidth="3" />
        <path d="M65 129c22 6 48 6 70 0M75 121v14M87 123v16M100 124v16M113 123v16M125 121v14" strokeWidth="2.5" />
      </>
    )}
    <path d="M96 94q-8 14 4 15 9 0 7-6M50 114q4 8 9 7M150 114q-4 8-9 7" strokeWidth="4" />
    <g>
      <path fill="#d98a1f" d="M154 146h34l-4 52h-26z" />
      <path fill="#fff6e6" d="M151 147c-3-13 8-17 14-12 5-7 17-6 18 1 8-1 11 7 7 12-12 5-28 5-39-1z" />
    </g>
  </Doodle>
);

/** Mostly hair. */
export const Boris = ({ look = 'up' }: { look?: Look }) => (
  <Doodle label="Boris">
    <path fill="#25324a" d="M8 204c2-36 32-50 66-56h52c34 6 64 20 66 56z" />
    <path fill="#f3efe4" d="M74 148l26 34 26-34 8 8-24 48H90L66 156z" />
    <path fill="#c22a1e" d="M96 176l14-3 14 31h-22z" />
    <path fill="#f0b9a0" d="M100 34c40 0 56 26 56 60 0 38-24 66-56 66s-56-28-56-66c0-34 16-60 56-60z" />
    <path fill="#f3d873" d="M40 92C26 84 34 70 30 58c10 2 6-12 14-22 2 6 8-14 22-20-2 8 12-10 28-8-2 5 14-6 28 0 0 4 16 0 22 14 10-2 8 12 16 18-6 4 10 14 2 26 6 8-2 20-4 28-8-10-10-26-18-32-8 4-14-2-20 4-10-6-18 4-26-2-10 6-16-2-24 8-10 0-10 12-14 14-2 4-8 0-8 6 0 0-4 0-8 0z" />
    <path d="M58 26c10 14 26 18 40 14M112 18c8 10 20 14 32 12M52 48c12 2 20-2 26-8" strokeWidth="3" />
    {look === 'hit' ? (
      <>
        <path d="M66 98l15 7-15 6M134 98l-15 7 15 6" />
        <path fill="#5a120c" d="M80 134q20-12 40 0-20 20-40 0z" />
        <Dripping />
      </>
    ) : (
      <>
        <path d="M62 88q12-3 24 5M138 86q-12-6-24 3" />
        <ellipse cx="76" cy="102" rx="6" ry="7" fill="#fff" strokeWidth="4" />
        <ellipse cx="124" cy="102" rx="6" ry="7" fill="#fff" strokeWidth="4" />
        <circle cx="78" cy="103" r="2.500" fill={INK} strokeWidth="3" />
        <circle cx="122" cy="103" r="2.500" fill={INK} strokeWidth="3" />
        <path fill="#5a120c" d="M82 134q22 5 38-5 0 15-16 17-16 1-22-12z" />
      </>
    )}
    <path d="M94 104q-8 16 6 17 10 0 7-7M56 130q2 18 16 24M144 130q-2 18-16 24M84 156q16 7 32 0" strokeWidth="4" />
    <g fill="#e98f7b" stroke="none" opacity=".6">
      <circle cx="62" cy="122" r="9" />
      <circle cx="138" cy="122" r="9" />
    </g>
  </Doodle>
);

/** Very neat, very keen, and it's always raining on him. */
export const Rishi = ({ look = 'up', brolly = false }: { look?: Look; brolly?: boolean }) => (
  <Doodle label={brolly ? 'Rishi, behind his umbrella' : 'Rishi'}>
    <path fill="#2b2f45" d="M36 204c0-32 20-46 46-50h36c26 4 46 18 46 50z" />
    <path fill="#f6f3ea" d="M80 152l20 24 20-24 7 7-19 45H92l-19-45z" />
    <path fill="#3b6fb0" d="M96 172h8l5 32H91z" strokeWidth="4" />
    <path fill="#c08a63" d="M100 40c30 0 42 22 42 52 0 38-16 66-42 66S58 130 58 92c0-30 12-52 42-52z" />
    <path fill="#c08a63" d="M58 92c-14-10-20 2-17 14s12 17 19 12M142 92c14-10 20 2 17 14s-12 17-19 12" />
    <path fill="#22201f" d="M56 90c-8-34 12-62 46-60 26-4 48 14 43 58-4-12-8-20-16-26-16 4-38 2-52-8-10 8-18 20-21 36z" />
    <path d="M78 52c14-14 34-18 52-10" stroke="#5a5450" strokeWidth="3" />
    {look === 'hit' ? (
      <>
        <path d="M70 92l13 7-13 6M130 92l-13 7 13 6" />
        <ellipse cx="100" cy="136" rx="12" ry="10" fill="#5a120c" />
        <Dripping />
      </>
    ) : (
      <>
        <path d="M68 82q10-8 20-2M112 80q10-6 20 2" strokeWidth="6" />
        <ellipse cx="79" cy="96" rx="8" ry="9" fill="#fff" strokeWidth="4" />
        <ellipse cx="121" cy="96" rx="8" ry="9" fill="#fff" strokeWidth="4" />
        <circle cx="79" cy="97" r="3" fill={INK} strokeWidth="3" />
        <circle cx="121" cy="97" r="3" fill={INK} strokeWidth="3" />
        <path fill="#fff" d="M74 126q26 10 52 0-6 20-26 20t-26-20z" />
        <path d="M88 131v11M100 132v13M112 131v11" strokeWidth="2.500" />
      </>
    )}
    <path d="M97 98q-7 15 3 16 8 0 6-6" strokeWidth="4" />
    <g className={`brolly${brolly ? ' up' : ''}`}>
      <path d="M100 20v164q0 14 12 14t12-12" strokeWidth="6" />
      <path fill="#3b6fb0" d="M4 120C4 58 48 22 100 22s96 36 96 98c-10-12-22-12-32 0-10-12-22-12-32 0-10-14-22-14-32 0-10-14-22-14-32 0-10-12-22-12-32 0-10-12-22-12-32 0z" />
      <path d="M100 22C80 48 70 80 68 120M100 22c20 26 30 58 32 98M100 22v98" strokeWidth="3.500" />
      <path d="M30 30l-7 16M168 24l-7 16M60 4l-6 14M140 2l-6 14" stroke="#9fc4e8" strokeWidth="6" />
    </g>
  </Doodle>
);

export type Mood = 'proud' | 'shout' | 'panic' | 'smug' | 'soaked' | 'weepy';
/** Sixty-three. Means every word of it. */
export const Barry = ({ mood = 'proud', label = 'Barry' }: { mood?: Mood; label?: string }) => (
  <Doodle label={label} className={`barry-is ${mood}`}>
    <path fill="#efe2bd" d="M4 204c2-34 30-50 66-56h60c36 6 64 22 66 56z" />
    <path d="M70 148l30 24 30-24M100 172v30" strokeWidth="4" />
    <path fill={SKIN} d="M100 18c40 0 58 32 58 70 4 44-20 76-58 76s-62-32-58-76c0-38 18-70 58-70z" />
    <path fill={SKIN} d="M42 86c-10-6-16 2-14 14s10 18 17 13M158 86c10-6 16 2 14 14s-10 18-17 13" />
    <path fill="#8d877a" d="M43 82c-6-44 22-68 57-68s63 24 57 68c-8-26-26-42-57-42S51 56 43 82z" />
    <g fill="#d9614f" stroke="none" opacity=".55">
      <circle cx="64" cy="112" r="14" />
      <circle cx="136" cy="112" r="14" />
    </g>
    <path fill="#dc8e75" d="M92 88c-10 20-10 28 8 28s18-8 8-28" strokeWidth="4" />
    <path d="M62 148q38 22 76 0" strokeWidth="4" />
    {mood === 'proud' && <path d="M60 88q12-9 25 1M115 89q13-10 25-1M56 74l26-3M118 71l26 3M70 130q30 13 60 0M66 126l6 6M134 126l-6 6" />}
    {mood === 'smug' && <path d="M60 90h25M115 90q13-10 25-1M58 78h26M116 64q16-6 28 4M76 132q32 8 54-6" />}
    {mood === 'shout' && (
      <>
        <path d="M58 90l26-4M142 90l-26-4M56 72l30 9M144 72l-30 9" />
        <path fill="#5a120c" d="M66 126q34-12 68 0 2 36-34 36t-34-36z" />
        <path fill="#fff" d="M74 126q26-8 52 0l-2 8q-24-5-48 0z" strokeWidth="3" />
        <path fill="#d9614f" d="M84 154q16-12 32 0-16 9-32 0z" stroke="none" />
      </>
    )}
    {(mood === 'panic' || mood === 'soaked') && (
      <>
        <circle cx="74" cy="88" r="15" fill="#fff" />
        <circle cx="126" cy="88" r="15" fill="#fff" />
        <circle cx="74" cy="88" r="3" fill={INK} />
        <circle cx="126" cy="88" r="3" fill={INK} />
        <path d="M56 62l24-8M144 62l-24-8" />
        <path fill="#5a120c" d="M70 134q8-9 15 0t15 0 15 0 15 0q-2 16-30 16t-30-16z" />
        <g fill="#9fd0ea" strokeWidth="3">
          <path d="M36 40q-9 14 0 16 9-2 0-16zM166 52q-9 14 0 16 9-2 0-16zM24 72q-7 11 0 13 7-2 0-13z" />
        </g>
      </>
    )}
    {mood === 'weepy' && (
      <>
        <path d="M60 90q12 9 25 0M115 90q12 9 25 0M56 72l26 8M144 72l-26 8M74 138q26-14 52 0" />
        <path fill="#9fd0ea" d="M70 98q-9 16 0 18 9-2 0-18zM130 98q-9 16 0 18 9-2 0-18z" strokeWidth="3" />
      </>
    )}
    {mood === 'soaked' && <Dripping />}
  </Doodle>
);

/** She's never seen. It's a shape, a net curtain and a handbag, and that's enough. */
export const SusansShadow = () => (
  <Doodle label="Somebody at the window">
    <g fill="#15110e" stroke="none">
      <path d="M100 26c28 0 40 18 40 42 0 12-3 20-8 27 6 9 4 15-3 17-4 14-14 22-29 22s-25-8-29-22c-7-2-9-8-3-17-5-7-8-15-8-27 0-24 12-42 40-42z" />
      <path d="M22 204c2-42 34-60 60-66h36c26 6 58 24 60 66z" />
      <path d="M136 156h44v40h-44z" />
    </g>
    <path d="M144 158c0-22 28-22 28 0" stroke="#15110e" strokeWidth="6" />
  </Doodle>
);

export const Goose = ({ turnip = true }: { turnip?: boolean }) => (
  <Doodle box="0 0 220 200" label="A goose">
    <path fill="#fbf7ec" d="M30 54C22 24 60 12 74 34c8 14-2 34 4 48 26-22 66-22 104-6 10-2 18-8 24-16 2 40-18 78-62 82-40 6-86-4-86-46 0-18 6-26 2-38-8 4-20 2-30-4z" />
    <path fill="#f09a2b" d="M34 38L4 50l30 8zM98 142l-6 34-18 8h34l6-40M134 142l-2 34-18 8h34l4-44" />
    <path d="M96 100c24 22 54 20 78-6M110 90c16 12 34 12 50-2" strokeWidth="4" />
    <circle cx="50" cy="36" r="4" fill={INK} />
    <path d="M38 24l18 5" />
    {turnip && (
      <g>
        <path fill="#f3efe4" d="M2 60c-12 14 0 34 14 40 14-6 24-26 12-40-6-7-20-7-26 0z" />
        <path fill="#9b4f8f" d="M0 66c2-14 28-14 30 0-8 5-22 5-30 0z" />
        <path stroke="#4c8a3a" d="M15 54c-3-10-10-12-14-10M15 54c2-10 9-13 14-10" />
      </g>
    )}
  </Doodle>
);

export const Milkshake = ({ colour = SHAKE }: { colour?: string }) => (
  <Doodle box="0 0 90 130">
    <path d="M52 34L66 4h16" stroke="#c22a1e" strokeWidth="7" />
    <path fill={colour} d="M12 40C10 18 28 26 32 18c8-10 24-6 28 4 12-4 22 6 18 18z" />
    <path fill={colour} d="M10 40h70l-10 84H20z" />
    <path fill="#fff" opacity=".55" stroke="none" d="M20 48h9l5 68h-7z" />
    <circle cx="36" cy="16" r="6" fill="#c22a1e" strokeWidth="3" />
  </Doodle>
);
/** Somebody's milkshake, after. */
export const Splat = ({ colour = SHAKE, turn = 0 }: { colour?: string; turn?: number }) => (
  <Doodle box="0 0 200 200" style={{ rotate: `${turn}deg` }}>
    <path fill={colour} d="M100 34c12-26 30-22 26 0 26-20 44-6 24 16 30-2 32 20 6 26 26 14 14 34-10 22 12 28-8 36-20 12-2 32-26 30-26 4-16 24-38 12-24-12-28 12-40-10-14-22-30-2-28-28-2-28-24-14-26-36 2-24C28 34 46 20 66 44c-2-26 26-34 34-10z" />
    <g fill={colour}>
      <circle cx="26" cy="26" r="9" />
      <circle cx="180" cy="150" r="11" />
      <circle cx="30" cy="172" r="7" />
      <circle cx="176" cy="30" r="6" />
    </g>
  </Doodle>
);

export const Lettuce = ({ droop }: { droop: boolean }) => (
  <Doodle label={droop ? 'The lettuce is drooping' : 'The lettuce is fine'} className={`lettuce${droop ? ' droops' : ''}`}>
    <path fill="#a86a3c" d="M52 150h96l-10 46H62z" />
    <g className="leaves">
      <path fill="#7db84a" d="M100 154C40 168 14 118 40 96 18 66 50 34 76 48 82 14 126 14 128 46c32-12 54 20 34 48 26 26-2 72-62 60z" />
      <path fill="#a9d56b" d="M100 150c-30 0-44-30-26-48-8-22 12-38 28-28 18-10 36 8 26 28 16 20 2 48-28 48z" />
      <path d="M100 148V86M100 118l-18-14M100 112l18-16" stroke="#5a8a30" strokeWidth="4" />
      {droop ? <path d="M78 112l12 8-12 6M124 112l-12 8 12 6M88 140q12-9 24 0" strokeWidth="4" /> : <path d="M82 116v7M118 116v7M86 132q14 11 28 0" strokeWidth="5" />}
    </g>
  </Doodle>
);

export const SausageRoll = ({ gone = false }: { gone?: boolean }) =>
  gone ? (
    <Doodle box="0 0 260 150" label="Crumbs">
      <g fill="#d99a4a" strokeWidth="4">
        <path d="M60 104l16-9 8 13-14 9zM112 92l20-4 5 15-18 7zM168 106l15-7 9 11-14 10zM92 122l12-4 4 9-11 4zM142 124l13-2 2 9-12 3zM204 124l10-4 5 8-10 4zM40 126l9-3 4 7-9 4z" />
      </g>
      <path d="M100 40q-8 14 4 24M130 26q-9 16 4 30M160 40q-8 14 4 24" stroke="#8d877a" />
    </Doodle>
  ) : (
    <Doodle box="0 0 260 150" label="A sausage roll">
      <path fill="#d99a4a" d="M34 60C36 32 70 26 92 28l100-4c26 0 44 16 44 44v22c0 26-18 40-44 40L76 134c-26 0-42-14-42-38z" />
      <path fill="#c4574e" d="M34 80c0-30 38-30 38 0v24c0 26-38 26-38 0z" />
      <path fill="#e8b468" stroke="none" d="M88 40l100-5c14 0 28 6 32 14L88 56z" />
      <path d="M104 32l-14 30M138 30l-14 32M172 28l-14 32M206 34l-14 30M46 84q7-7 14 0M46 98q7 7 14 0" strokeWidth="4" />
    </Doodle>
  );

/** Whose stool it is. */
export const Stool = () => (
  <Doodle box="0 0 140 170" label="The bar stool">
    <path d="M44 48L22 160M96 48l22 112M56 48l-8 112M84 48l8 112M34 108h72" strokeWidth="9" stroke="#5b3a24" />
    <ellipse cx="70" cy="36" rx="58" ry="20" fill="#a81e14" />
    <path fill="#a81e14" d="M12 36v14c0 24 116 24 116 0V36" />
    <ellipse cx="70" cy="34" rx="58" ry="19" fill="#c8372b" />
  </Doodle>
);

const HULL = { red: '#b8332a', blue: '#2f5f9e', green: '#3f7d46' } as const;
const CARGO: Record<string, ReactNode> = {
  cheese: <path fill="#f0c33c" d="M76 92l58-34 32 34v26H76zM76 92h90M100 106a6 6 0 1 0 1 0M136 108a7 7 0 1 0 1 0M126 78a5 5 0 1 0 1 0" />,
  sausages: <path fill="#c4574e" d="M72 100c-10-22 12-30 22-14l6 10c10 16-16 26-28 4zM106 100c-10-22 12-30 22-14l6 10c10 16-16 26-28 4zM140 100c-10-22 12-30 22-14l6 10c10 16-16 26-28 4zM88 82q12-12 26-2M122 82q12-12 26-2" />,
  wine: <path fill="#6d1f3f" d="M88 118V84c0-8 7-9 7-18V50h14v16c0 9 7 10 7 18v34zM124 118V84c0-8 7-9 7-18V50h14v16c0 9 7 10 7 18v34z" />,
  fish: <path fill="#8fb7c9" d="M70 90c20-30 58-30 76-6l24-18v48l-24-18c-18 24-56 24-76-6zM92 84v.500M108 70c8 12 8 28 0 40" />,
  flamingo: <path fill="#f08aa6" d="M92 112c-20-30 12-42 34-34 8-10 2-26-8-24-10 1-9 14-18 12-4-22 38-34 40-2 2 18-8 20-2 32 6 14-26 26-46 16zM112 113v8M126 111v9" />,
  goose: <path fill="#fbf7ec" d="M84 62c-4-18 20-22 24-6 2 10-4 18 0 26 16-10 38-8 54-2-2 26-18 38-42 36-26 0-42-12-32-36 2-8 2-12 0-16l-16 4zM94 58v.500" />,
  pie: <path fill="#d99a4a" d="M66 88c4-32 106-32 110 0l-12 30H78zM60 88h122M104 76l6-12M122 74v-12M140 76l-6-12" />,
};
/** What's come in on the tide. */
export function BoatFor({ cargo, hull, form, whose }: { cargo: string; hull: keyof typeof HULL; form: boolean; whose?: 'barry' | 'bote' }) {
  if (whose)
    return (
      <Doodle box="0 0 240 190" label={whose === 'barry' ? 'Barry’s boat' : 'Something that says it’s Barry’s boat'}>
        <path fill={whose === 'barry' ? '#efe2bd' : '#6b7a3a'} d="M120 122V20l64 84h-64" />
        <path d="M120 12v112" strokeWidth="8" />
        {whose === 'barry' ? <path fill="#c22a1e" stroke="none" d="M126 72h30l8 10h-38zM126 90h48l7 10h-55z" /> : <path d="M134 82l12 14M146 82l-12 14" strokeWidth="6" />}
        <path fill={whose === 'barry' ? '#2f5f9e' : '#7a5a35'} d="M16 122h208l-26 50H48z" />
        <text x="120" y="156" textAnchor="middle" fontFamily="Anton, sans-serif" fontSize={whose === 'barry' ? 24 : 26} fill="#fff6e6" stroke="none" {...(whose === 'bote' ? { transform: 'rotate(-4 120 150)' } : {})}>
          {whose === 'barry' ? 'SOVEREIGN TEA' : 'BARRYS BOTE'}
        </text>
        <path d="M0 176q15-12 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0" stroke="#3f7fa0" strokeWidth="7" />
      </Doodle>
    );
  return (
    <Doodle box="0 0 240 190" label={`A ${hull} boat full of ${cargo}, with ${form ? 'a form' : 'no form'}`}>
      {CARGO[cargo]}
      <path fill={HULL[hull]} d="M20 118h200l-28 54H50z" />
      <path d="M36 136h168" stroke="#fff6e6" strokeWidth="6" />
      <path d="M0 176q15-12 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0" stroke="#3f7fa0" strokeWidth="7" />
      {form ? (
        <g>
          <path fill="#fffdf4" d="M186 40h42v58h-42z" transform="rotate(7 207 69)" />
          <path d="M195 56h24M194 68h24M193 80h12" strokeWidth="3.500" />
          <circle cx="218" cy="86" r="6" fill="#c22a1e" strokeWidth="3" />
        </g>
      ) : (
        <g opacity=".85">
          <path d="M186 40h42v58h-42z" strokeWidth="4" strokeDasharray="7 9" transform="rotate(7 207 69)" />
          <path d="M194 56l26 28M220 56l-26 28" stroke="#c22a1e" strokeWidth="6" />
        </g>
      )}
    </Doodle>
  );
}

/** Whoever's popped up. */
export function Popped({ face, shut, hit }: { face: milk.Face; shut: boolean; hit: boolean }) {
  const look = hit ? 'hit' : 'up';
  switch (face) {
    case 'nigel':
      return <Nigel look={look} />;
    case 'boris':
      return <Boris look={look} />;
    case 'rishi':
      return <Rishi look={look} brolly={shut} />;
    case 'barry':
      return <Barry mood={hit ? 'soaked' : 'proud'} />;
    case 'susan':
      return <SusansShadow />;
    default:
      return <Goose />;
  }
}
