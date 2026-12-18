/*
 * Measures a scroll the way a visitor with a mouse makes it (session 76):
 * the installed Google Chrome with a fresh profile and none of the switches
 * of a test browser, its window maximized on this display, the pointer over
 * the page, and the wheel turned by Windows itself (SendInput, through
 * scripts/wheel-input.ps1) — single notches first, then series of them,
 * down the page, back up and down again. Against a server that is running:
 *
 *   node scripts/measure-wheel.mjs http://localhost:3200
 *     [--pages=/,/leistungen,/referenzen,/ueber-uns] [--label=<text>]
 *     [--passes=down1,up,down2 | top]   top: a short pass over the top
 *     [--trace=light|deep] [--out=<folder>] [--keep-trace] [--timeline]
 *     [--query=<text added to each address, such as lab=...>]
 *     [--pause=<ms>]   a reader: the wheel rests this long after every
 *                      three series (the page comes to a stand)
 *     [--rest=<ms before the first notch, 3000>]
 *     [--minimize=<program>]   its windows are minimized for the run
 *     [--css=<rules>] [--script=<file>] [--chrome=<switches>]   experiments
 *
 * Why not the wheel of Playwright: that one is made inside the browser and
 * each notch waited for the page (scripts/measure-scroll.mjs). Sessions 74
 * and 75 measured «almost perfect» with it while Fedor saw the page jerk:
 * they counted the frames the page made (requestAnimationFrame), and the
 * page makes them all; the frames are late further on, in the graphics
 * process of Chrome.
 *
 * What is counted, for every stretch in which the page moves faster than
 * 2 px a refresh:
 * - the frames as the display got them, from the trace of Chrome (the
 *   Frames track of DevTools reads the same events, PipelineReporter):
 *   presented with the page's new place, presented without it ("partial")
 *   or dropped;
 * - the gaps between two frames that showed the page at a new place: one
 *   refresh apart is smooth, two or more is a jerk the eye can see
 *   ("shown on time" is the share of refreshes that brought a new place);
 * - in how many refreshes a frame reached the display (1, 2 or 3): a
 *   stretch that hops between them is where the jerks come from;
 * - how long the graphics process stood in the swap of each frame
 *   (DXGI Present): over 10 ms there is no room left before the refresh;
 * - the page's own frames, its long animation frames with their scripts,
 *   style and layout, and the tasks of its main thread over 16 ms.
 * It also notes what the page loaded and when (the 3D chunk, the wood),
 * whether the document is wider than the window, and with --timeline the
 * run second by second.
 *
 * The measurement is only as quiet as the laptop: a terminal that repaints
 * a spinner uses the graphics card too. --minimize=wezterm-gui takes the
 * terminal the run was started from off the screen.
 *
 * The result goes to <out>/<label>-<page>.json, a summary to the console.
 */
import { spawn } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const option = (name) =>
  args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const flag = (name) => args.includes(`--${name}`);
const base = args.find((arg) => arg.startsWith("http"));
if (!base) {
  console.error("usage: node scripts/measure-wheel.mjs <base url> [options]");
  process.exit(1);
}
const pages = (option("pages") ?? "/,/leistungen,/referenzen,/ueber-uns").split(
  ",",
);
const label = option("label") ?? "run";
const depth = option("trace") ?? "light";
const outFolder = option("out") ?? "docs/screenshots/s76/wheel";
const query = option("query") ?? "";
const pause = Number(option("pause") ?? 0);
const rest = Number(option("rest") ?? 3000);
const keepTrace = flag("keep-trace");
const passes = (option("passes") ?? "down1,up,down2").split(",");
/** One more style sheet for the page, for an experiment from outside. */
const extraCss = option("css");
/** A script for the page, run before its own, for an experiment. */
const extraScript = option("script");
/**
 * Programs whose windows are minimized for the time of a run:
 * --minimize=wezterm-gui. A terminal that repaints a spinner five times a
 * second takes frames from the browser on this laptop, and the terminal
 * the measurement is started from does exactly that.
 */
const minimize = (option("minimize") ?? "").split(",").filter(Boolean);
/** More switches for Chrome, for an experiment: --chrome=--a,--b */
const chromeSwitches = (option("chrome") ?? "").split(",").filter(Boolean);

