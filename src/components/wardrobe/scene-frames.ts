import tall from "@/assets/scene/first-frame-tall.png";
import wide from "@/assets/scene/first-frame-wide.png";

/*
 * The first frame of the 3D scene as two pictures, taken from the scene
 * itself by scripts/scene-frames.mjs (run it again when the scene's first
 * frame changes: its colours, wood, light or start view). Static imports:
 * the build puts the files under /_next/static/media/ with a hash in the
 * name, and next/image serves them as AVIF or WebP at the width the window
 * needs. Import this from server components only.
 */
export const SCENE_FRAMES = { wide, tall } as const;
