// Every stop of Barry's day, a picture each. He says one thing and the picture says another, which is the whole joke.
import { Fragment, useContext, type ReactNode } from 'react';
import {
  After, BLACKLETTER, Box, BRASS, BRASS_DARK, Burst, Drawn, Fist, FromBehind, GoldFrame, GREEN, H, HisPint, INK, Nearer, Notebook, NowContext, Orc, Palm, PAPER, Photo, Plaque, Point, POSTER, RED, Stamp, TEXT, W, Words, type Lad,
} from './kit.tsx';
import {
  Boot, Bottle, CarFront, Carpet, Christmases, Coat, Cone, Door, Drape, Goat, GoatFace, Handset, Night, Pegs, Pie, Pint, Pub, Settle, Shoe, Table, Tabletop, Wall, Web,
} from './pub.tsx';

// ---- opening

function Poster() {
  return (
    <>
      <Drawn>
        <rect width={W} height={H} fill="#2b1a15" />
        {Array.from({ length: 19 }, (_, row) =>
          Array.from({ length: 9 }, (_, i) => (
            <rect key={`${row}.${i}`} x={i * 92 - (row % 2) * 46 - 20} y={row * 41 - 6} width="86" height="35" rx="3" fill={['#7c4031', '#6b3529', '#874a38', '#73392c', '#5f2f25'][(row * 7 + i * 13) % 5]} />
          )),
        )}
        <defs>
          <radialGradient id="street" gradientUnits="userSpaceOnUse" cx="360" cy="330" r="560">
            <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.35" />
            <stop offset="0.5" stopColor="#1a0f1e" stopOpacity="0.15" />
            <stop offset="1" stopColor="#0c0812" stopOpacity="0.8" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="url(#street)" />
      </Drawn>
      <Box x={128} y={158} w={464} h={640} style={{ rotate: '-1.6deg', background: '#f6efdc', border: `4px solid ${INK}`, boxShadow: '0 14px 26px #000a', textAlign: 'center', color: INK }}>
        <div style={{ font: `400 110px/118px ${POSTER}`, letterSpacing: '0.02em', color: RED }}>MISSING</div>
        <Photo w={264} style={{ margin: '0 auto', outline: `4px solid ${INK}` }} />
        <div style={{ font: `400 50px/68px ${POSTER}`, textTransform: 'uppercase' }}>Barry, 63</div>
        {/* Nobody's taken one. */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9, 1fr)', borderTop: `3px dashed ${INK}` }}>
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} style={{ height: 170, borderRight: i < 8 ? `3px dashed ${INK}` : 0, writingMode: 'vertical-rl', font: `700 20px/49px ${TEXT}`, textAlign: 'left', paddingTop: 5 }}>
              Ring Susan
            </div>
          ))}
        </div>
      </Box>
      <Box x={106} y={142} w={86} h={32} style={{ rotate: '-38deg', background: '#e9dba6d9', border: `2px solid ${INK}55` }} />
      <Box x={530} y={130} w={86} h={32} style={{ rotate: '36deg', background: '#e9dba6d9', border: `2px solid ${INK}55` }} />
      <Words y={16} />
    </>
  );
}

const Shelf = ({ y, gap }: { y: number; gap: [number, number] }) => (
  <>
    <path fill="#5b3a22" stroke={INK} strokeWidth="5" d={`M-10 ${y}h740v22h-740z`} />
    {(
      [
        [14, 118, '#486b3a'],
        [66, 96, '#7a4a1f'],
        [112, 128, '#9c2f26'],
        [170, 104, '#b07a22'],
        [470, 112, '#9c2f26'],
        [520, 122, '#7a4a1f'],
        [570, 98, '#2f5d74'],
        [614, 132, '#486b3a'],
        [668, 108, '#b07a22'],
      ] as const
    )
      .filter(([x]) => x < gap[0] || x > gap[1])
      .map(([x, h, fill]) => (
        <Bottle key={x} x={x} y={y - 1} h={h} fill={fill} />
      ))}
  </>
);

function Stool() {
  return (
    <>
      <Wall lamp={[600, 120]} />
      <Drawn>
        <Shelf y={372} gap={[160, 500]} />
        <Table y={588} h={44} />
        <Christmases x={360} y={268} />
        <g transform="translate(105 152) scale(2.550)">
          <FromBehind />
        </g>
        <Web x={206} y={404} r={210} from={118} to={196} />
        <Web x={512} y={396} r={190} from={-62} to={18} />
        <Web x={0} y={394} r={120} from={0} to={90} spokes={4} rings={4} />
        <Web x={720} y={0} r={190} from={92} to={178} />
        <g stroke={INK} strokeWidth="3" fill={INK}>
          <path fill="none" strokeWidth="2" stroke="#f4f1e6" d="M640 0v92" />
          <circle cx="640" cy="104" r="12" />
          <path fill="none" d="M630 98l-13-9M629 105h-15M631 112l-11 10M650 98l13-9M651 105h15M649 112l11 10" />
        </g>
      </Drawn>
      <Box x={16} y={26} w={226} style={{ rotate: '-1.5deg', background: '#f6efdc', border: `5px solid ${INK}`, boxShadow: '0 9px 0 #0006', textAlign: 'center' }}>
        <div style={{ background: RED, color: PAPER, font: `400 34px/1.12 ${POSTER}`, letterSpacing: '0.02em', textTransform: 'uppercase', padding: '8px 4px 9px' }}>
          Days since Barry
          <br />
          went home
        </div>
        <div style={{ display: 'flex', gap: 5, justifyContent: 'center', padding: '10px 0 12px' }}>
          {['3', '2', '9', '1'].map((n) => (
            <span key={n} style={{ width: 47, background: INK, color: PAPER, font: `400 62px/74px ${POSTER}`, backgroundImage: 'linear-gradient(transparent 48%, #fff3 48% 51%, transparent 51%)' }}>
              {n}
            </span>
          ))}
        </div>
      </Box>
      <Words y={616} />
    </>
  );
}

