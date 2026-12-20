import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

/* Checks every page test shares: console, axe and going down the page. */

export const AXE_TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
];

/*
 * Headless Chromium has no GPU and draws WebGL with SwiftShader. Showing the
 * 3D scene then makes the browser's own GL driver report a stall when it
 * copies the canvas back. It is not a message of the page: with a real GPU
 * (Chrome with --enable-gpu, D3D11) the console stays empty.
 */
const SOFTWARE_GL_NOTICE =
  /^\[\.WebGL-[^\]]+\]GL Driver Message \(OpenGL, Performance, [^)]+\): GPU stall due to ReadPixels/;

/** Everything the browser reports as an error or a warning, and uncaught errors. */
export function watchConsole(page: Page): string[] {
  const problems: string[] = [];
  page.on("console", (message) => {
    const type = message.type();
    if (type === "warning" && SOFTWARE_GL_NOTICE.test(message.text())) return;
    if (type === "error" || type === "warning") {
      problems.push(`${type}: ${message.text()}`);
    }
  });
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  return problems;
}

/**
 * Opens a page and goes down it once. Links are prefetched when they come into
 * view, so a request that fails below the fold shows up too. Ends at the top,
 * with the colours at rest: back over the dark first screen of the home page
 * the header changes its colours in 200 ms (HeaderBar), a frame or two after
 * the scroll, and a check of the contrast would catch a colour on its way.
 * It did once in sixteen runs, since the 3D scene gets ready while the page
 * stands and so keeps the page busy at this very moment (session 76).
 */
export async function openAndScroll(page: Page, path: string) {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  });
  // The prefetches start right after the links come into view.
  await page.waitForTimeout(500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(async () => {
    const frame = () =>
      new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    await frame();
    await frame();
    await frame();
    await Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation instanceof CSSTransition)
        .map((transition) => transition.finished.catch(() => undefined)),
    );
  });
}

/*
 * Motion (data-motion, AGENTS.md rule 13) keeps a block below the window
 * out of sight until it comes in, and shows the first screen, a block
 * that has just come in or the next step of a form half faded for half a
 * second; axe would skip the one and measure the contrast of the passing
 * state of the other. Here axe sees every block of the page as it comes to
 * rest instead: the animations are held at their end and what waits is
 * shown while it runs. Reduced motion would do it too, but it also swaps
 * the 3D scene for its picture, so the page under test would change.
 *
 * What a visitor has on the screen with motion running, as the page opens
 * and after a scroll to its end, is checked by tests/e2e/motion-axe.spec.ts
 * (axeViolationsAsSeen).
 */
const MOTION_AT_REST = `
  [data-motion], [data-motion] > * { animation: none !important; }
  [data-motion-state] { opacity: 1 !important; translate: none !important; }
`;

/** axe's findings, one line each: "rule: targets". */
const lines = (
  violations: Awaited<ReturnType<AxeBuilder["analyze"]>>["violations"],
): string[] =>
  violations.map(
    ({ id, nodes }) =>
      `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`,
  );

/**
 * The axe violations of the open page with every block at rest and shown
 * (MOTION_AT_REST), one line each: "rule: targets".
 */
export async function axeViolations(page: Page): Promise<string[]> {
  const rest = await page.addStyleTag({ content: MOTION_AT_REST });
  const { violations } = await new AxeBuilder({ page })
    .withTags(AXE_TAGS)
    .analyze();
  await rest.evaluate((style) => style.parentNode?.removeChild(style));

  return lines(violations);
}

/**
 * The axe violations of the open page as the visitor has it now, with
 * motion running: nothing is held or shown for the check. A block that is
 * half faded at this moment fails the contrast of its text.
 */
export async function axeViolationsAsSeen(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(AXE_TAGS)
    .analyze();
  return lines(violations);
}
