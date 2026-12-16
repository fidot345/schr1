/*
 * Measures how the home page brings its 3D scene (docs/upgrade-brief.md,
 * merge condition A1), against a production server that is already running:
 *
 *   node scripts/measure-scene.mjs http://localhost:3100 [--loaf] [--idle=10]
 *     [--size=1920x1080] [--gpu]
 *
 * For each window size it opens the home page, waits without scrolling and
 * then scrolls down with the wheel at 300 px a second, until the panel of
 * the scene has been pinned for a while. It reports
 * - whether the 3D code was fetched and a canvas made before the first scroll;
 * - every long task (over 50 ms), before the first scroll and during it;
 * - when the 3D code, the canvas and the drawn scene came, and whether the
 *   scene had replaced the still picture when the panel reached the top of
 *   the window (where it pins).
 * --loaf adds, for each long frame, the scripts that took the time.
 * --size measures one window size only. --gpu lets the headless browser
 * use the graphics card of the machine; without it WebGL is drawn in
 * software, as on a server without a graphics card.
 * The result is printed as JSON, a summary for people before it on stderr.
 */
import { chromium } from "@playwright/test";

const SIZES = [
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 390, height: 844 },
];

/** Wheel steps of 30 px every 100 ms: 300 px a second. */
const STEP = { pixels: 30, every: 100 };
/** How long the scroll goes on after the panel has reached the top, in ms. */
const AFTER_PIN = 4000;
/** A scroll that never reaches the panel stops here, in ms. */
const SCROLL_LIMIT = 60_000;

const args = process.argv.slice(2);
const base = args.find((arg) => arg.startsWith("http"));
const withFrames = args.includes("--loaf");
const idleSeconds = Number(
  args.find((arg) => arg.startsWith("--idle="))?.slice(7) ?? 10,
);
const only = args.find((arg) => arg.startsWith("--size="))?.slice(7);
const withGraphicsCard = args.includes("--gpu");
if (!base) {
  console.error("usage: node scripts/measure-scene.mjs <base url> [--loaf]");
  process.exit(1);
}

/** Runs in the page before its scripts: collects long tasks and long frames. */
function observe() {
  const tasks = [];
  const frames = [];
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      tasks.push({
        start: Math.round(entry.startTime),
        duration: Math.round(entry.duration),
      });
    }
  }).observe({ type: "longtask", buffered: true });
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        frames.push({
          start: Math.round(entry.startTime),
          duration: Math.round(entry.duration),
          blocking: Math.round(entry.blockingDuration),
          scripts: entry.scripts.map((script) => ({
            duration: Math.round(script.duration),
            invoker: script.invoker,
            source: `${script.sourceURL.split("/").pop()}:${script.sourceFunctionName}`,
          })),
        });
      }
    }).observe({ type: "long-animation-frame", buffered: true });
  } catch {
    // A browser without long animation frames reports long tasks only.
  }
  Object.assign(window, { sceneMeasure: { tasks, frames } });
}

/** What the section of the scene shows now, and where its panel stands. */
function readScene() {
  const section = document.querySelector(
    'section[aria-labelledby="szene-titel"]',
  );
  if (!section) return null;
  const desktop = window.matchMedia("(width >= 48rem)").matches;
  const spacer = section.querySelector(".pin-spacer");
  const panel = desktop
    ? section.querySelector(":scope > div")
    : section.querySelector('div[class*="h-svh"][class*="md:contents"]');
  const pinned = spacer ?? panel;
  return {
    now: Math.round(performance.now()),
    scrollY: Math.round(window.scrollY),
    panelTop: pinned ? Math.round(pinned.getBoundingClientRect().top) : null,
    spacer: spacer !== null,
    canvas: section.querySelector("canvas") !== null,
    picture: section.querySelector(".visual-frame") !== null,
  };
}