function Lads() {
  return (
    <>
      <Wall lamp={[360, 200]} />
      <Orc who="skagrot" w={256} x={-14} y={52} />
      <Orc who="snarlbottom" w={262} x={228} y={6} />
      <Orc who="vorgash" w={256} x={476} y={56} />
      <Drawn>
        {/* Two chips. */}
        <g fill="#e9b94a" stroke={INK} strokeWidth="4" strokeLinejoin="round">
          <path d="M341 136l12 2-6 52-13-2zM365 138l12-2 9 50-13 3z" />
        </g>
        <Settle y={322} h={150} />
      </Drawn>
      <Orc who="mudgut" w={300} x={-34} y={270} />
      <Orc who="krug" w={300} x={210} y={262} />
      <Orc who="grizzock" w={300} x={454} y={266} />
      <Drawn>
        <Cone x={358} y={334} s={0.68} turn={-5} />
        {/* Most of a beer mat. */}
        <g transform="translate(112 520) rotate(-10)">
          <path fill="#f7ecd0" stroke={INK} strokeWidth="5" strokeLinejoin="round" d="M-74 0A74 74 0 1 0 70 -24C54 -14 44 -28 52 -42 34 -34 20 -48 28 -64 12 -58 -4 -66 -4 -74A74 74 0 0 0 -74 0Z" />
          <path fill="none" stroke={GREEN} strokeWidth="6" d="M-20 -58A61 61 0 1 0 60 -8" />
          <text x="-2" y="8" textAnchor="middle" style={{ font: `400 33px ${BLACKLETTER}` }} fill={GREEN}>
            Barry says
          </text>
          <path stroke={INK} strokeWidth="5" opacity="0.5" d="M-38 24h74M-26 38h52" />
        </g>
        {/* It was full. */}
        <g stroke={INK} strokeWidth="5" strokeLinejoin="round">
          <path fill="#d98a1f" d="M548 324C560 306 648 306 662 324 664 348 652 344 650 372 648 388 638 388 636 372 634 352 622 356 620 348 616 364 610 416 598 416 588 416 592 368 586 354 578 362 574 396 566 394 556 392 560 348 548 324Z" />
          <path fill="#dfe7dfcc" d="M560 326l8 -104h72l8 104c-20 10 -68 10 -88 0z" />
          <path fill="none" stroke="#fff" strokeWidth="6" opacity="0.8" d="M582 238l-5 72" />
        </g>
        <Table y={612} />
      </Drawn>
      <Words y={624} />
    </>
  );
}

// ---- the phone

/** Somebody's phone, with whatever's on it. */
const Phone = ({ x, y, w, h, turn = 0, red, children }: { x: number; y: number; w: number; h: number; turn?: number; red?: boolean; children: ReactNode }) => (
  <Box x={x} y={y} w={w} h={h} style={{ rotate: `${turn}deg`, padding: 14, borderRadius: 38, background: INK, border: '4px solid #000', boxShadow: '0 14px 0 #0006' }}>
    <div style={{ height: '100%', borderRadius: 24, background: red ? RED : PAPER, color: red ? PAPER : INK, overflow: 'hidden', textAlign: 'center' }}>{children}</div>
  </Box>
);

function PhoneGoes() {
  const { t } = useContext(NowContext);
  const buzz = t < 0.72 || (t > 0.8 && t < 1.5) ? Math.sin(t * 95) * 2.2 : 0;
  const lads: [Lad, number, number][] = [
    ['mudgut', -34, 196],
    ['krug', 88, 190],
    ['skagrot', 205, 206],
    ['vorgash', 326, 214],
    ['grizzock', 444, 192],
    ['snarlbottom', 562, 190],
  ];
  return (
    <>
      <Wall lamp={[360, 260]} />
      {lads.map(([who, x, y]) => (
        <Orc key={who} who={who} w={194} x={x} y={y} />
      ))}
      <Drawn>
        <path fill="#8a5a33" stroke={INK} strokeWidth="6" d={`M-10 300h740V${H + 10}h-740z`} />
        {[-900, -560, -260, 0, 260, 560, 900].map((dx) => (
          <path key={dx} stroke="#54331d" strokeWidth="5" opacity="0.7" d={`M${360 + dx * 0.55} 300L${360 + dx * 1.5} ${H}`} />
        ))}
        <path stroke="#c99261" strokeWidth="5" opacity="0.6" d="M0 311h720" />
        <ellipse cx="372" cy="700" rx="210" ry="40" fill="#000" opacity="0.35" />
        <g fill="none" stroke="#fff6e6" strokeWidth="9" strokeLinecap="round">
          <path d="M190 430c-22 40-22 90 0 130M150 400c-36 60-36 130 0 190M534 420c22 40 22 90 0 130M574 390c36 60 36 130 0 190" />
        </g>
      </Drawn>
      <Phone x={232} y={330} w={262} h={410} turn={-5 + buzz} red>
        <div style={{ font: `400 86px/1.1 ${POSTER}`, marginTop: 66 }}>SUSAN</div>
        <div style={{ font: `700 34px/1.2 ${TEXT}` }}>is ringing you</div>
        <div style={{ margin: '62px 18px 0', padding: '12px 0', border: `4px solid ${PAPER}`, font: `700 34px/1.2 ${TEXT}` }}>Pick it up</div>
      </Phone>
      <Words y={18} />
    </>
  );
}