/** What the trace records. "deep" adds every task of every process. */
const CATEGORIES = {
  light: [
    "benchmark",
    "cc",
    "viz",
    "input",
    "latencyInfo",
    "devtools.timeline",
    "disabled-by-default-devtools.timeline.frame",
    "blink.user_timing",
    "loading",
  ],
  deep: [
    "benchmark",
    "cc",
    "viz",
    "gpu",
    "input",
    "latencyInfo",
    "devtools.timeline",
    "disabled-by-default-devtools.timeline",
    "disabled-by-default-devtools.timeline.frame",
    "blink.user_timing",
    "loading",
    "toplevel",
    "v8",
    "blink",
  ],
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const round = (value, digits = 1) =>
  Math.round(value * 10 ** digits) / 10 ** digits;

/** Runs in the page before its scripts. */
function observe() {
  const places = [];
  const frames = [];
  const longFrames = [];
  const wheels = [];
  addEventListener(
    "scroll",
    () => places.push([performance.now(), window.scrollY]),
    { passive: true },
  );
  addEventListener(
    "wheel",
    (event) => wheels.push([performance.now(), event.deltaY, event.timeStamp]),
    { passive: true, capture: true },
  );
  requestAnimationFrame(function frame(now) {
    frames.push(now);
    requestAnimationFrame(frame);
  });
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        longFrames.push({
          start: entry.startTime,
          duration: entry.duration,
          blocking: entry.blockingDuration,
          renderStart: entry.renderStart,
          styleAndLayoutStart: entry.styleAndLayoutStart,
          firstUIEvent: entry.firstUIEventTimestamp,
          scripts: entry.scripts.map((script) => ({
            duration: script.duration,
            forced: script.forcedStyleAndLayoutDuration,
            invoker: script.invoker,
            invokerType: script.invokerType,
            source: `${script.sourceURL.split("/").pop()?.slice(0, 48)}:${script.sourceFunctionName}`,
          })),
        });
      }
    }).observe({ type: "long-animation-frame", buffered: true });
  } catch {
    // A browser without long animation frames: the trace still has tasks.
  }
  // Moments of the page's own life, for the timeline: the canvas of the
  // 3D scene comes and goes.
  const marks = [];
  let canvas = false;
  addEventListener("DOMContentLoaded", () => {
    new MutationObserver(() => {
      const now = document.querySelector("canvas") !== null;
      if (now === canvas) return;
      canvas = now;
      marks.push([performance.now(), now ? "canvas in" : "canvas out"]);
    }).observe(document.body, { childList: true, subtree: true });
  });
  const mark = performance.mark("wheel-sync");
  Object.assign(window, {
    wheelMeasure: {
      places,
      frames,
      longFrames,
      wheels,
      marks,
      sync: mark.startTime,
    },
  });
}

/** The pointer and the wheel of Windows. */
function startInput() {
  const child = spawn(
    "powershell.exe",
    [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      join(here, "wheel-input.ps1"),
    ],
    { stdio: ["pipe", "pipe", "inherit"] },
  );
  let waiting = null;
  let buffer = "";
  child.stdout.on("data", (chunk) => {
    buffer += chunk.toString();
    let end = buffer.indexOf("\n");
    while (end >= 0) {
      const line = buffer.slice(0, end).trim();
      buffer = buffer.slice(end + 1);
      if (line && waiting) {
        const resolve = waiting;
        waiting = null;
        resolve(line);
      }
      end = buffer.indexOf("\n");
    }
  });
  const answer = () =>
    new Promise((resolve) => {
      waiting = resolve;
    });
  const send = async (line) => {
    const answered = answer();
    child.stdin.write(`${line}\n`);
    return answered;
  };
  return {
    ready: answer(),
    move: (x, y) => send(`move ${Math.round(x)} ${Math.round(y)}`),
    front: () => send("front"),
    minimize: (name) => send(`minimize ${name}`),
    restore: () => send("restore"),
    under: (x, y) => send(`under ${Math.round(x)} ${Math.round(y)}`),
    /** steps: [ms from the start, notches]; negative notches scroll down. */
    plan: (steps) =>
      send(
        `plan ${steps.map(([at, n]) => `${Math.round(at)}:${n}`).join(",")}`,
      ),
    stop: () => {
      child.stdin.write("quit\n");
    },
  };
}

