import firstTall from "@/assets/scene/first-frame-tall.png";
import firstWide from "@/assets/scene/first-frame-wide.png";
import lastTall from "@/assets/scene/last-frame-tall.jpg";
import lastWide from "@/assets/scene/last-frame-wide.jpg";

/*
 * Two frames of the 3D scene as pictures, each in two shapes, taken from
 * the scene itself by scripts/scene-frames.mjs (run it again when the
 * scene changes: its colours, wood, light or camera):
 * - first: the cut parts in a stack, the start of the story. It stands in
 *   the frame until the scene has drawn that frame itself.
 * - last: the finished wardrobe, the end of the story. It is the still
 *   picture where the scene is not shown: reduced motion, no graphics
 *   card, no JavaScript, a failure (decision 12, session 77).
 * Static imports: the build puts the files under /_next/static/media/
 * with a hash in the name, and next/image serves them as AVIF or WebP at
 * the width the window needs. Import this from server components only.
 */
export const SCENE_FRAMES = {
  first: { wide: firstWide, tall: firstTall },
  last: { wide: lastWide, tall: lastTall },
} as const;

export type SceneFrame = keyof typeof SCENE_FRAMES;