function Curtain() {
  return (
    <>
      <Wall lamp={[560, 160]} />
      <Carpet y={656} />
      <Drawn>
        <ellipse cx="304" cy="700" rx="230" ry="22" fill="#000" opacity="0.4" />
        <Shoe x={254} y={672} />
        <Shoe x={358} y={672} flip />
        <Drape cx={304} half={210} top={62} foot={646} belly={470} />
        <g stroke={INK} strokeWidth="5">
          <path fill={BRASS} d="M52 40h504v20H52z" />
          <circle cx="46" cy="50" r="19" fill={BRASS} />
          <circle cx="562" cy="50" r="19" fill={BRASS} />
          {Array.from({ length: 9 }, (_, i) => (
            <ellipse key={i} cx={106 + i * 49} cy="52" rx="9" ry="19" fill="none" stroke={BRASS_DARK} strokeWidth="6" />
          ))}
        </g>
        {/* He hasn't let go of his drink. */}
        <g stroke={INK} strokeWidth="5" strokeLinejoin="round">
          <path fill="#e9e2d0" d="M556 470c24-10 42-10 56-2l8 62c-18 10-44 14-70 8z" />
          <path fill="#fffaf0" d="M604 464l24 4 6 60-24 6z" />
        </g>
        <HisPint x={656} y={492} s={2.05} />
      </Drawn>
      <After mark="shout">
        <Burst x={48} y={204} w={512} h={212} size={41} tail={[290, 248]}>
          I’m not here!
          <br />
          I’ve never been here!
        </Burst>
      </After>
      <Words y={92} size={70} />
    </>
  );
}

function QuietWord() {
  return (
    <>
      <Wall lamp={[190, 170]} />
      <Box x={34} y={26} style={{ rotate: '-1.2deg' }}>
        <GoldFrame w={252} />
        <Plaque size={38} style={{ margin: '12px auto 0' }}>
          Our Barry
        </Plaque>
      </Box>
      <Orc who="krug" w={440} x={272} y={196} />
      <Drawn>
        <Handset x={646} y={430} turn={7} s={1.05} />
        <Fist who="krug" x={658} y={478} w={118} turn={8} arm={52} />
        <Table y={618} />
      </Drawn>
      <After mark="shout">
        <Burst x={0} y={424} w={352} h={186} size={46} tail={[442, 96]}>
          Never heard
          <br />
          of him!
        </Burst>
      </After>
      <Words y={630} />
    </>
  );
}

// ---- the story

function Covers() {
  return (
    <>
      <Wall lamp={[330, 280]} />
      <Phone x={112} y={22} w={440} h={584} turn={-2}>
        <div style={{ display: 'inline-block', marginTop: 28, padding: '2px 16px', background: RED, color: PAPER, font: `400 28px/1.35 ${POSTER}`, letterSpacing: '0.05em', textTransform: 'uppercase' }}>You’re on</div>
        <div style={{ font: `400 60px/1.2 ${POSTER}`, textTransform: 'uppercase', marginTop: 8 }}>Where is he?</div>
        {['At the dentist', 'On jury service', 'In a hot air balloon'].map((at, i) => (
          <div key={at} style={{ margin: '18px 24px 0', padding: '20px 0 22px', border: `5px solid ${i === 2 ? RED : INK}`, background: i === 2 ? RED : '#fffaf0', color: i === 2 ? PAPER : INK, font: `700 37px/1.1 ${TEXT}` }}>
            {at}
          </div>
        ))}
      </Phone>
      <Drawn>
        <Point who="krug" x={628} y={588} w={176} turn={14} arm={24} />
      </Drawn>
      <Words y={626} />
    </>
  );
}

const Rays = ({ x, y, light, dark, n = 18 }: { x: number; y: number; light: string; dark: string; n?: number }) => (
  <>
    <rect width={W} height={H} fill={dark} />
    {Array.from({ length: n }, (_, i) => {
      const at = (k: number) => {
        const a = ((i * 2 + k) / (n * 2)) * Math.PI * 2;
        return `${(x + Math.cos(a) * 900).toFixed(0)} ${(y + Math.sin(a) * 900).toFixed(0)}`;
      };
      return <path key={i} fill={light} d={`M${x} ${y}L${at(0)}L${at(1)}Z`} />;
    })}
  </>
);

function Gospel() {
  return (
    <>
      <Drawn>
        <Rays x={360} y={310} light="#f2cf73" dark="#d9a23a" />
        <defs>
          <radialGradient id="glory">
            <stop offset="0" stopColor="#fffbe6" />
            <stop offset="1" stopColor="#fffbe6" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="360" cy="310" r="430" fill="url(#glory)" />
        <ellipse cx="360" cy="60" rx="150" ry="26" fill="none" stroke={INK} strokeWidth="24" />
        <ellipse cx="360" cy="60" rx="150" ry="26" fill="none" stroke="#ffd95e" strokeWidth="14" />
      </Drawn>
      <Notebook x={48} y={146} w={624} h={430} size={56} turn={-2}>
        He’s in a balloon.
        <br />
        With a horse.
        <br />
        The horse is driving.
      </Notebook>
      <Drawn>
        <path fill="none" stroke={RED} strokeWidth="9" strokeLinecap="round" d="M452 398c50-10 110-12 160-10M462 412c50-7 90-8 136-6" />
      </Drawn>
      <Words y={616} />
    </>
  );
}

