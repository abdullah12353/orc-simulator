// The lead story's photo (#82): the Captains in it (a Clash's pair, else the first two it cast), as they
// looked once the story was over, screened to halftone in styles.css. Reads under RLS like the cards do.
import { useEffect, useState } from 'react';
import type { ComposedPortrait } from '@orc/content';
import { storyCaptains, type Fact } from '@orc/sim';
import { faceAt, loadFaces, nameAt } from './portrait-data.ts';
import { Portrait } from './Portrait.tsx';
import { db } from './db.ts';

interface Sitter {
  id: string;
  name: string;
  face: ComposedPortrait;
}

async function loadSitters(worldId: string, storyNo: number): Promise<Sitter[]> {
  const { data } = await db.from('facts').select('no, payload').eq('world_id', worldId).eq('story_no', storyNo);
  const story = (data ?? []) as { no: number; payload: Fact }[];
  const head = story.find((r) => Number(r.no) === storyNo)?.payload;
  if (!head) return [];
  const ids = storyCaptains(head);
  const lastNo = Math.max(...story.map((r) => Number(r.no)));
  const history = await loadFaces(worldId, ids);
  return ids.map((id) => ({ id, name: nameAt(id, history.get(id), lastNo), face: faceAt(id, history.get(id), lastNo) }));
}

/** The box keeps its height while the faces load, so the story under it doesn't jump. */
export function StoryPhoto({ worldId, storyNo }: { worldId: string; storyNo: number }) {
  const [sitters, setSitters] = useState<Sitter[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    setSitters(null);
    loadSitters(worldId, storyNo).then(
      (s) => !cancelled && setSitters(s),
      () => !cancelled && setSitters([]), // no photo rather than no story
    );
    return () => {
      cancelled = true;
    };
  }, [worldId, storyNo]);
  if (sitters?.length === 0) return null;
  return (
    <figure className="photo">
      <div className="plate">{sitters?.map((s) => <Portrait key={s.id} face={s.face} name={s.name} size={240} />)}</div>
      <figcaption>{sitters === null ? '\u00a0' : sitters.length === 2 ? `${sitters[0]!.name} (left) and ${sitters[1]!.name}.` : `${sitters[0]!.name}.`}</figcaption>
    </figure>
  );
}
