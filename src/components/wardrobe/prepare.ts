import { addAfterEffect } from "@react-three/fiber";
import {
  type CubeTexture,
  type Material,
  Mesh,
  type PMREMGenerator,
  type Texture,
  TextureSource,
  type WebGLCubeRenderTarget,
  type WebGLRenderer,
} from "three";
import { labChoice } from "@/lib/perf-lab";
import { standing } from "@/lib/standing";

/*
 * Getting the scene ready without holding up the page, BRIEF.md section 4
 * "Загрузка". The graphics process works on its own; the page waits for it
 * on the main thread only when it asks something back at once, or, on a
 * device without a graphics card, when the browser copies a canvas that is
 * shown back to the page. So the scene is prepared in small steps on a
 * canvas that is not shown yet, and after each heavy step the page waits
 * with a fence: it asks now and then whether the graphics process is done,
 * and the scroll goes on meanwhile.
 *
 * Small is not small enough for a page that moves: a step of 15 to 70 ms
 * in the middle of a glide is a frame shown twice (session 76, measured
 * with the wheel of Windows in the installed Chrome). So each step also
 * waits until the page stands (atRest), and a visitor who scrolls on
 * without a pause sees the picture of the scene until the first one.
 */

/** How often the fence is asked, in milliseconds: twice a frame. */
const FENCE_POLL = 8;

/** The WebGL extension that builds shaders without the page waiting for them. */
const PARALLEL_SHADERS = "KHR_parallel_shader_compile";

/**
 * How long, in milliseconds, the scene waits for the graphics process to
 * build shaders in the background before it draws all the same. Only a
 * driver that never says it is done gets here; the frame then waits for the
 * shaders itself, as it did before.
 */
const SHADERS_WAIT = 3000;

/** Whether the graphics card builds shaders in the background. */
export const buildsShadersAside = (gl: WebGLRenderer): boolean =>
  gl.extensions.has(PARALLEL_SHADERS);