function Listening() {
  return (
    <>
      <Wall lamp={[300, 330]} />
      <Orc who="mudgut" w={500} x={-10} y={128} />
      <Drawn>
        <g fill="#fffaf0" stroke={INK} strokeWidth="6">
          <circle cx="462" cy="296" r="13" />
          <circle cx="494" cy="262" r="21" />
          <path d="M470 178C440 160 448 112 486 110 488 74 536 58 564 80 590 50 646 62 652 98 692 98 708 142 684 168 704 204 666 238 634 222 612 254 556 252 544 224 508 240 466 218 470 178Z" />
        </g>
        <Pie x={578} y={168} s={0.8} />
        <Table y={622} />
      </Drawn>
      <Notebook x={346} y={352} w={360} size={42} turn={2}>
        Dave told me about the horse. What’s its name?
      </Notebook>
      <Words y={634} size={54} />
    </>
  );
}

// ---- his advice

function Advice() {
  return (
    <>
      <Tabletop />
      <Box x={62} y={14} w={596} h={596} style={{ borderRadius: '50%', border: `6px solid ${INK}`, background: 'radial-gradient(circle at 76% 80%, transparent 88px, #d98a1f55 91px 101px, transparent 104px), #f7ecd0', boxShadow: '0 14px 0 #0006', display: 'grid', alignContent: 'center', justifyItems: 'center', gap: 10, padding: '0 76px', textAlign: 'center', color: INK, rotate: '-4deg' }}>
        <div style={{ position: 'absolute', inset: 20, border: `7px solid ${GREEN}`, borderRadius: '50%' }} />
        <div style={{ font: `400 62px/1 ${BLACKLETTER}`, color: GREEN }}>Barry says</div>
        <div style={{ font: `700 51px/1.1 ${TEXT}`, letterSpacing: '-0.01em', textWrap: 'balance' }}>“Don’t use your phone. They can trace a phone. Use your shoe.”</div>
      </Box>
      <Words y={630} size={53} />
    </>
  );
}

function ShoePhone() {
  return (
    <>
      <Wall lamp={[330, 280]} />
      <Orc who="snarlbottom" w={560} x={8} y={96} />
      <Drawn>
        {/* The sole's to his ear, and he's got it by the ankle. */}
        <g transform="translate(508 402) rotate(80) scale(-1.080 1.080)">
          <Boot />
        </g>
        <Fist who="snarlbottom" x={640} y={502} w={142} turn={10} arm={56} />
      </Drawn>
      <Notebook x={18} y={44} w={318} size={43} turn={-2.5}>
        Why do you sound like a shoe?
      </Notebook>
      <Words y={656} size={70} />
    </>
  );
}

function Grassed() {
  return (
    <>
      <Wall lamp={[360, 200]} />
      <Orc who="snarlbottom" w={372} x={174} y={22} />
      <Drawn>
        <Settle y={452} h={170} />
      </Drawn>
      <Orc who="krug" w={330} x={-84} y={296} />
      <Orc who="skagrot" w={330} x={470} y={286} />
      <After mark="again">
        <Drawn>
          <Point who="krug" x={206} y={296} w={132} flip turn={-14} arm={104} />
        </Drawn>
        <Burst x={6} y={128} w={186} h={128} size={58} turn={-6} tail={[118, 210]}>
          Him!
        </Burst>
      </After>
      <After mark="shout">
        <Drawn>
          <Point who="skagrot" x={520} y={290} w={132} turn={14} arm={104} />
        </Drawn>
        <Burst x={532} y={118} w={186} h={128} size={58} turn={6} tail={[70, 214]}>
          Him!
        </Burst>
      </After>
      <Drawn>
        <Table y={612} />
      </Drawn>
      <After mark="caught">
        <Stamp x={184} y={452} size={96} turn={-6}>
          Caught!
        </Stamp>
      </After>
      <Words y={622} />
    </>
  );
}

// ---- trouble

function Boozer() {
  return (
    <>
      <Wall lamp={[360, 240]} />
      <Orc who="vorgash" w={252} x={-30} y={64} turn={-7} />
      <Orc who="skagrot" w={252} x={498} y={56} turn={7} />
      <Drawn>
        <Settle y={346} h={270} />
      </Drawn>
      <Orc who="krug" w={262} x={-58} y={336} turn={5} />
      <Orc who="mudgut" w={262} x={518} y={322} turn={-5} />
      <Orc who="grizzock" w={400} x={160} y={116} />
      <Drawn>
        <Table y={612} />
      </Drawn>
      <Burst x={128} y={2} w={214} h={118} size={44} turn={-5} tail={[20, 150]} colour={INK}>
        Whoosh!
      </Burst>
      <Burst x={404} y={6} w={196} h={112} size={44} turn={6} tail={[190, 140]} colour={INK}>
        Aaargh!
      </Burst>
      <Burst x={2} y={278} w={156} h={108} size={48} turn={-4} tail={[90, 150]} colour={INK}>
        Moo!
      </Burst>
      <Burst x={556} y={276} w={164} h={106} size={42} turn={5} tail={[70, 146]} colour={INK}>
        Creak!
      </Burst>
      <After mark="honk">
        <Burst x={174} y={326} w={372} h={186} size={98} turn={-4} spikes={15}>
          Honk!
        </Burst>
      </After>
      <Box x={166} y={490} w={388} style={{ rotate: '1.5deg', background: RED, color: PAPER, border: `5px solid ${INK}`, boxShadow: '0 10px 0 #0006', font: `800 41px/1.08 ${TEXT}`, textAlign: 'center', padding: '14px 26px 18px' }}>
        You’re a goose, and you’re livid.
      </Box>
      <Drawn>
        <Fist who="grizzock" x={156} y={548} w={92} flip turn={-4} />
        <Fist who="grizzock" x={564} y={552} w={92} turn={4} />
      </Drawn>
      <Words y={626} />
    </>
  );
}

