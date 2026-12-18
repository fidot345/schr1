/*
 * Takes the first frame of the 3D scene as a picture, for the still
 * picture of the section (src/components/wardrobe/WardrobePicture.tsx):
 * what stands in the frame until the scene has drawn that frame itself,
 * and what a browser without a graphics card, with reduced motion or
 * without JavaScript sees instead of the scene. Against a production
 * server that is already running, on a machine with a graphics card:
 *
 *   npm run build && npm run start -- -p 3210
 *   node scripts/scene-frames.mjs http://localhost:3210
 *
 * Run it again whenever the scene's first frame changes: the colours of
 * the tokens the scene reads (readColors in WardrobeScene.tsx), the wood,
 * the light or the start view of the camera.
 *
 * Two files, by the two ways the camera fits the scene into its canvas
 * (fovFor in parts.ts):
 * - wide: a canvas at least 3:4 keeps its vertical field of view, so the
 *   scene is as large as the canvas is high and a wider canvas shows more
 *   at the sides. Taken 2:1; the page shows it as high as the frame and
 *   cuts the sides (object-fit: cover), which is what the camera does.
 * - tall: a narrower canvas, like a phone, widens its field of view until
 *   it sees as far to the sides, so the scene is as large as the canvas is
 *   wide and a taller one shows more above and below. Taken 2:5; the page
 *   shows it as wide as the frame and cuts top and bottom.
 * So the picture and the first frame of the scene lie on each other at
 * every size of the frame between those shapes.
 *
 * The files are PNG masters; next/image serves them as AVIF or WebP at
 * the width the window needs.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const OUT = "src/assets/scene";
/*
 * The size of each frame in CSS pixels, which is its size in pixels: a
 * computer's scene draws one pixel per CSS pixel (quality.ts), so the
 * frame is made as large as the file shall be. The start view is the same
 * in the phone layout (cameraAt: the layouts differ at the end only), so
 * both are taken in a window of a computer.
 */
const FRAMES = [
  { name: "first-frame-wide", frame: { width: 2800, height: 1400 } },
  { name: "first-frame-tall", frame: { width: 1120, height: 2800 } },
];

const base = process.argv.slice(2).find((arg) => arg.startsWith("http"));
if (!base) {
  console.error("usage: node scripts/scene-frames.mjs http://localhost:3210");
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"],
});
for (const { name, frame } of FRAMES) {
  const page = await browser.newPage({ viewport: frame });
  await page.goto(base, { waitUntil: "networkidle" });
  // The scene loads once the visitor heads for it; it is ready when its
  // canvas is shown and the picture in its place is gone.
  await page.mouse.wheel(0, 200);
  const scene = page.locator("[data-scene-frame]");
  await scene.scrollIntoViewIfNeeded();
  await scene.locator("canvas").waitFor({ state: "visible", timeout: 60_000 });
  await page.waitForFunction(
    () =>
      document.querySelector("[data-scene-frame] [data-scene-picture]") ===
      null,
    undefined,
    { timeout: 60_000 },
  );
  const renderer = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "unknown";
  });
  if (/swiftshader|llvmpipe|software/i.test(renderer)) {
    throw new Error(`no graphics card: WebGL is drawn by ${renderer}`);
  }
  // The frame alone, at the size asked for, over everything else; the
  // scene draws itself anew at that size. The page stands at the start of
  // the story: the panel has not been pinned yet.
  await page.addStyleTag({
    content: `
      [data-scene-frame] {
        position: fixed !important;
        inset: 0 auto auto 0 !important;
        z-index: 2147483647 !important;
        width: ${frame.width}px !important;
        height: ${frame.height}px !important;
        border: 0 !important;
      }
      body > header, [data-sticky-bar] { visibility: hidden !important; }
    `,
  });
  await page.waitForFunction(
    ({ width, height }) => {
      const canvas = document.querySelector("[data-scene-frame] canvas");
      const box = canvas?.getBoundingClientRect();
      return (
        box !== undefined &&
        Math.round(box.width) === width &&
        Math.round(box.height) === height
      );
    },
    frame,
    { timeout: 20_000 },
  );
  await page.waitForTimeout(1500);
  const shot = await scene.locator("canvas").screenshot({ type: "png" });
  const file = join(OUT, `${name}.png`);
  // The screenshot may round the frame up by a pixel.
  const info = await sharp(shot)
    .extract({ left: 0, top: 0, ...frame })
    .png({ compressionLevel: 9, palette: false })
    .toFile(file);
  console.log(
    `${file}: ${info.width}x${info.height}, ${Math.round(info.size / 1024)} KB, drawn by ${renderer}`,
  );
  await page.close();
}
await browser.close();
