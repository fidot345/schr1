import { test as base } from "@playwright/test";

export * from "@playwright/test";

/*
 * The `test` of every e2e spec: Playwright's own, in a browser that says it
 * has a graphics card.
 *
 * Headless Chromium has none and draws WebGL with SwiftShader, on the
 * processor. The home page gives such a browser the still picture instead
 * of the 3D scene (BRIEF.md section 4 "Запасной вариант",
 * src/components/wardrobe/graphics.ts), and then no test would run the
 * scene. So the browser of the tests names a graphics card when asked what
 * draws its WebGL; the drawing itself stays SwiftShader, slow as it is. A
 * test of the still picture for software rendering turns this off:
 * `test.use({ graphicsCard: false })`.
 */

export type GraphicsOptions = {
  /** Whether the browser names a graphics card as its WebGL renderer. */
  graphicsCard: boolean;
};

/** For addInitScript: the name of the renderer, wherever WebGL 2 tells it. */
const nameGraphicsCard = () => {
  const CARD = "ANGLE (Tannrieder e2e, a graphics card for the tests)";
  const RENDERER = 0x1f01;
  const UNMASKED_RENDERER_WEBGL = 0x9246;
  // Chrome and Safari tell the real name only through an extension.
  const MASKED = "WebKit WebGL";
  const getParameter = WebGL2RenderingContext.prototype.getParameter;
  WebGL2RenderingContext.prototype.getParameter = function (
    this: WebGL2RenderingContext,
    name: GLenum,
  ) {
    if (name === UNMASKED_RENDERER_WEBGL) return CARD;
    const value = getParameter.call(this, name);
    return name === RENDERER && value !== MASKED ? CARD : value;
  };
};

export const test = base.extend<GraphicsOptions>({
  graphicsCard: [true, { option: true }],
  context: async ({ context, graphicsCard }, use) => {
    if (graphicsCard) await context.addInitScript(nameGraphicsCard);
    await use(context);
  },
});
