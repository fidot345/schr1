/*
 * Measures how the home page brings its 3D scene (docs/upgrade-brief.md,
 * merge condition A1), against a production server that is already running:
 *
 *   node scripts/measure-scene.mjs http://localhost:3100 [--loaf] [--idle=10]
 *     [--size=1920x1080] [--gpu] [--slow=4] [--browser=firefox]
 *     [--software | --no-webgl] [--shots=<folder>]
 *
 * For each window size it opens the home page, waits without scrolling and
 * then scrolls down with the wheel at 300 px a second, through the pinned
 * panel of the scene to its end. On the way the wheel rests once, as a
 * reader's does: the scene gets ready only while the page stands (session
 * 76), so the scroll waits half a screen before the section until the
 * scene is drawn. It reports
 * - whether the 3D code was fetched and a canvas made before the first scroll;
 * - every long task (over 50 ms), before the first scroll and during it;
 * - when the 3D code, the canvas and the drawn scene came, and whether the
 *   scene had replaced the still picture when the panel reached the top of
 *   the window (where it pins);
 * - while the panel is pinned: the frames of the page and in how many of
 *   them the scene drew, the frame rate of the page, the long tasks, and
 *   what the scene told the console about its frame rate and detail
 *   (docs/upgrade-brief.md, merge condition A2, part 1);
 * - where the still picture stands in for the scene (reduced motion, no
 *   WebGL 2, WebGL drawn without a graphics card): the picture, how many
 *   captions, that there is no canvas and no pin, and whether the 3D code
 *   was fetched all the same. The scroll then goes on past the section.
 * --loaf adds, for each long frame, the scripts that took the time.
 * --size measures one window size only. --gpu lets the headless browser
 * use the graphics card of the machine; without it WebGL is drawn in
 * software, as on a server without a graphics card.
 * --slow=4 slows the processor of the page four times from the moment the
 * panel pins: the frames fall short then, and a scene that measures its
 * frame rate during the scroll steps down and says so on the console.
 * --browser=firefox or --browser=webkit measures in that browser instead
 * of Chromium (session 72). Headless Firefox draws WebGL with the graphics
 * card of the machine by itself; Playwright's WebKit hides what draws it
 * ("Apple GPU"). Long tasks are told by Chromium only, and --slow needs it.
 * --software makes the browser draw WebGL without a graphics card, or say
 * so: Firefox is switched to the WARP of Windows, Chromium is left without
 * --gpu, WebKit is given the name of a software renderer. --no-webgl takes
 * WebGL away: by a setting in Firefox, by a canvas that gives no context in
 * the others.
 * --shots=<folder> saves the window as the panel pins, halfway through the
 * pin and at its end, or with the still picture in view. Each picture holds
 * the scroll up, so a run with --shots shows what the visitor sees and is
 * no measure of pace: the summary and the JSON (withPictures) say so.
 * In Firefox and WebKit the long tasks are null in the JSON and left out
 * of the summary, and --slow is refused.
 * The result is printed as JSON, a summary for people before it on stderr.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium, firefox, webkit } from "@playwright/test";

const SIZES = [
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 390, height: 844 },
];

/** Wheel steps of 30 px every 100 ms: 300 px a second. */
const STEP = { pixels: 30, every: 100 };
/** A scroll that never reaches the end of the pinned panel stops here, in ms. */
const SCROLL_LIMIT = 60_000;
/** The reader's rest before the section ends here at the latest, in ms. */
const REST_LIMIT = 15_000;

const args = process.argv.slice(2);
const base = args.find((arg) => arg.startsWith("http"));
const withFrames = args.includes("--loaf");
const idleSeconds = Number(
  args.find((arg) => arg.startsWith("--idle="))?.slice(7) ?? 10,
);
const only = args.find((arg) => arg.startsWith("--size="))?.slice(7);
const withGraphicsCard = args.includes("--gpu");
const slow = Number(
  args.find((arg) => arg.startsWith("--slow="))?.slice(7) ?? 1,
);
const browserName =
  args.find((arg) => arg.startsWith("--browser="))?.slice(10) ?? "chromium";
