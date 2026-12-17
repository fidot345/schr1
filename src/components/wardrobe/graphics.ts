/*
 * What draws WebGL in this browser, BRIEF.md section 4 "Запасной вариант".
 * The section asks once, when the visitor heads for the scene and before
 * the 3D code is fetched. Apart from the scene's files, which need three:
 * the section imports this at once.
 */

/**
 * A graphics card; a software renderer in its place (the processor draws
 * every pixel, a few frames a second, and each frame holds up the page);
 * or no WebGL 2 at all.
 */
export type Graphics = "card" | "software" | "none";

/**
 * Renderers that draw on the processor, by their names: Chrome's
 * SwiftShader, Mesa's llvmpipe, softpipe and swrast, the WARP of Windows
 * ("Microsoft Basic Render Driver"), Apple's and Mesa's "Software
 * Renderer" / "Software Rasterizer".
 */
const SOFTWARE_RENDERERS =
  /swiftshader|llvmpipe|softpipe|swrast|software|basic render driver/i;

/** Whether a renderer of this name draws WebGL on the processor. */
export const isSoftwareRenderer = (renderer: string): boolean =>
  SOFTWARE_RENDERERS.test(renderer);

/**
 * What Chrome and Safari answer when asked for RENDERER: the name of the
 * graphics card is behind an extension there.
 */
const MASKED_RENDERER = "WebKit WebGL";

/** What the scene needs of a context to ask who draws it. */
type AskedContext = Pick<
  WebGL2RenderingContext,
  "RENDERER" | "getParameter" | "getExtension"
>;

/**
 * The name of what draws `context`. Firefox tells it as RENDERER and warns
 * on the console when the extension is asked for instead, so the extension
 * is asked only where RENDERER is masked.
 */
export function rendererOf(context: AskedContext): string {
  const renderer = String(context.getParameter(context.RENDERER));
  if (renderer !== MASKED_RENDERER) return renderer;
  const info = context.getExtension("WEBGL_debug_renderer_info");
  return info
    ? String(context.getParameter(info.UNMASKED_RENDERER_WEBGL))
    : renderer;
}

/** Asks for a WebGL 2 context with `attributes`; null when the browser gives none. */
export type AskContext = (
  attributes?: WebGLContextAttributes,
) => AskedContext | null;

/**
 * Browsers keep only a few WebGL contexts alive (fewer on a phone), so one
 * asked for here is given back at once instead of when it is collected.
 */
const giveBack = (context: AskedContext) => {
  context.getExtension("WEBGL_lose_context")?.loseContext();
};

const fromNewCanvas: AskContext = (attributes) =>
  document.createElement("canvas").getContext("webgl2", attributes);

/**
 * What draws WebGL in this browser. Two signs of a software renderer, as
 * neither is told everywhere: the browser gives no context to a page that
 * asks not to get a slow one (failIfMajorPerformanceCaveat; headless
 * Chrome gives SwiftShader all the same), or the renderer says by its name
 * that it is one. A browser that hides the name behind a general one
 * (Safari's "Apple GPU", Firefox with its fingerprinting protection)
 * counts as a graphics card: the scene then measures its own frame rate
 * and steps down (quality.ts).
 */
export function graphicsOf(ask: AskContext = fromNewCanvas): Graphics {
  const careful = ask({ failIfMajorPerformanceCaveat: true });
  if (careful) {
    const software = isSoftwareRenderer(rendererOf(careful));
    giveBack(careful);
    return software ? "software" : "card";
  }
  const any = ask();
  if (!any) return "none";
  giveBack(any);
  return "software";
}

/** Whether the browser gives WebGL 1: told in the warning when WebGL 2 is missing. */
export function hasWebGL1(): boolean {
  const context = document.createElement("canvas").getContext("webgl");
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return context !== null;
}
