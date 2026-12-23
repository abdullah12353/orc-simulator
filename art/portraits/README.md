# Portraits

Mohammed draws the Captains with an image model; everything else here is ours. The pipeline was settled on #18, the look on #82.

1. `brief.json` has the style, and one description per Captain. `guide.png` is the shared face box: attach it to every prompt. The jokes come from a Captain's Traits, never his accent.
2. Save each picture to `in/` named after the Captain's id (`krug.png`, `snarlbottom.jpg`). `in/` isn't committed.
3. `npm run portraits` cuts out the background, fits each one to 512×640, writes `apps/web/public/portraits/<id>.webp` and lists it in `apps/web/src/portrait-art.json`. A Captain with no picture yet keeps his drawn stand-in, so they can arrive a few at a time.
4. Check `sheet.png`: the eyes and mouth should sit on the red lines, or bandages and eyepatches will miss. Move a stray one in `adjust.json`, e.g. `{ "krug": { "y": -10, "scale": 1.05 } }`, and run it again.

Overlays (bandages, wig, bucket…) are drawn in `apps/web/src/Portrait.tsx`.
