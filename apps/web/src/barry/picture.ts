// The picture behind the bar (#89). It comes off the host's own phone, goes to the others through the room, and is
// never in the app or on its server for longer than the room is. All that's done to it is making it small enough.
import { MAX_PICTURE } from '@orc/barry';

/** The longest side, in pixels, tried in turn until it's small enough to send. */
const SIDES = [720, 560, 420, 300];

/** A photo off this phone as a small JPEG, the same shape it was. Null if it isn't one. */
export async function smallEnough(file: Blob): Promise<string | null> {
  try {
    const photo = await createImageBitmap(file);
    for (const side of SIDES) {
      const scale = Math.min(1, side / Math.max(photo.width, photo.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(photo.width * scale));
      canvas.height = Math.max(1, Math.round(photo.height * scale));
      const pen = canvas.getContext('2d')!;
      // A JPEG has no see-through, so whatever was goes white.
      pen.fillStyle = '#fff';
      pen.fillRect(0, 0, canvas.width, canvas.height);
      pen.drawImage(photo, 0, 0, canvas.width, canvas.height);
      const url = canvas.toDataURL('image/jpeg', 0.82);
      if (url.length <= MAX_PICTURE) return url;
    }
  } catch {
    // not a picture, or not one this phone can open
  }
  return null;
}

/** Under `npm run barry` (scripts/barry-try.mjs): the one in the folder, so he's up there from the start. */
export async function fromTheFolder(): Promise<string | null> {
  const url = import.meta.env.VITE_BARRY_PICTURE as string | undefined;
  if (!import.meta.env.DEV || !url) return null;
  const res = await fetch(url);
  return res.ok ? smallEnough(await res.blob()) : null;
}