const software = args.includes("--software");
const noWebGL = args.includes("--no-webgl");
const shots = args.find((arg) => arg.startsWith("--shots="))?.slice(8);
if (!base) {
  console.error("usage: node scripts/measure-scene.mjs <base url> [--loaf]");
  process.exit(1);
}
/** Long tasks and the slowed processor are Chromium's alone. */
const tellsTasks = browserName === "chromium";
if (slow > 1 && !tellsTasks) {
  console.error("--slow needs Chromium: the other browsers cannot be slowed");
  process.exit(1);
}

/**
 * Runs in the page before its scripts: collects long tasks and long frames,
 * and every frame of the page with whether WebGL drew anything since the
 * frame before it (`paints`).
 */
function observe() {
  const tasks = [];
  const frames = [];
  const paints = [];
  let drew = false;
  for (const name of [
    "drawArrays",
    "drawElements",
    "drawArraysInstanced",
    "drawElementsInstanced",
    "drawRangeElements",
  ]) {
    const draw = window.WebGL2RenderingContext?.prototype[name];
    if (!draw) continue;
    WebGL2RenderingContext.prototype[name] = function (...args) {
      drew = true;
      return draw.apply(this, args);
    };
  }
  requestAnimationFrame(function frame(now) {
    paints.push({ at: now, scene: drew });
    drew = false;
    requestAnimationFrame(frame);
  });
  // Firefox and WebKit tell no long tasks, and Firefox warns when asked.
  const told = PerformanceObserver.supportedEntryTypes ?? [];
  if (told.includes("longtask")) {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        tasks.push({
          start: Math.round(entry.startTime),
          duration: Math.round(entry.duration),
        });
      }
    }).observe({ type: "longtask", buffered: true });
  }
  if (!told.includes("long-animation-frame")) {
    Object.assign(window, { sceneMeasure: { tasks, frames, paints } });
    return;
  }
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
  Object.assign(window, { sceneMeasure: { tasks, frames, paints } });
}

/** What the section of the scene shows now, and where its panel stands. */
function readScene() {
  const section = document.querySelector(
    'section[aria-labelledby="szene-titel"]',
  );
  if (!section) return null;
  // The run the browser holds the panel over (position: sticky, session
  // 77) as this window lays it out, and what it holds: the element before it.
  const run = [...section.querySelectorAll("[data-scene-run]")].find(
    (element) => element.getClientRects().length > 0,
  );
  const pinned = run?.previousElementSibling ?? null;
  return {
    now: Math.round(performance.now()),
    scrollY: Math.round(window.scrollY),
    panelTop: pinned ? Math.round(pinned.getBoundingClientRect().top) : null,
    // How much of the pinned scroll is left, in px: the panel lets go at 0.
    pinLeft:
      run && pinned
        ? Math.round(run.getBoundingClientRect().bottom - pinned.offsetHeight)
        : null,
    spacer: run !== undefined,
    canvas: section.querySelector("canvas") !== null,
    picture: section.querySelector("[data-scene-picture]") !== null,
    // The panel of the scene marks its current step, the still picture none.
    marked: section.querySelector("ol > li[aria-current]") !== null,
    captions: section.querySelectorAll("ol > li").length,
    sectionBottom: Math.round(section.getBoundingClientRect().bottom),
  };
}

/**
 * The graphics card or software renderer WebGL draws with, as the browser
 * names it. Firefox tells it as RENDERER and warns when the extension is
 * asked for; Chrome and Safari tell it through the extension only.
 */