/** Chrome as a person starts it: a fresh profile, the window maximized. */
async function startChrome() {
  const profile = mkdtempSync(join(tmpdir(), "schr1-wheel-"));
  mkdirSync(join(profile, "Default"), { recursive: true });
  // The bookmarks bar is shown, as in Fedor's window: 1265 x 667 CSS px.
  writeFileSync(
    join(profile, "Default", "Preferences"),
    JSON.stringify({ bookmark_bar: { show_on_all_tabs: true } }),
  );
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chrome",
    headless: false,
    viewport: null,
    // None of Playwright's own switches: no "controlled by automated
    // software" bar, the sandbox, the field trials and the colour profile
    // of the installed Chrome.
    ignoreDefaultArgs: true,
    args: [
      "--remote-debugging-pipe",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--start-maximized",
      ...chromeSwitches,
      "about:blank",
    ],
  });
  return {
    context,
    close: async () => {
      await context.close().catch(() => {});
      await sleep(500);
      rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

const readState = () => ({
  y: window.scrollY,
  max: document.documentElement.scrollHeight - window.innerHeight,
  now: performance.now(),
});

/** Turns the wheel until the page stands at its end (or its top). */
async function turn(page, input, direction, shape) {
  const started = await page.evaluate(readState);
  const stretches = [];
  const sign = direction === "down" ? -1 : 1;
  const done = (state) =>
    direction === "down" ? state.y >= state.max - 2 : state.y <= 1;
  let state = started;
  let guard = 0;
  if (shape.singles > 0 && !done(state)) {
    const from = (await page.evaluate(readState)).now;
    await input.plan(
      Array.from({ length: shape.singles }, (_, index) => [
        index * shape.singleEvery,
        sign,
      ]),
    );
    await sleep(1400);
    state = await page.evaluate(readState);
    stretches.push({ kind: "singles", from, to: state.now });
  }
  const from = state.now;
  while (!done(state) && guard < (shape.plans ?? 60)) {
    guard++;
    const steps = [];
    // A few series per plan, then a look at where the page stands.
    for (let series = 0; series < 3; series++) {
      for (let notch = 0; notch < shape.series; notch++) {
        steps.push([
          series * shape.seriesEvery + notch * shape.notchEvery,
          sign,
        ]);
      }
    }
    await input.plan(steps);
    await sleep(shape.seriesEvery - shape.series * shape.notchEvery);
    if (pause > 0) await sleep(pause);
    state = await page.evaluate(readState);
  }
  // The glide after the last notch.
  await sleep(1600);
  state = await page.evaluate(readState);
  stretches.push({ kind: "series", from, to: state.now });
  return { started, ended: state, stretches, reachedEnd: done(state) };
}

/** Self time by event name on one thread of a trace, inside [from, to]. */
function selfTimes(events, from, to) {
  const names = new Map();
  const list = events
    .filter((event) => event.ph === "X" && event.dur)
    .sort((a, b) => a.ts - b.ts || b.dur - a.dur);
  const stack = [];
  const close = (entry) => {
    const self = entry.inside - entry.children;
    if (self > 0) names.set(entry.name, (names.get(entry.name) ?? 0) + self);
  };
  for (const event of list) {
    const end = event.ts + event.dur;
    while (stack.length > 0 && stack[stack.length - 1].end <= event.ts) {
      close(stack.pop());
    }
    const inside = Math.max(0, Math.min(end, to) - Math.max(event.ts, from));
    if (stack.length > 0) stack[stack.length - 1].children += inside;
    stack.push({ name: event.name, end, inside, children: 0 });
  }
  while (stack.length > 0) close(stack.pop());
  return names;
}

/** Reads Chrome's own account of the frames out of a trace. */
function readTrace(trace, sync) {
  const events = trace.traceEvents ?? trace;
  const mark = events.find(
    (event) => event.name === "wheel-sync" && /user_timing/.test(event.cat),
  );
  if (!mark) return null;
  const toPage = (ts) => sync + (ts - mark.ts) / 1000;
  const pid = mark.pid;
  const threads = new Map();
  for (const event of events) {
    if (event.ph === "M" && event.name === "thread_name") {
      threads.set(`${event.pid}:${event.tid}`, event.args.name);
    }
  }
  const mainKey = [...threads].find(
    ([key, name]) => name === "CrRendererMain" && key.startsWith(`${pid}:`),
  )?.[0];
  const mainTid = mainKey ? Number(mainKey.split(":")[1]) : null;

  const open = new Map();
  const reporters = [];
  for (const event of events) {
    if (event.name !== "PipelineReporter" || event.pid !== pid) continue;
    const id = event.id2?.local ?? event.id2?.global ?? event.id;
    if (event.ph === "b") {
      const told =
        event.args?.frame_reporter ?? event.args?.chrome_frame_reporter;
      open.set(id, { at: toPage(event.ts), told });
    } else if (event.ph === "e") {
      const reporter = open.get(id);
      if (!reporter) continue;
      open.delete(id);
      reporters.push({
        at: reporter.at,
        shownAt: toPage(event.ts),
        state: reporter.told?.state,
        smooth: reporter.told?.affects_smoothness === true,
        type: reporter.told?.frame_type,
        missing: reporter.told?.has_missing_content === true,
        told: reporter.told,
      });
    }
  }
  reporters.sort((a, b) => a.at - b.at);

  const main = events.filter(
    (event) => event.pid === pid && event.tid === mainTid,
  );
  const tasks = main
    .filter(
      (event) =>
        event.ph === "X" && event.name === "RunTask" && event.dur >= 8000,
    )
    .map((event) => {
      const end = event.ts + event.dur;
      const inside = main
        .filter(
          (child) =>
            child.ph === "X" &&
            child !== event &&
            child.ts >= event.ts &&
            child.ts + (child.dur ?? 0) <= end &&
            (child.dur ?? 0) >= 1000,
        )
        .sort((a, b) => b.dur - a.dur)
        .slice(0, 6)
        .map((child) => {
          const data = child.args?.data ?? child.args?.beginData ?? {};
          const what =
            data.type ??
            data.functionName ??
            data.url?.split("/").pop()?.slice(0, 40) ??
            "";
          return `${child.name}${what ? `(${what})` : ""} ${round(child.dur / 1000)}`;
        });
      return {
        at: toPage(event.ts),
        ms: round(event.dur / 1000),
        inside,
      };
    });
  const gpuThreads = new Set(
    [...threads]
      .filter(([, name]) => /^CrGpuMain|^VizCompositorThread/.test(name))
      .map(([key]) => key),
  );
  const gpuTasks = events
    .filter(
      (event) =>
        event.ph === "X" &&
        (event.dur ?? 0) >= 8000 &&
        gpuThreads.has(`${event.pid}:${event.tid}`) &&
        !/^(RunTask|ThreadControllerImpl|SequenceManager|Receive mojo|Closed mojo|SimpleWatcher|ThreadPool_RunTask|Scheduler::)/.test(
          event.name,
        ),
    )
    .map((event) => ({
      at: toPage(event.ts),
      ms: round(event.dur / 1000),
      name: event.name,
      thread: threads.get(`${event.pid}:${event.tid}`),
    }));
  const breakdown = (from, to) => {
    const names = selfTimes(
      main,
      mark.ts + (from - sync) * 1000,
      mark.ts + (to - sync) * 1000,
    );
    return Object.fromEntries(
      [...names]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 16)
        .map(([name, micro]) => [name, round(micro / 1000)]),
    );
  };
  // How long the GPU process stood in the swap of each frame: the call
  // returns when Windows has taken the frame, so a long one is a frame that
  // waited for the display.
  const swaps = events
    .filter(
      (event) =>
        event.ph === "X" &&
        event.name === "SkiaOutputSurfaceImplOnGpu::SwapBuffers",
    )
    .map((event) => ({ at: toPage(event.ts), ms: event.dur / 1000 }))
    .sort((a, b) => a.at - b.at);
  const decodes = events
    .filter(
      (event) =>
        event.ph === "X" &&
        /^(Decode Image|ImageDecodeTask|Decode LazyPixelRef)$/.test(event.name),
    )
    .map((event) => ({ at: toPage(event.ts), ms: round(event.dur / 1000) }));
  return { reporters, tasks, gpuTasks, breakdown, decodes, swaps, pid };
}

/**
 * The frames of one stretch as the eye got them. `places` is the page's
 * own log of its scroll, `interval` the refresh of the display in ms.
 */
function eye(reporters, places, from, to, interval) {
  const inside = reporters.filter((r) => r.at >= from && r.at <= to);
  const states = {};
  for (const r of inside) states[r.state] = (states[r.state] ?? 0) + 1;

  // The stretches in which the page really moves: its place changes from
  // one scroll event to the next, and the events follow one another.
  // A run is a row of scroll events that follow one another; its slow head
  // and tail (under 2 px a refresh: the glide fades by a pixel every few
  // frames, and a frame without a new place is no jerk there) are cut off.
  const log = places.filter(([at]) => at >= from && at <= to);
  const speedAt = (index) =>
    (Math.abs(log[index][1] - log[index - 1][1]) /
      Math.max(1, log[index][0] - log[index - 1][0])) *
    interval;
  const moving = [];
  let first = 1;
  for (let index = 1; index <= log.length; index++) {
    const broken =
      index === log.length || log[index][0] - log[index - 1][0] >= 3 * interval;
    if (!broken) continue;
    let head = first;
    let tail = index - 1;
    while (head <= tail && speedAt(head) < 2) head++;
    while (tail >= head && speedAt(tail) < 2) tail--;
    if (tail > head) moving.push([log[head - 1][0], log[tail][0]]);
    first = index + 1;
  }
  const runOf = (at) => moving.findIndex(([a, b]) => at >= a && at <= b);
  const inMotion = (at) => runOf(at) !== -1;
  const movingMs = moving.reduce((sum, [a, b]) => sum + (b - a), 0);

  const counted = inside.filter((r) => inMotion(r.at));
  const moved = { all: 0, partial: 0, dropped: 0, none: 0 };
  for (const r of counted) {
    if (r.state === "STATE_PRESENTED_ALL") moved.all++;
    else if (r.state === "STATE_PRESENTED_PARTIAL") moved.partial++;
    else if (r.state === "STATE_DROPPED") moved.dropped++;
    else moved.none++;
  }
  // The moments the display showed the page at a new place. A page that a
  // script moves is at a new place only in a frame with the main thread's
  // part; a page the browser scrolls itself (on the compositor thread) is
  // at a new place in a frame without that part too.
  // SCROLL_MAIN_THREAD is the browser's own scroll too: the compositor
  // moves the page after the main thread has seen the wheel event (a
  // listener that may cancel it is registered).
  const byCompositor = (r) =>
    r.told?.scroll_state === "SCROLL_COMPOSITOR_THREAD" ||
    r.told?.scroll_state === "SCROLL_MAIN_THREAD";
  const native = counted.filter(byCompositor).length > counted.length / 2;
  const withPlace = counted
    .filter(
      (r) =>
        r.state === "STATE_PRESENTED_ALL" ||
        (r.state === "STATE_PRESENTED_PARTIAL" && byCompositor(r)),
    )
    .sort((a, b) => a.shownAt - b.shownAt);
  // The browser's own scroll reports a frame twice (its two threads);
  // one moment of the display is one frame.
  const shown = native
    ? withPlace.filter(
        (r, index) =>
          index === 0 || r.shownAt - withPlace[index - 1].shownAt > 2,
      )
    : withPlace;
  const gaps = {};
  let jerks = 0;
  let missed = 0;
  let longest = 0;
  let unseen = 0;
  const late = [];
  for (let index = 1; index < shown.length; index++) {
    const gap = shown[index].shownAt - shown[index - 1].shownAt;
    // Not a gap of the glide: the page stood between two runs.
    if (runOf(shown[index].at) !== runOf(shown[index - 1].at)) continue;
    const slots = Math.round(gap / interval);
    if (slots === 0) {
      unseen++;
      continue;
    }
    gaps[Math.min(slots, 9)] = (gaps[Math.min(slots, 9)] ?? 0) + 1;
    if (slots >= 2) {
      jerks++;
      missed += slots - 1;
      longest = Math.max(longest, gap);
      late.push({ at: Math.round(shown[index - 1].shownAt), ms: round(gap) });
    }
  }
  const steps = Object.values(gaps).reduce((sum, n) => sum + n, 0);
  // From the start of a frame to the display, in refreshes: 1 is the best a
  // browser does; a stretch that hops between 1, 2 and 3 is the jerks.
  const waits = {};
  for (const r of shown) {
    const slots = Math.max(1, Math.round((r.shownAt - r.at) / interval));
    waits[Math.min(slots, 6)] = (waits[Math.min(slots, 6)] ?? 0) + 1;
  }
  return {
    seconds: round((to - from) / 1000),
    movingSeconds: round(movingMs / 1000),
    scrolledBy: native ? "the browser" : "a script",
    states,
    inMotion: moved,
    shownOnTime:
      steps + missed > 0 ? round((steps / (steps + missed)) * 100) : null,
    refreshesWithoutTheNewPlace: missed,
    jerks,
    unseen,
    longestGapMs: round(longest),
    gaps,
    refreshesToTheDisplay: waits,
    late: late.sort((a, b) => b.ms - a.ms).slice(0, 12),
  };
}

/** The swaps of the GPU process between two moments. */
function swapsOf(swaps, from, to) {
  const inside = swaps.filter((swap) => swap.at >= from && swap.at <= to);
  if (inside.length === 0) return { swaps: 0 };
  const sorted = inside.map((swap) => swap.ms).sort((a, b) => a - b);
  return {
    swaps: inside.length,
    meanMs: round(sorted.reduce((sum, ms) => sum + ms, 0) / sorted.length),
    medianMs: round(sorted[Math.floor(sorted.length / 2)]),
    over10: inside.filter((swap) => swap.ms > 10).length,
    over16: inside.filter((swap) => swap.ms > 16).length,
  };
}

/**
 * The run second by second: where the page was, how long the swaps stood
 * and how many frames came a refresh late. It shows what a change of the
 * numbers follows: a place of the page, a moment of the run.
 */
function timeline(read, places, marks, interval) {
  const last = Math.max(...places.map(([at]) => at), 0);
  const shown = read.reporters
    .filter((r) => r.state === "STATE_PRESENTED_ALL")
    .map((r) => r.shownAt)
    .sort((a, b) => a - b);
  const rows = [];
  for (let from = 0; from <= last; from += 1000) {
    const to = from + 1000;
    const here = places.filter(([at]) => at >= from && at < to);
    let late = 0;
    for (let index = 1; index < shown.length; index++) {
      if (shown[index] < from || shown[index] >= to) continue;
      const slots = Math.round((shown[index] - shown[index - 1]) / interval);
      if (slots >= 2 && slots <= 6) late++;
    }
    rows.push({
      second: from / 1000,
      y: here.length > 0 ? Math.round(here[here.length - 1][1]) : null,
      moved:
        here.length > 1
          ? Math.round(Math.abs(here[here.length - 1][1] - here[0][1]))
          : 0,
      ...swapsOf(read.swaps, from, to),
      late,
      marks: marks
        .filter(([at]) => at >= from && at < to)
        .map(([, name]) => name),
    });
  }
  return rows;
}

/** The page's own frames (requestAnimationFrame) in a stretch. */
function pageFrames(frames, from, to, interval) {
  const inside = frames.filter((at) => at >= from && at <= to);
  let missed = 0;
  let longest = 0;
  for (let index = 1; index < inside.length; index++) {
    const delta = inside[index] - inside[index - 1];
    missed += Math.max(0, Math.round(delta / interval) - 1);
    longest = Math.max(longest, delta);
  }
  const drawn = Math.max(0, inside.length - 1);
  return {
    frames: drawn,
    missed,
    onTime: drawn + missed > 0 ? round((drawn / (drawn + missed)) * 100) : null,
    longestMs: round(longest),
  };
}

async function measure(path) {
  const { context, close } = await startChrome();
  const input = startInput();
  await input.ready;
  const result = { page: path, label };
  try {
    await context.addInitScript(observe);
    if (extraScript) await context.addInitScript({ path: extraScript });
    if (extraCss) {
      await context.addInitScript((rules) => {
        addEventListener("DOMContentLoaded", () => {
          const sheet = document.createElement("style");
          sheet.textContent = rules;
          document.head.append(sheet);
        });
      }, extraCss);
    }
    const page = context.pages()[0] ?? (await context.newPage());
    const browser = context.browser();
    await page.bringToFront();

    const address = new URL(path, base);
    if (query) address.search = query;

    await browser.startTracing(page, {
      categories: CATEGORIES[depth] ?? CATEGORIES.light,
    });
    await page.goto(address.href, { waitUntil: "load" });
    // The pointer over the middle of the page, as a hand leaves it.
    const win = await page.evaluate(() => ({
      x: window.screenX,
      y: window.screenY,
      outerWidth: window.outerWidth,
      outerHeight: window.outerHeight,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      clientWidth: document.documentElement.clientWidth,
      dpr: window.devicePixelRatio,
      scrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      agent: navigator.userAgent,
      visible: document.visibilityState,
    }));
    result.window = win;
    const side = (win.outerWidth - win.innerWidth) / 2;
    const top = win.outerHeight - win.innerHeight - side;
    const pointer = [
      (win.x + side + win.innerWidth / 2) * win.dpr,
      (win.y + top + win.innerHeight / 2) * win.dpr,
    ];
    // Chrome in front of every other window, and the pointer really on it:
    // a window behind another one gets no wheel and draws no frames.
    for (const name of minimize) await input.minimize(name);
    const front = await input.front();
    await sleep(300);
    await input.move(...pointer);
    const under = await input.under(...pointer);
    if (!front.startsWith("done") || !under.endsWith("Google Chrome")) {
      throw new Error(
        `The pointer is not over Chrome: front "${front}", under "${under}".`,
      );
    }
    await sleep(rest);

    result.atRest = await page.evaluate(() => ({
      y: window.scrollY,
      height: document.documentElement.scrollHeight,
      canvas: document.querySelector("canvas") !== null,
      loaded: performance
        .getEntriesByType("resource")
        .filter((entry) => /textures|\.webp/.test(entry.name))
        .map((entry) => ({
          file: entry.name.split("/").slice(-2).join("/"),
          at: Math.round(entry.startTime),
          by: entry.initiatorType,
          bytes: entry.transferSize,
        })),
    }));

    const shape = {
      singles: 8,
      singleEvery: 450,
      series: 4,
      notchEvery: 45,
      seriesEvery: 800,
    };
    result.passes = [];
    for (const pass of passes) {
      const direction = pass.startsWith("up") ? "up" : "down";
      // "top" is a short pass for experiments: the single notches and two
      // plans of series, the page does not reach its end.
      const turned = await turn(
        page,
        input,
        direction,
        pass === "top"
          ? { ...shape, plans: 2 }
          : direction === "down"
            ? shape
            : { ...shape, singles: 0, series: 6 },
      );
      result.passes.push({ pass, ...turned });
      await sleep(600);
    }

    const page_ = await page.evaluate(() => ({
      measure: window.wheelMeasure,
      height: document.documentElement.scrollHeight,
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      canvas: document.querySelector("canvas") !== null,
      resources: performance.getEntriesByType("resource").map((entry) => ({
        file: entry.name.replace(location.origin, "").slice(0, 110),
        at: Math.round(entry.startTime),
        ms: Math.round(entry.duration),
        by: entry.initiatorType,
        bytes: entry.transferSize,
      })),
    }));
    const buffer = await browser.stopTracing();
    const traceFile = join(
      outFolder,
      `${label}-${path.replace(/\W+/g, "_") || "home"}-trace.json`,
    );
    writeFileSync(traceFile, buffer);
    const trace = JSON.parse(buffer.toString("utf8"));
    const read = readTrace(trace, page_.measure.sync);
    if (!keepTrace) unlinkSync(traceFile);
    else result.traceFile = traceFile;

    const { places, frames, longFrames, wheels } = page_.measure;
    // The refresh of the display, from the page's own frames.
    const deltas = frames
      .slice(1)
      .map((at, index) => at - frames[index])
      .sort((a, b) => a - b);
    const interval = deltas[Math.floor(deltas.length / 2)] ?? 1000 / 60;
    result.refreshMs = round(interval, 2);
    result.wheel = {
      events: wheels.length,
      deltas: [...new Set(wheels.map(([, delta]) => round(delta, 2)))],
    };
    result.end = {
      height: page_.height,
      scrollWidth: page_.scrollWidth,
      clientWidth: page_.clientWidth,
      canvas: page_.canvas,
    };
    result.resources = page_.resources.filter((entry) =>
      /textures|_next\/static\/chunks|_next\/image|\?_rsc/.test(entry.file),
    );
    for (const pass of result.passes) {
      pass.stretches = pass.stretches.map((stretch) => ({
        ...stretch,
        eye: read
          ? eye(read.reporters, places, stretch.from, stretch.to, interval)
          : null,
        pageFrames: pageFrames(frames, stretch.from, stretch.to, interval),
        swap: read ? swapsOf(read.swaps, stretch.from, stretch.to) : null,
        longFrames: longFrames
          .filter(
            (frame) => frame.start >= stretch.from && frame.start <= stretch.to,
          )
          .map((frame) => ({
            at: Math.round(frame.start),
            ms: Math.round(frame.duration),
            blocking: Math.round(frame.blocking),
            styleAndLayout: frame.styleAndLayoutStart
              ? Math.round(
                  frame.start + frame.duration - frame.styleAndLayoutStart,
                )
              : null,
            afterWheel: frame.firstUIEvent > 0,
            scripts: frame.scripts
              .filter((script) => script.duration >= 3)
              .map(
                (script) =>
                  `${script.invoker} ${script.source} ${Math.round(script.duration)}ms${script.forced >= 1 ? ` (forced layout ${Math.round(script.forced)}ms)` : ""}`,
              ),
          })),
        tasksOver16: read
          ? read.tasks.filter(
              (task) =>
                task.ms >= 16 &&
                task.at >= stretch.from &&
                task.at <= stretch.to,
            )
          : null,
        gpuOver8: read
          ? read.gpuTasks.filter(
              (task) => task.at >= stretch.from && task.at <= stretch.to,
            )
          : null,
        mainThread: read ? read.breakdown(stretch.from, stretch.to) : null,
      }));
    }
    if (read) {
      result.timeline = timeline(
        read,
        places,
        page_.measure.marks ?? [],
        interval,
      );
    }
    // The first notch of the wheel: what the main thread did around it.
    const firstWheel = wheels[0]?.[0];
    if (firstWheel !== undefined && read) {
      result.firstWheel = {
        at: Math.round(firstWheel),
        tasks: read.tasks.filter(
          (task) => task.at >= firstWheel - 50 && task.at <= firstWheel + 1500,
        ),
        longFrames: longFrames
          .filter(
            (frame) =>
              frame.start >= firstWheel - 100 &&
              frame.start <= firstWheel + 1500,
          )
          .map((frame) => ({
            at: Math.round(frame.start - firstWheel),
            ms: Math.round(frame.duration),
            scripts: frame.scripts
              .filter((script) => script.duration >= 3)
              .map(
                (script) =>
                  `${script.invoker} ${script.source} ${Math.round(script.duration)}ms`,
              ),
          })),
      };
    }
  } finally {
    if (minimize.length > 0) await input.restore().catch(() => {});
    input.stop();
    await close();
  }
  return result;
}

function print(result) {
  const out = [];
  const win = result.window;
  out.push(
    `\n=== ${result.label} ${result.page}  window ${win.innerWidth}x${win.innerHeight} at ${win.dpr}, refresh ${result.refreshMs} ms, wheel ${result.wheel.events} events of ${result.wheel.deltas.join("/")} px`,
  );
  out.push(
    `    document ${result.end.scrollWidth} px wide in a window of ${result.end.clientWidth}${result.end.scrollWidth > result.end.clientWidth ? "  <-- WIDER THAN THE WINDOW" : ""}; canvas at rest: ${result.atRest.canvas}, at the end: ${result.end.canvas}`,
  );
  for (const pass of result.passes) {
    for (const stretch of pass.stretches) {
      const seen = stretch.eye;
      if (!seen) continue;
      out.push(
        `  ${pass.pass} ${stretch.kind}: moving ${seen.movingSeconds}s by ${seen.scrolledBy} | shown on time ${seen.shownOnTime}% | refreshes without the new place ${seen.refreshesWithoutTheNewPlace}, jerks ${seen.jerks} (longest gap ${seen.longestGapMs} ms) | in motion: all ${seen.inMotion.all}, partial ${seen.inMotion.partial}, dropped ${seen.inMotion.dropped} | to the display in 1/2/3 refreshes: ${seen.refreshesToTheDisplay[1] ?? 0}/${seen.refreshesToTheDisplay[2] ?? 0}/${seen.refreshesToTheDisplay[3] ?? 0} | swap ${stretch.swap?.medianMs} ms, over 10 ms: ${stretch.swap?.over10} of ${stretch.swap?.swaps} | page frames ${stretch.pageFrames.onTime}% (longest ${stretch.pageFrames.longestMs} ms) | long frames ${stretch.longFrames.length}, tasks>16ms ${stretch.tasksOver16.length}`,
      );
      for (const frame of stretch.longFrames.slice(0, 6)) {
        out.push(
          `      long frame ${frame.ms} ms at ${frame.at}${frame.afterWheel ? " (input)" : ""}: ${frame.scripts.join("; ") || "no script over 3 ms"}; style and layout ${frame.styleAndLayout} ms`,
        );
      }
    }
  }
  if (result.firstWheel) {
    out.push(
      `  first notch at ${result.firstWheel.at} ms: tasks ${result.firstWheel.tasks.map((task) => `${task.ms}ms@+${Math.round(task.at - result.firstWheel.at)}`).join(", ") || "none over 8 ms"}`,
    );
  }
  if (flag("timeline") && result.timeline) {
    for (const row of result.timeline) {
      out.push(
        `    ${String(row.second).padStart(3)}s y ${String(row.y ?? "").padStart(6)} moved ${String(row.moved).padStart(5)} | swaps ${String(row.swaps).padStart(3)} median ${String(row.medianMs ?? "").padStart(5)} over10 ${String(row.over10 ?? "").padStart(3)} | late ${String(row.late).padStart(2)} ${row.marks.join(", ")}`,
      );
    }
  }
  console.log(out.join("\n"));
}

mkdirSync(outFolder, { recursive: true });
for (const path of pages) {
  const result = await measure(path);
  const file = join(
    outFolder,
    `${label}-${path.replace(/\W+/g, "_") || "home"}.json`,
  );
  writeFileSync(file, JSON.stringify(result, null, 1));
  print(result);
  await sleep(1500);
}