function GoatShout() {
  return (
    <>
      <Wall lamp={[520, 260]} />
      <Drawn>
        <Shelf y={334} gap={[-1, 440]} />
        <Table y={536} h={40} />
        <Goat x={418} y={216} s={1.1} hat="#c94f7c" />
        <g transform="translate(-34 262) scale(2.120)">
          <FromBehind />
        </g>
      </Drawn>
      <After mark="shout">
        <Burst x={2} y={6} w={572} h={266} size={62} tail={[196, 340]} spikes={19}>
          Don’t tell her
          <br />
          about the goat!
        </Burst>
      </After>
      <Words y={654} size={62} />
    </>
  );
}

function WhatGoat() {
  return (
    <>
      <Wall lamp={[360, 560]} />
      <Drawn>
        <GoatFace x={360} y={412} s={1.24} hat="#c94f7c" />
      </Drawn>
      <Notebook x={74} y={54} w={572} size={146} turn={-2.5}>
        What goat?
      </Notebook>
    </>
  );
}

function Roar() {
  const lads: [Lad, number, number, number][] = [
    ['skagrot', 96, 372, -5],
    ['snarlbottom', 372, 344, 5],
    ['mudgut', -56, 440, -6],
    ['vorgash', 510, 440, 6],
    ['grizzock', 226, 456, 0],
  ];
  return (
    <>
      <Drawn>
        <Rays x={360} y={300} light="#c4392c" dark="#8d1911" n={14} />
        <path fill="#2a1712" d="M0 672h720v60H0z" />
        <Pint x={92} y={436} s={0.9} turn={-14} />
        <Pint x={626} y={432} s={0.9} turn={12} />
      </Drawn>
      {lads.map(([who, x, y, turn]) => (
        <Orc key={who} who={who} w={262} x={x} y={y} turn={turn} />
      ))}
      <Drawn>
        <Fist who="mudgut" x={88} y={398} w={92} turn={-10} />
        <Fist who="vorgash" x={630} y={394} w={92} flip turn={10} />
      </Drawn>
      <Drawn>
        <Table y={704} h={26} />
      </Drawn>
      <After mark="shout">
        <Box x={-10} y={160} w={W + 20} style={{ rotate: '-5deg', textAlign: 'center', whiteSpace: 'nowrap', font: `400 164px/1.1 ${POSTER}`, color: '#ffe9a8', WebkitTextStroke: `24px ${INK}`, paintOrder: 'stroke fill', strokeLinejoin: 'round' }}>
          BAAAARRY!
        </Box>
      </After>
      <Words y={14} />
    </>
  );
}

// ---- the vote

function Vote() {
  const voters: Lad[] = ['krug', 'mudgut', 'vorgash', 'skagrot'];
  return (
    <>
      <Wall lamp={[360, 260]} />
      <Box x={90} y={18} w={540} style={{ background: PAPER, color: INK, border: `5px solid ${INK}`, boxShadow: '0 9px 0 #0006', textAlign: 'center', font: `400 58px/1.3 ${POSTER}`, textTransform: 'uppercase', rotate: '-1deg' }}>
        Would she buy that?
      </Box>
      {voters.map((who, i) => (
        <Orc key={who} who={who} w={212} x={-14 + i * 178} y={104 + (i % 2) * 14} />
      ))}
      <Drawn>
        <Table y={356} h={30} />
      </Drawn>
      <After mark="next">
        {voters.map((who, i) => (
          <Box key={who} x={8 + i * 178} y={306 + (i % 2) * 8} w={170} style={{ rotate: `${[-3, 2, -2, 3][i]}deg`, background: '#fffaf0', color: RED, border: `5px solid ${INK}`, boxShadow: '0 8px 0 #0006', textAlign: 'center', font: `400 46px/1.05 ${POSTER}`, textTransform: 'uppercase', padding: '8px 0 10px' }}>
            No
            <br />
            chance
          </Box>
        ))}
      </After>
      <After mark="busted">
        <Stamp x={40} y={440} size={122} turn={-5}>
          Busted
        </Stamp>
        {/* His. */}
        <Box x={512} y={432} w={186} h={186} style={{ borderRadius: '50%', border: `5px solid ${INK}`, background: '#f7ecd0', boxShadow: '0 9px 0 #0006', display: 'grid', placeItems: 'center', textAlign: 'center', rotate: '8deg' }}>
          <div style={{ position: 'absolute', inset: 7, border: `4px solid ${GREEN}`, borderRadius: '50%' }} />
          <div style={{ font: `italic 800 38px/1.02 ${TEXT}`, color: INK }}>
            Best of
            <br />
            three?
          </div>
        </Box>
      </After>
      <Words y={624} />
    </>
  );
}

