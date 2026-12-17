import { addAfterEffect } from "@react-three/fiber";
import {
  type CubeTexture,
  type Material,
  Mesh,
  type PMREMGenerator,
  type WebGLCubeRenderTarget,
  type WebGLRenderer,
} from "three";

/*
 * Getting the scene ready without holding up the page, BRIEF.md section 4
 * "Загрузка". The graphics process works on its own; the page waits for it
 * on the main thread only when it asks something back at once, or, on a
 * device without a graphics card, when the browser copies a canvas that is
 * shown back to the page. So the scene is prepared in small steps on a
 * canvas that is not shown yet, and after each heavy step the page waits
 * with a fence: it asks now and then whether the graphics process is done,
 * and the scroll goes on meanwhile.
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