function readRenderer() {
  const context = document.createElement("canvas").getContext("webgl2");
  if (!context) return "no WebGL 2";
  let renderer = String(context.getParameter(context.RENDERER));
  if (renderer === "WebKit WebGL") {
    const info = context.getExtension("WEBGL_debug_renderer_info");
    if (info) renderer = context.getParameter(info.UNMASKED_RENDERER_WEBGL);
  }
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return String(renderer);
}

/** For addInitScript: WebGL names a software renderer as what draws it. */
function nameSoftwareRenderer() {
  const NAME = "Software Renderer (measure-scene.mjs)";
  const getParameter = WebGL2RenderingContext.prototype.getParameter;
  WebGL2RenderingContext.prototype.getParameter = function (name) {
    if (name === 0x9246 || name === 0x1f01) return NAME;
    return getParameter.call(this, name);
  };
}

/** For addInitScript: no canvas gives a WebGL context. */
function takeWebGLAway() {
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    if (/webgl/.test(kind)) return null;
    return getContext.call(this, kind, ...rest);
  };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function measure(browser, { width, height }) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  await page.addInitScript(observe);
  // Firefox is switched by its own settings (see the launch below).
  if (browserName !== "firefox") {
    if (noWebGL) await page.addInitScript(takeWebGLAway);
    else if (software && browserName === "webkit") {
      await page.addInitScript(nameSoftwareRenderer);
    }
  }
  const shoot = async (name) => {
    if (!shots) return;
    mkdirSync(shots, { recursive: true });
    await page.screenshot({
      path: join(shots, `${browserName}-${width}x${height}-${name}.png`),
    });
  };
  const everything = [];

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
  const notes = [];
  page.on("console", (message) => {
    everything.push(`${message.type()}: ${message.text()}`);
    if (["error", "warning"].includes(message.type())) {
      problems.push(`${message.type()}: ${message.text()}`);
    }
    if (message.text().startsWith("[wardrobe-scene]")) {
      notes.push({ type: message.type(), text: message.text(), at: null });
      const note = notes[notes.length - 1];
      page
        .evaluate(() => Math.round(performance.now()))
        .then((at) => {
          note.at = at;
        })
        .catch(() => {});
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
  const marks = {
    canvas: null,
    drawn: null,
    spacer: null,
    pinned: null,
    released: null,
  };
  let atPin = null;
  let still = null;
  const session =
    slow > 1 && browserName === "chromium"
      ? await context.newCDPSession(page)
      : null;
  let halfway = false;
  // How long the wheel rested for the scene, in ms; null if it never did.
  let rested = null;
  const started = Date.now();
  let next = started;
  while (Date.now() - started - (rested ?? 0) < SCROLL_LIMIT) {
    await page.mouse.wheel(0, STEP.pixels);
    let state = await page.evaluate(readScene);
    // The reader's rest: once, half a screen before the panel of the scene,
    // until the scene is drawn or the still picture has taken its place.
    if (
      rested === null &&
      state?.marked &&
      !(state.canvas && !state.picture) &&
      state.panelTop !== null &&
      state.panelTop <= height * 1.5
    ) {
      const since = Date.now();
      while (Date.now() - since < REST_LIMIT) {
        await sleep(100);
        state = await page.evaluate(readScene);
        if (!state?.marked) break;
        if (state.canvas) marks.canvas ??= state.now;
        if (state.canvas && !state.picture) break;
      }
      rested = Date.now() - since;
      next = Date.now();
    }
    if (state) {
      if (state.canvas) marks.canvas ??= state.now;
      if (state.canvas && !state.picture) marks.drawn ??= state.now;
      if (state.spacer) marks.spacer ??= state.now;
      // The panel of the scene, not the still picture that may stand there.
      const panel = state.marked || state.spacer;
      if (panel && state.panelTop !== null && state.panelTop <= 0 && !atPin) {
        marks.pinned = state.now;
        atPin = state;
        await session?.send("Emulation.setCPUThrottlingRate", { rate: slow });
        await shoot("1-pinned");
      }
      if (atPin && !halfway && state.pinLeft < atPin.pinLeft / 2) {
        halfway = true;
        await shoot("2-halfway");
      }
      if (atPin && state.pinLeft !== null && state.pinLeft <= 0) {
        marks.released = state.now;
        await shoot("3-end");
        break;
      }
      // The still picture in place of the panel: nothing to pin, on past it.
      if (!state.marked && !state.spacer) {
        still = { ...state, since: still?.since ?? state.now };
        // Once, with the picture at the top of the window.
        if (!halfway && state.panelTop !== null && state.panelTop <= 80) {
          halfway = true;
          await shoot("still");
        }
        if (state.sectionBottom < 0) break;
      }
    }
    // A picture (--shots) holds the scroll up: no burst of late steps after.
    next = Math.max(next + STEP.every, Date.now());
    await sleep(Math.max(0, next - Date.now()));
  }
  const atEnd = await page.evaluate(readScene);
  // What the page said, before this script asks the browser itself.
  const said = [...everything];
  const told = [...problems];
  const renderer = await page.evaluate(readRenderer);
  const { tasks, frames, paints } = await page.evaluate(
    () => window.sceneMeasure,
  );
  await context.close();

  // While the panel is pinned and the scroll moves the scene.
  const whilePinned = (at) =>
    marks.pinned !== null &&
    marks.released !== null &&
    at >= marks.pinned &&
    at <= marks.released;
  const pinnedPaints = paints.filter((paint) => whilePinned(paint.at));
  const pinnedTasks = tasks.filter((task) => whilePinned(task.start));
  const seconds =
    pinnedPaints.length > 1
      ? (pinnedPaints[pinnedPaints.length - 1].at - pinnedPaints[0].at) / 1000
      : 0;
  const sceneFrames = pinnedPaints.filter((paint) => paint.scene).length;
  const pinned =
    seconds > 0
      ? {
          seconds: Math.round(seconds * 10) / 10,
          pageFrames: pinnedPaints.length,
          sceneFrames,
          sceneShare:
            Math.round((sceneFrames / pinnedPaints.length) * 1000) / 10,
          pageFps: Math.round(((pinnedPaints.length - 1) / seconds) * 10) / 10,
          longestTask: tellsTasks
            ? Math.max(0, ...pinnedTasks.map((task) => task.duration))
            : null,
          tasksOver50: tellsTasks
            ? pinnedTasks.map((task) => task.duration)
            : null,
          slowedBy: slow,
          // Pictures taken on the way stall the scroll: no measure of pace.
          withPictures: Boolean(shots),
        }
      : null;

  const relative = (at) => (at === null ? null : at - firstScroll);
  const phase = (entries, during) =>
    entries.filter((entry) => entry.start >= firstScroll === during);
  const result = {
    size: `${width}x${height}`,
    renderer,
    idle,
    // null where the browser tells no long tasks (Firefox, WebKit).
    longTasksBeforeScroll: tellsTasks ? phase(tasks, false) : null,
    longTasksWhileScrolling: tellsTasks
      ? phase(tasks, true).map((task) => ({
          ...task,
          start: task.start - firstScroll,
        }))
      : null,
    // Milliseconds from the first wheel step.
    sceneCodeAt: relative(sceneCode?.at ?? null),
    sceneCodeBytes: sceneCode?.bytes ?? null,
    canvasAt: relative(marks.canvas),
    sceneDrawnAt: relative(marks.drawn),
    // The reader's rest before the section, in ms.
    rested,
    panelPinsAt: relative(marks.pinned),
    sceneDrawnWhenPanelPins: atPin ? atPin.canvas && !atPin.picture : null,
    sceneDrawnAtEnd: atEnd ? atEnd.canvas && !atEnd.picture : null,
    sceneCodeFetched: sceneCode !== null,
    // The still picture in place of the scene, as last seen on the way past it.
    still: still
      ? {
          since: relative(still.since),
          picture: still.picture,
          captions: still.captions,
          canvas: still.canvas,
          pinned: still.spacer,
        }
      : null,
    pinned,
    // What the scene said, with the time from the first wheel step.
    notes: notes.map((note) => ({
      ...note,
      at: relative(note.at),
      whilePinned: note.at !== null && whilePinned(note.at),
    })),
    console: told,
    // Every line of the console, whatever its kind.
    everything: said,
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

const launch = {
  chromium: () =>
    chromium.launch(
      withGraphicsCard && !software
        ? {
            args: [
              "--enable-gpu",
              "--use-angle=d3d11",
              "--ignore-gpu-blocklist",
            ],
          }
        : {},
    ),
  firefox: () =>
    firefox.launch({
      firefoxUserPrefs: {
        ...(software ? { "webgl.angle.force-warp": true } : {}),
        ...(noWebGL ? { "webgl.disabled": true } : {}),
      },
    }),
  webkit: () => webkit.launch(),
}[browserName];
if (!launch) {
  console.error(`unknown browser: ${browserName}`);
  process.exit(1);
}
const browser = await launch();
const results = [];
for (const size of SIZES) {
  if (only && only !== `${size.width}x${size.height}`) continue;
  const result = await measure(browser, size);
  results.push(result);
  const longest = (tasks) =>
    tasks.length ? Math.max(...tasks.map((task) => task.duration)) : 0;
  console.error(
    [
      `${browserName} ${result.size} (${result.renderer})`,
      `before scroll: 3D code ${result.idle.sceneCodeFetched ? "FETCHED" : "not fetched"}, canvas ${result.idle.canvas ? "THERE" : "none"}${tellsTasks ? `, longest task ${longest(result.longTasksBeforeScroll)} ms` : ""}`,
      tellsTasks
        ? `scrolling: longest task ${longest(result.longTasksWhileScrolling)} ms, tasks over 50 ms: ${
            result.longTasksWhileScrolling
              .map((task) => `${task.duration}@${task.start}`)
              .join(" ") || "none"
          }`
        : "long tasks: not measured, this browser does not tell them",
      `3D code at ${result.sceneCodeAt} ms, canvas at ${result.canvasAt} ms, scene drawn at ${result.sceneDrawnAt} ms${result.rested === null ? "" : ` (the wheel rested ${result.rested} ms for it)`}, panel pins at ${result.panelPinsAt} ms: scene ${result.sceneDrawnWhenPanelPins ? "drawn" : "NOT drawn"} then`,
      result.still
        ? `THE STILL PICTURE instead of the scene, from ${result.still.since} ms: picture ${result.still.picture ? "there" : "MISSING"}, ${result.still.captions} captions, canvas ${result.still.canvas ? "THERE" : "none"}, ${result.still.pinned ? "PINNED" : "nothing pinned"}, 3D code ${result.sceneCodeFetched ? "FETCHED" : "not fetched"}`
        : result.pinned
          ? `pinned for ${result.pinned.seconds} s${slow > 1 ? `, processor slowed ${slow} times` : ""}: ${result.pinned.pageFrames} frames of the page (${result.pinned.pageFps} a second), the scene drew in ${result.pinned.sceneFrames} of them (${result.pinned.sceneShare} %)${tellsTasks ? `, longest task ${result.pinned.longestTask} ms` : ""}${shots ? "; pictures were taken on the way and held the scroll up: not a measure of pace" : ""}`
          : "the panel was not pinned to its end",
      `console errors and warnings: ${result.console.length}; the scene said: ${
        result.notes
          .map(
            (note) =>
              `${note.whilePinned ? "[pinned] " : ""}${note.text.replace("[wardrobe-scene] ", "")}`,
          )
          .join(" | ") || "nothing"
      }`,
    ].join("\n  "),
  );
}
await browser.close();
console.log(JSON.stringify(results, null, 2));