function CoatPeg() {
  return (
    <>
      <Box x={0} y={0} w={W} h={H} style={{ background: `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='90' height='90'><path fill='#a9bfae' d='M0 0h90v90H0z'/><g fill='none' stroke='#8aa592' stroke-width='3'><path d='M22 88V60M22 74c-8 0-12-6-12-12 8 0 12 6 12 12M22 68c8 0 12-6 12-12-8 0-12 6-12 12M67 43V15M67 29c-8 0-12-6-12-12 8 0 12 6 12 12M67 23c8 0 12-6 12-12-8 0-12 6-12 12'/></g><g fill='#d98d86'><circle cx='22' cy='52' r='8'/><circle cx='67' cy='7' r='8'/></g><g fill='#f3e3b8'><circle cx='22' cy='52' r='3'/><circle cx='67' cy='7' r='3'/></g></svg>`)}")` }} />
      <Drawn>
        {/* Where it's always hung. */}
        <g opacity="0.62">
          <g transform="translate(432 236)">
            <path fill="#dfe9df" d="M-96 26C-160 40 -164 120 -172 262L-118 268 -106 150 -124 380C-40 396 40 396 124 380L106 150 118 268 172 262C164 120 160 40 96 26 50 6 -50 6 -96 26Z" />
          </g>
        </g>
        <path fill="none" stroke={INK} strokeWidth="5" strokeDasharray="16 13" strokeLinecap="round" d="M336 262C272 276 268 356 260 498L314 504 326 386 308 616C392 632 472 632 556 616L538 386 550 504 604 498C596 356 592 276 528 262 482 242 382 242 336 262Z" />
        <Pegs y={176} at={[96, 244, 432, 640]} />
        {/* His. It's not been touched. */}
        <g transform="translate(120 212)" stroke={INK} strokeWidth="5" strokeLinejoin="round">
          <path fill="#7d6b4a" d="M-88 60C-92 14 -40 -14 10 -8 60 -4 92 22 92 52 60 66 -40 74 -88 60Z" />
          <path fill="#5c4d33" d="M-94 56C-120 60 -126 76 -110 82 -60 88 -10 76 20 66 -20 70 -60 68 -94 56Z" />
          <path fill="none" strokeWidth="3" opacity="0.6" d="M-60 6c10 20 12 36 10 58M-20 -8c8 24 10 48 8 72M30 -6c4 24 4 44 0 66M66 10c0 18-2 32-8 48" />
        </g>
        <Web x={96} y={206} r={112} from={20} to={104} spokes={5} rings={5} />
        <g transform="translate(640 208)" stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
          <path fill="#5c3a63" d="M-22 34L-34 262 0 322 34 262 22 34Z" />
          <path fill="none" d="M0 34v288M-22 34h44" />
          <path fill="none" stroke={INK} strokeWidth="15" d="M0 34V4c0-26 34-26 34 0v8" />
          <path fill="none" stroke="#7a4d2b" strokeWidth="7" d="M0 34V4c0-26 34-26 34 0v8" />
        </g>
        {/* Still swinging. */}
        <g transform="translate(432 210) rotate(13)" fill="none" strokeLinejoin="round" strokeLinecap="round">
          <path stroke={INK} strokeWidth="13" d="M0 0c16 0 16 24 0 24v18L-92 92H92L0 42" />
          <path stroke="#d9d9d9" strokeWidth="6" d="M0 0c16 0 16 24 0 24v18L-92 92H92L0 42" />
        </g>
        <path fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" d="M316 350c-10-12-16-24-18-40M556 340c10-10 16-20 18-34" />
        <path fill="#f6efdc" stroke={INK} strokeWidth="6" d={`M-10 676h740V${H + 10}h-740z`} />
      </Drawn>
      <Nearer at={1} />
      <Words y={640} size={66} />
    </>
  );
}

function Headlights() {
  return (
    <>
      <Drawn>
        <Night y={330} />
        <g fill="#141d18" stroke={INK} strokeWidth="5">
          <path d="M-10 350V214C30 190 60 214 84 236 110 240 126 270 150 300L190 350Z" />
          <path d="M730 350V196C690 184 668 208 640 232 610 236 594 268 570 300L530 350Z" />
        </g>
        <path stroke="#f3e3b8" strokeWidth="14" strokeDasharray="60 44" opacity="0.7" d={`M360 560V${H}`} />
        <CarFront x={360} y={400} s={1.42} glare={1.5} />
      </Drawn>
      <Nearer at={2} />
      <Words y={640} size={66} />
    </>
  );
}

function CarPark() {
  return (
    <>
      <Drawn>
        <Night y={404} />
        <Pub x={360} y={404} s={0.96} />
        <g stroke="#efe7d3" strokeWidth="12" strokeLinecap="round">
          <path d="M34 440L-30 660M372 440L380 660M690 440L756 660M34 440H690" />
        </g>
        <CarFront x={196} y={520} s={0.72} glare={0.9} />
        <Goat x={424} y={352} s={0.92} />
      </Drawn>
      <Nearer at={3} />
      <Words y={646} size={66} />
    </>
  );
}

function Knock() {
  return (
    <>
      <Wall lamp={[360, 360]} />
      <Carpet y={690} />
      <Drawn>
        <Door x={176} y={136} w={368} h={548} />
        <text x="360" y="272" textAnchor="middle" style={{ font: `400 46px ${POSTER}`, letterSpacing: '0.04em' }} fill={GREEN} opacity="0.8" transform="translate(720 0) scale(-1 1)">
          LEAVERS ARMS
        </text>
      </Drawn>
      <After mark="one">
        <Burst x={-6} y={170} w={330} h={170} size={86} turn={-9}>
          Knock
        </Burst>
      </After>
      <After mark="two">
        <Burst x={404} y={330} w={330} h={170} size={86} turn={8}>
          Knock
        </Burst>
      </After>
      <After mark="three">
        <Burst x={12} y={510} w={330} h={170} size={86} turn={-5}>
          Knock
        </Burst>
      </After>
      <Nearer at={4} />
    </>
  );
}

// ---- closing time