/** `building`, or SHADERS_WAIT, whichever ends first. */
async function builtOrLate(building: Promise<unknown>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      building,
      new Promise((resolve) => {
        timer = setTimeout(resolve, SHADERS_WAIT);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Has the graphics process build the shaders of everything in `scene` in
 * the background (three's compileAsync) and resolves once they are built.
 * Only where it can (buildsShadersAside): elsewhere three would warn and
 * build them at once all the same.
 */
export async function shadersBuilt(
  gl: WebGLRenderer,
  ...[scene, camera]: Parameters<WebGLRenderer["compileAsync"]>
): Promise<void> {
  if (!buildsShadersAside(gl)) return;
  await builtOrLate(gl.compileAsync(scene, camera));
}

/** Lets the browser do what else is waiting: input, a frame, the scroll. */
export const nextTask = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

/**
 * Before each heavy step of the scene: a task of its own, and the page at
 * rest (src/lib/standing.ts). The lab can ask for the way of sessions 71
 * to 75, a task of its own and no more, to compare the two by eye.
 */
export async function atRest(): Promise<void> {
  await nextTask();
  if (labChoice().scene !== "once") await standing();
}

/**
 * A picture as the graphics card takes it: turned upside down, as three
 * asks for a texture with flipY, and with its colours and alpha as they
 * are in the file (three asks WebGL for the same when it sends an <img>).
 */
const AS_TEXTURE: ImageBitmapOptions = {
  imageOrientation: "flipY",
  premultiplyAlpha: "none",
  colorSpaceConversion: "none",
};

let turns: Promise<boolean> | undefined;
/**
 * Whether createImageBitmap turns a picture upside down when asked, tried
 * once on a picture of two pixels. A browser that does not know the option
 * leaves the picture as it is and says nothing: there the texture would
 * stand on its head, so there the wood goes the old way.
 */
const bitmapsTurn = (): Promise<boolean> => {
  turns ??= (async () => {
    try {
      const pixels = new ImageData(
        new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 255, 255]),
        1,
        2,
      );
      const bitmap = await createImageBitmap(pixels, AS_TEXTURE);
      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 2;
      const context = canvas.getContext("2d");
      if (!context) return false;
      context.drawImage(bitmap, 0, 0);
      bitmap.close();
      const [red, , blue] = context.getImageData(0, 0, 1, 1).data;
      // The blue pixel was below; turned, it is on top.
      return blue > 200 && red < 50;
    } catch {
      return false;
    }
  })();
  return turns;
};

/**
 * Has the picture of `texture` decoded away from the main thread, before
 * the texture goes to the graphics card. Sent as an <img>, a 2K picture is
 * decoded, turned and copied in the one call that sends it, and the page
 * waits for all of it: about 80 ms for each of the four pictures of the
 * wood (measured, session 75). As an ImageBitmap made from the file it is
 * decoded and turned by the browser on another thread, and sending it is
 * a copy of 20 to 30 ms. The texture
 * shows the same pixels the same way up. Where the browser cannot do this
 * (bitmapsTurn), or the picture is no <img>, the texture stays as it is.
 * The bitmap belongs to the texture: whoever disposes the texture closes it
 * (closeBitmap). A scene that went while the file was read or decoded has
 * disposed its textures already: `wanted` says so, and the bitmap is
 * closed here instead of being left on a texture nobody closes any more.
 */
export async function decodedAside(
  texture: Texture,
  wanted: () => boolean = () => true,
): Promise<void> {
  const image: unknown = texture.image;
  if (!(image instanceof HTMLImageElement) || !texture.flipY) return;
  if (!(await bitmapsTurn())) return;
  let bitmap: ImageBitmap;
  try {
    // From the file, not from the <img>: a browser decodes an <img> for a
    // bitmap on the main thread at once (Chromium: 30 to 150 ms for a 2K
    // picture), a file on another thread. The file is in the browser's
    // cache, the <img> has just loaded it.
    const file = await fetch(image.currentSrc || image.src, {
      cache: "force-cache",
    });
    if (!file.ok) return;
    bitmap = await createImageBitmap(await file.blob(), AS_TEXTURE);
  } catch {
    // Sent as the <img> it is.
    return;
  }
  if (!wanted()) {
    bitmap.close();
    return;
  }
  texture.source = new TextureSource(bitmap);
  texture.flipY = false;
  texture.needsUpdate = true;
}

/** Gives back the memory of a bitmap made by decodedAside. */
export function closeBitmap(texture: Texture): void {
  const image: unknown = texture.image;
  if (typeof ImageBitmap !== "undefined" && image instanceof ImageBitmap) {
    image.close();
  }
}

/**
 * Resolves once the graphics process has done everything asked of
 * `context` so far, with the time it was seen at work, in milliseconds:
 * up to the last time it was asked and not done. A busy page asks late,
 * and the time to the answer would count the page's own work as the
 * graphics card's. It never blocks: the state of a fence changes only
 * between tasks, so it is asked from a timer. A lost context is done at
 * once, and so is one that is not WebGL 2 (three draws with no other).
 */
export function graphicsDone(
  context: WebGLRenderingContext | WebGL2RenderingContext,
): Promise<number> {
  if (!(context instanceof WebGL2RenderingContext)) return Promise.resolve(0);
  const asked = performance.now();
  let atWork = asked;
  const fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
  context.flush();

  return new Promise((resolve) => {
    const ask = () => {
      const state =
        fence === null || context.isContextLost()
          ? context.WAIT_FAILED
          : context.clientWaitSync(fence, 0, 0);
      if (state === context.TIMEOUT_EXPIRED) {
        atWork = performance.now();
        setTimeout(ask, FENCE_POLL);
        return;
      }
      context.deleteSync(fence);
      resolve(atWork - asked);
    };
    setTimeout(ask, 0);
  });
}

/**
 * The light all round, `cube`, filtered for rough and smooth surfaces
 * (three's PMREM), as the materials read it. three does this by itself the
 * first time a material needs it, and waits there for the three shaders of
 * the filter to be built: a quarter of a second on a graphics card that
 * has not seen them before (measured, Direct3D). Here they are built in
 * the background first, where the graphics card can do that: the filter
 * runs once with three's `render` swapped for its compileAsync, which
 * builds the shader of what would be drawn and draws nothing, and then
 * again for real once the shaders are there. Only three's public calls,
 * but it leans on how its filter draws (three 0.187). The stand-in for
 * `render` never throws, so the filter always ends its dry run as it ends
 * a real one, with the renderer as it found it; a shader that could not be
 * built ahead is built by the real run, as three would build it.
 */
export async function filteredLight(
  gl: WebGLRenderer,
  filter: PMREMGenerator,
  cube: CubeTexture,
): Promise<WebGLCubeRenderTarget> {
  let dry: WebGLCubeRenderTarget | undefined;
  if (buildsShadersAside(gl)) {
    const building: Promise<unknown>[] = [];
    const seen = new Set<Material | Material[]>();
    const render = gl.render;
    gl.render = (object, viewer) => {
      if (!(object instanceof Mesh) || seen.has(object.material)) return;
      seen.add(object.material);
      try {
        building.push(gl.compileAsync(object, viewer));
      } catch {
        // Left to the real run (a lost context has no shaders to build).
      }
    };
    try {
      dry = filter.fromCubemap(cube);
    } finally {
      gl.render = render;
    }
    await builtOrLate(Promise.allSettled(building));
    // What the filter asks the graphics process is answered at once.
    await graphicsDone(gl.getContext());
    // The real run draws the cube and blurs it: not into a scroll that
    // began while the shaders were built.
    await atRest();
  }
  try {
    return filter.fromCubemap(cube, dry);
  } catch (cause) {
    dry?.dispose();
    throw cause;
  }
}

/**
 * Asks the canvas for a frame (`invalidate`) and resolves once fiber has
 * drawn it: its commands are on their way to the graphics process then.
 */
export function frameDrawn(invalidate: () => void): Promise<void> {
  return new Promise((resolve) => {
    const stop = addAfterEffect(() => {
      stop();
      resolve();
    });
    invalidate();
  });
}
