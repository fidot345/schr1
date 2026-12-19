/*
 * Takes the first and the last frame of the 3D scene as pictures
 * (src/components/wardrobe/WardrobePicture.tsx): the first stands in the
 * frame until the scene has drawn that frame itself; the last, the
 * finished wardrobe, is what a browser without a graphics card, with
 * reduced motion or without JavaScript sees instead of the scene
 * (decision 12, session 77). Against a production
 * server that is already running, on a machine with a graphics card:
 *
 *   npm run build && npm run start -- -p 3210
 *   node scripts/scene-frames.mjs http://localhost:3210 [--only=first|last]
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
 * The files are masters: the first frame as PNG (flat paper and a stack
 * of boards, 220 KB), the last as JPEG at quality 90 (the oak of the
 * finished wardrobe made PNGs of 1.6 and 2.4 MB); next/image serves them
 * as AVIF or WebP at the width the window needs.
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
  // The end of the story: the page stands at the end of the pin. The still
  // picture's frame is always wider than 3:4, but both shapes are kept,
  // as for the first frame. Taken in a computer's layout, the one whose
  // end view shows the wardrobe whole in a wide frame.
  { name: "last-frame-wide", frame: { width: 2800, height: 1400 }, end: true },
  { name: "last-frame-tall", frame: { width: 1120, height: 2800 }, end: true },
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
const only = process.argv
  .find((arg) => arg.startsWith("--only="))
  ?.slice("--only=".length);
for (const { name, frame, end } of FRAMES.filter(
  ({ name }) => !only || name.startsWith(`${only}-`),
)) {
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
  if (end) {
    // To the end of the pin, and the timeline settled there (scrub 1 s).
    await page.evaluate(() => {
      const run = [...document.querySelectorAll("[data-scene-run]")].find(
        (element) => element.getClientRects().length > 0,
      );
      const pin = run?.previousElementSibling;
      if (!run || !pin) throw new Error("no pin on the page");
      const box = run.getBoundingClientRect();
      window.scrollTo(0, box.bottom + window.scrollY - pin.offsetHeight - 2);
    });
    await page.waitForFunction(
      () =>
        document
          .querySelector("[data-scene-frame]")
          ?.closest("section")
          ?.querySelector('li[aria-current="step"]:last-child') !== null,
      undefined,
      { timeout: 20_000 },
    );
    await page.waitForTimeout(2500);
  }
  // The frame alone, at the size asked for, over everything else; the
  // scene draws itself anew at that size. For the first frame the page
  // stands at the start of the story, before the pin.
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
  const file = join(OUT, `${name}.${end ? "jpg" : "png"}`);
  // The screenshot may round the frame up by a pixel.
  const cut = sharp(shot).extract({ left: 0, top: 0, ...frame });
  const info = await (
    end
      ? cut.jpeg({ quality: 90, mozjpeg: true })
      : cut.png({ compressionLevel: 9, palette: false })
  ).toFile(file);
  console.log(
    `${file}: ${info.width}x${info.height}, ${Math.round(info.size / 1024)} KB, drawn by ${renderer}`,
  );
  await page.close();
}
await browser.close();