const LADS: Lad[] = ['mudgut', 'krug', 'skagrot', 'vorgash', 'grizzock', 'snarlbottom'];

function Story() {
  const back: [Lad, number, string, number][] = [
    ['mudgut', 66, 'Balloon!', 43],
    ['krug', 408, 'Dentist!', 43],
  ];
  const front: [Lad, number, string, number][] = [
    ['vorgash', -22, 'Both!', 43],
    ['skagrot', 226, 'What horse?', 35],
    ['snarlbottom', 480, 'Who’s Barry?', 34],
  ];
  const row = (lads: typeof back, y: number, w: number) =>
    lads.map(([who, x, says, size], i) => (
      <Fragment key={who}>
        <Orc who={who} w={w} x={x} y={y} turn={(i - (lads.length - 1) / 2) * 6} />
        <After mark="next">
          <Burst x={x + w / 2 - 121} y={y - 64} w={242} h={112} size={size} turn={(i - 1) * 3} tail={[121, 160]} colour={INK} spikes={15}>
            {says}
          </Burst>
        </After>
      </Fragment>
    ));
  return (
    <>
      <Wall lamp={[360, 260]} />
      {row(back, 70, 244)}
      <Drawn>
        <Settle y={318} h={300} />
      </Drawn>
      {row(front, 330, 262)}
      <Drawn>
        <Table y={612} />
      </Drawn>
      <After mark="wrong">
        <Stamp x={238} y={502} size={82} turn={-6}>
          Wrong
        </Stamp>
      </After>
      <Words y={624} />
    </>
  );
}

function AllBarry() {
  const row = (back: boolean) =>
    LADS.slice(back ? 0 : 3, back ? 3 : 6).map((who, i) => {
      const w = back ? 236 : 266;
      const p = back ? 144 : 162;
      const y = back ? 4 : 282;
      const x = i * (back ? 240 : 236) + (back ? 2 : -10);
      const turn = (back ? [-4, 2, 5] : [3, -3, -5])[i]!;
      // Fingers round the edges of it, one lot each side.
      return (
        <Box key={who} x={x} y={y} w={w} h={w * 1.25}>
          <Orc who={who} w={w} />
          {/* They're only lads till they're told to stand up. */}
          <After mark="next">
            <Box x={(w - p) / 2 - 9} y={w * 0.26} style={{ rotate: `${turn}deg` }}>
              <div style={{ padding: 6, background: '#fffaf0', border: `3px solid ${INK}`, boxShadow: '0 5px 0 #0006' }}>
                <Photo w={p} />
              </div>
              <svg width={p + 18} height={p * 1.2} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
                <Fist who={who} x={2} y={p * 0.98} w={56} flip />
                <Fist who={who} x={p + 16} y={p * 0.94} w={56} />
              </svg>
            </Box>
          </After>
        </Box>
      );
    });
  return (
    <>
      <Wall lamp={[360, 260]} />
      {row(true)}
      <Drawn>
        <Settle y={268} />
      </Drawn>
      {row(false)}
      <Drawn>
        <Table y={600} />
      </Drawn>
      {/* Between the rows, so they're never over his face. */}
      {[2, 506, 254].map((x, i) => (
        <After key={x} mark={['shout', 'second', 'all'][i]!}>
          <Burst x={x} y={[236, 238, 230][i]!} w={212} h={104} size={38} turn={[-5, 5, 2][i]!} spikes={15}>
            I’m Barry!
          </Burst>
        </After>
      ))}
      <Words y={616} />
    </>
  );
}

function Coats() {
  return (
    <>
      <Wall lamp={[380, 300]} />
      <Carpet y={662} />
      <Drawn>
        <Pegs y={134} at={[78, 208, 384, 556, 662]} />
        <Coat x={78} y={158} w={112} h={330} fill="#3c4d66" lining="#c8b98c" collar="#2c394d" />
        <Coat x={208} y={158} w={112} h={356} fill="#5d6637" lining="#d9c88f" collar="#474f28" />
        <Coat x={556} y={158} w={114} h={344} fill="#6b6b6e" lining="#d6cfc0" collar="#4d4d50" />
        <Coat x={664} y={158} w={108} h={318} fill="#7b3c34" lining="#e0c89a" collar="#5b2a24" />
        <ellipse cx="384" cy="708" rx="170" ry="18" fill="#000" opacity="0.4" />
        <g transform="translate(92 160) scale(.78)">
          <Shoe x={332} y={656} />
          <Shoe x={418} y={656} flip />
        </g>
        <Coat x={384} y={164} w={226} h={468} fill="#b98a4e" lining="#efe1bd" collar="#8f6632" />
        <defs>
          <radialGradient id="coat-belly">
            <stop offset="0" stopColor="#ffe3b0" stopOpacity="0.38" />
            <stop offset="1" stopColor="#ffe3b0" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="372" cy="430" rx="108" ry="130" fill="url(#coat-belly)" />
        <HisPint x={530} y={470} s={1.75} />
        <Web x={270} y={176} r={92} from={60} to={150} spokes={4} rings={4} />
      </Drawn>
      <Words y={18} size={64} />
    </>
  );
}