/** The graphics card or software renderer WebGL draws with, as the browser names it. */
function readRenderer() {
  const context = document.createElement("canvas").getContext("webgl2");
  const info = context?.getExtension("WEBGL_debug_renderer_info");
  const renderer = info
    ? context.getParameter(info.UNMASKED_RENDERER_WEBGL)
    : "unknown";
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return String(renderer);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function measure(browser, { width, height }) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await page.addInitScript(observe);

  // The 3D code is the script that holds three's renderer.
  let sceneCode = null;
  const scripts = [];
  page.on("response", async (response) => {
    if (response.request().resourceType() !== "script") return;
    const at = await page
      .evaluate(() => Math.round(performance.now()))
      .catch(() => null);
    scripts.push(response.url());
    const body = await response.text().catch(() => "");
    if (body.includes("WebGLRenderer")) {
      sceneCode ??= { at, bytes: (await response.body()).length };
    }
  });
  const problems = [];
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) {
      problems.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));

  await page.goto(`${base}/`, { waitUntil: "load" });
  await sleep(idleSeconds * 1000);
  const atRest = await page.evaluate(readScene);
  const idle = {
    seconds: idleSeconds,
    sceneCodeFetched: sceneCode !== null,
    canvas: atRest?.canvas ?? false,
    scripts: scripts.length,
  };

  // Down with the wheel, from outside the page: a busy page cannot slow it.
  await page.mouse.move(width / 2, height / 2);
  const firstScroll = await page.evaluate(() => Math.round(performance.now()));
  const marks = { canvas: null, drawn: null, spacer: null, pinned: null };
  let atPin = null;
  const started = Date.now();
  let next = started;
  while (Date.now() - started < SCROLL_LIMIT) {
    await page.mouse.wheel(0, STEP.pixels);
    const state = await page.evaluate(readScene);
    if (state) {
      if (state.canvas) marks.canvas ??= state.now;
      if (state.canvas && !state.picture) marks.drawn ??= state.now;
      if (state.spacer) marks.spacer ??= state.now;
      if (state.panelTop !== null && state.panelTop <= 0 && !atPin) {
        marks.pinned = state.now;
        atPin = state;
      }
      if (atPin && state.now - atPin.now > AFTER_PIN) break;
    }
    next += STEP.every;
    await sleep(Math.max(0, next - Date.now()));
  }
  const atEnd = await page.evaluate(readScene);
  const renderer = await page.evaluate(readRenderer);
  const { tasks, frames } = await page.evaluate(() => window.sceneMeasure);
  await context.close();

  const relative = (at) => (at === null ? null : at - firstScroll);
  const phase = (entries, during) =>
    entries.filter((entry) => entry.start >= firstScroll === during);
  const result = {
    size: `${width}x${height}`,
    renderer,
    idle,
    longTasksBeforeScroll: phase(tasks, false),
    longTasksWhileScrolling: phase(tasks, true).map((task) => ({
      ...task,
      start: task.start - firstScroll,
    })),
    // Milliseconds from the first wheel step.
    sceneCodeAt: relative(sceneCode?.at ?? null),
    sceneCodeBytes: sceneCode?.bytes ?? null,
    canvasAt: relative(marks.canvas),
    sceneDrawnAt: relative(marks.drawn),
    panelPinsAt: relative(marks.pinned),
    sceneDrawnWhenPanelPins: atPin ? atPin.canvas && !atPin.picture : null,
    sceneDrawnAtEnd: atEnd ? atEnd.canvas && !atEnd.picture : null,
    console: problems,
  };
  if (withFrames) {
    result.longFrames = frames.map((frame) => ({
      ...frame,
      start: frame.start - firstScroll,
      scripts: frame.scripts.filter((script) => script.duration >= 10),
    }));
  }
  return result;
}

const browser = await chromium.launch(
  withGraphicsCard
    ? { args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"] }
    : {},
);
const results = [];
for (const size of SIZES) {
  if (only && only !== `${size.width}x${size.height}`) continue;
  const result = await measure(browser, size);
  results.push(result);
  const longest = (tasks) =>
    tasks.length ? Math.max(...tasks.map((task) => task.duration)) : 0;
  console.error(
    [
      `${result.size} (${result.renderer})`,
      `before scroll: 3D code ${result.idle.sceneCodeFetched ? "FETCHED" : "not fetched"}, canvas ${result.idle.canvas ? "THERE" : "none"}, longest task ${longest(result.longTasksBeforeScroll)} ms`,
      `scrolling: longest task ${longest(result.longTasksWhileScrolling)} ms, tasks over 50 ms: ${
        result.longTasksWhileScrolling
          .map((task) => `${task.duration}@${task.start}`)
          .join(" ") || "none"
      }`,
      `3D code at ${result.sceneCodeAt} ms, canvas at ${result.canvasAt} ms, scene drawn at ${result.sceneDrawnAt} ms, panel pins at ${result.panelPinsAt} ms: scene ${result.sceneDrawnWhenPanelPins ? "drawn" : "NOT drawn"} then`,
    ].join("\n  "),
  );
}
await browser.close();
console.log(JSON.stringify(results, null, 2));
