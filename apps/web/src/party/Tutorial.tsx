import { useEffect, useId, useRef, useState } from 'react';
import { PARTS } from './tutorial-parts.ts';
import './tutorial.css';

// The minute that explains a game (#83, and #92 for Barry's), made in /video. In the lobby it plays out loud on the
// Speaker's phone, with the rest of the room's noises off so nothing burps over it. Anywhere else it starts silent:
// the words are in the picture. It's only fetched once somebody asks for it.

export interface Film {
  /** Where it is, without the ending. There's a .mp4, and a .jpg for before it's playing. */
  at: string;
  /** What each button says, and where that part starts and ends, in seconds. */
  parts: readonly { label: string; from: number; to: number }[];
}
const MOAT: Film = { at: `${import.meta.env.BASE_URL}video/how-it-works`, parts: PARTS };

/** Where to play each one from. Straight off the site starts quickest, and it's all some iPhones will have, but only
 *  if the site sends it in pieces (apps/worker/src/films.ts). If it only comes whole, this phone keeps hold of it. */
const films = new Map<string, Promise<string>>();
function findFilm({ at }: Film): Promise<string> {
  let found = films.get(at);
  if (!found) {
    const site = `${at}.mp4`;
    found = fetch(site, { headers: { range: 'bytes=0-1' }, cache: 'no-store' }).then(async (r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.status === 206 ? site : URL.createObjectURL(new Blob([await r.blob()], { type: 'video/mp4' }));
    });
    films.set(at, found);
    found.catch(() => films.delete(at));
  }
  return found;
}

/** Either game's room: they both have one phone that makes the noise. */
interface Props {
  film?: Film;
  view: { phase: string; speaker: string | null; me: string };
  act: (action: { t: 'speaker'; on: boolean }) => void;
}

export function Tutorial({ film = MOAT, view, act, label, className }: Props & { label: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      {open && <Player film={film} view={view} act={act} close={() => setOpen(false)} />}
    </>
  );
}

function Player({ film, view, act, close }: Required<Props> & { close: () => void }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  // As it was when it opened: turning the room's noises off changes who the Speaker is.
  const [loud] = useState(() => view.phase === 'lobby' && view.speaker === view.me);
  const [muted, setMuted] = useState(!loud);
  /** Where to stop, if he only asked for one part. */
  const stopAt = useRef<number | null>(null);
  const latest = useRef({ view, act });
  latest.current = { view, act };

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    if (!loud) return;
    latest.current.act({ t: 'speaker', on: false });
    return () => {
      // Unless somebody else has taken them on in the meantime. It's still him if the room hasn't answered yet.
      const { speaker, me } = latest.current.view;
      if (speaker === null || speaker === me) latest.current.act({ t: 'speaker', on: true });
    };
  }, [loud]);

  const load = () => {
    setFailed(false);
    findFilm(film).then(setSrc, () => setFailed(true));
  };
  useEffect(load, []);
  /** It turned up, but the phone can't play it, or the signal went halfway through. */
  const broke = () => {
    films.delete(film.at);
    setSrc(null);
    setPlaying(false);
    setFailed(true);
  };

  // The phone may not allow it this long after the tap. Then it says to tap again.
  const play = () => void video.current?.play().catch(() => {});
  useEffect(() => {
    if (src) play();
  }, [src]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const look = () => {
      const v = video.current;
      if (v) {
        if (stopAt.current !== null && v.currentTime >= stopAt.current - 0.08) {
          stopAt.current = null;
          v.pause();
        }
        setNow(v.currentTime);
      }
      frame = requestAnimationFrame(look);
    };
    look();
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const jump = (from: number, to: number | null) => {
    const v = video.current;
    if (!v) return;
    v.currentTime = from;
    setNow(from);
    stopAt.current = to;
    play();
  };
  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) play();
    else v.pause();
  };

  return (
    <dialog ref={dialog} className="sheet film" aria-labelledby={id} onClose={close}>
      <h1 id={id} className="sr">
        How it works
      </h1>
      <div className="screen">
        <video
          ref={video}
          src={src ?? undefined}
          poster={`${film.at}.jpg`}
          muted={muted}
          playsInline
          disablePictureInPicture
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          // In case one of those is missed: the button mustn't say Play while it's playing.
          onTimeUpdate={(e) => setPlaying(!e.currentTarget.paused)}
          onEnded={() => (stopAt.current = null)}
          onError={broke}
          onClick={toggle}
        />
        {(!src || (!playing && now === 0)) && <p role="status">{src ? 'Tap to play' : failed ? 'It won’t load.' : 'Fetching it…'}</p>}
      </div>
      <div className="parts" role="group" aria-label="Watch one part">
        {film.parts.map((p) => {
          const on = now >= p.from - 0.03 && now < p.to - 0.03;
          return (
            <button key={p.label} type="button" disabled={!src} className={on ? 'on' : ''} aria-current={on} onClick={() => jump(p.from, p.to)}>
              {p.label}
            </button>
          );
        })}
      </div>
      <div className="deck">
        {failed ? (
          <button type="button" onClick={load}>
            Try again
          </button>
        ) : (
          <button type="button" disabled={!src} onClick={toggle}>
            {playing ? 'Pause' : 'Play'}
          </button>
        )}
        <button type="button" disabled={!src} onClick={() => jump(0, null)}>
          Play it all
        </button>
        <button type="button" onClick={() => setMuted(!muted)}>
          {muted ? 'Sound on' : 'Sound off'}
        </button>
        <button type="button" className="shut" onClick={() => dialog.current?.close()}>
          Close
        </button>
      </div>
    </dialog>
  );
}