function Home() {
  return (
    <>
      <Drawn>
        <Night y={420} />
        <ellipse cx="360" cy="612" rx="330" ry="26" fill="#000" opacity="0.5" />
        <g stroke={INK} strokeWidth="7" strokeLinejoin="round">
          <path fill="#1a1814" d="M104 540h104v78h-104zM512 540h104v78h-104z" />
          <path fill="#8fa9b5" d="M178 62C280 36 440 36 542 62L626 330H94Z" />
          <path fill="#8fa9b5" d="M84 318C220 296 500 296 636 318 668 330 676 366 676 410V536C560 560 160 560 44 536V410C44 366 52 330 84 318Z" />
          <path fill="#6f8894" d="M36 506C200 532 520 532 684 506V560C520 588 200 588 36 560Z" />
          {[70, 562].map((x) => (
            <g key={x}>
              <rect x={x} y="376" width="88" height="66" rx="10" fill="#d32a1e" />
              <rect x={x + 10} y="386" width="32" height="46" rx="5" fill="#ff8d7d" strokeWidth="4" />
            </g>
          ))}
          <rect x="262" y="424" width="196" height="54" rx="6" fill="#f0c93c" />
        </g>
        <text x="360" y="467" textAnchor="middle" style={{ font: `400 45px ${POSTER}`, letterSpacing: '0.09em' }} fill={INK}>
          SU54N
        </text>
        <g fill="#cfcfd6" opacity="0.55">
          <circle cx="78" cy="598" r="20" />
          <circle cx="46" cy="586" r="28" />
          <circle cx="8" cy="600" r="34" />
        </g>
      </Drawn>
      {/* The back window, and who's in it. */}
      <Box x={164} y={84} w={392} h={222} style={{ borderRadius: '34px 34px 18px 18px', overflow: 'hidden', border: `7px solid ${INK}`, background: 'linear-gradient(#35506a, #1c2b3a)' }}>
        <Orc who="skagrot" w={300} x={16} y={-34} />
        <svg viewBox="0 0 392 222" style={{ position: 'absolute', inset: 0 }}>
          {/* It's hand-knitted. */}
          <g stroke={INK} strokeWidth="5" strokeLinejoin="round" transform="translate(-24 0)">
            <path fill="#c89a5b" d="M20 240C24 198 70 176 126 172L190 214 254 172C310 176 356 198 360 240Z" />
            <path fill="#a97b40" d="M126 172L190 240 176 240 112 178ZM254 172L190 240 204 240 268 178Z" />
          </g>
          <path stroke="#fff" strokeWidth="26" opacity="0.1" d="M60 -10L-20 230M120 -10L30 240" />
        </svg>
      </Box>
      <Drawn>
        <Palm who="skagrot" x={208} y={220} w={92} turn={-10} />
      </Drawn>
      <Box x={424} y={146} w={112} h={112} style={{ rotate: '45deg', background: '#f0c93c', border: `5px solid ${INK}` }}>
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', rotate: '-45deg', font: `400 25px/1.05 ${POSTER}`, color: INK, textAlign: 'center', textTransform: 'uppercase' }}>
          Husband
          <br />
          on
          <br />
          board
        </div>
      </Box>
      <Words y={622} size={50} />
    </>
  );
}

function Commemorative() {
  const c = 306;
  return (
    <>
      <Wall lamp={[360, 300]} />
      <Drawn>
        <defs>
          <radialGradient id="china">
            <stop offset="0.6" stopColor="#fffdf4" />
            <stop offset="0.68" stopColor="#e9e1c9" />
            <stop offset="0.72" stopColor="#fffaf0" />
            <stop offset="1" stopColor="#f3ead2" />
          </radialGradient>
          <path id="over" d={`M${360 - 232} ${c}A232 232 0 0 1 ${360 + 232} ${c}`} />
          <path id="under" d={`M${360 - 258} ${c}A258 258 0 0 0 ${360 + 258} ${c}`} />
        </defs>
        <circle cx="366" cy={c + 14} r="292" fill="#000" opacity="0.4" />
        <circle cx="360" cy={c} r="292" fill="url(#china)" stroke={INK} strokeWidth="6" />
        <circle cx="360" cy={c} r="280" fill="none" stroke={BRASS} strokeWidth="13" />
        <circle cx="360" cy={c} r="208" fill="none" stroke={BRASS} strokeWidth="6" />
        {Array.from({ length: 40 }, (_, i) => {
          const a = (i / 40) * Math.PI * 2;
          return Math.abs(Math.sin(a)) < 0.16 ? <circle key={i} cx={360 + Math.cos(a) * 244} cy={c + Math.sin(a) * 244} r="8" fill={RED} /> : null;
        })}
        <g fill={GREEN} style={{ font: `400 52px ${POSTER}`, letterSpacing: '0.05em' }}>
          <text textAnchor="middle">
            <textPath href="#over" startOffset="50%">
              TEN GLORIOUS YEARS
            </textPath>
          </text>
          <text textAnchor="middle" style={{ fontSize: 40 }}>
            <textPath href="#under" startOffset="50%">
              THE LEAVERS ARMS
            </textPath>
          </text>
        </g>
      </Drawn>
      <Photo w={262} style={{ position: 'absolute', left: 229, top: c - 143, outline: `5px solid ${BRASS_DARK}` }} />
      <Words y={624} />
    </>
  );
}

export const PICTURES: Record<string, () => ReactNode> = {
  poster: Poster,
  stool: Stool,
  lads: Lads,
  phone: PhoneGoes,
  curtain: Curtain,
  quiet: QuietWord,
  covers: Covers,
  gospel: Gospel,
  listening: Listening,
  advice: Advice,
  shoe: ShoePhone,
  grassed: Grassed,
  boozer: Boozer,
  goat: GoatShout,
  what: WhatGoat,
  roar: Roar,
  vote: Vote,
  coat: CoatPeg,
  car: Headlights,
  park: CarPark,
  knock: Knock,
  story: Story,
  barrys: AllBarry,
  coats: Coats,
  home: Home,
  plate: Commemorative,
};
