/*
 * Measures how smoothly a page scrolls (session 74), in a real Chromium
 * window with the graphics card of the machine, full screen, at the
 * refresh rate of its display, against a server that is already running:
 *
 *   node scripts/measure-scroll.mjs http://localhost:3200 [--pages=/dev/stil,/]
 *     [--phases=burst,steady] [--slow=4] [--trace=<folder>] [--out=<file>]
 *     [--off=lenis,reveal,stil-reveal,prefetch,photos,fonts,webgl,motion]
 *     [--label=<text>] [--window=1280x800]
 *
 * For each page it opens the page, waits for it to rest and scrolls it with
 * the wheel, from outside the page (each notch waits until the page has
 * taken the one before, so a busy page gets its notches late, as it does
 * from a real wheel):
 * - "burst": like a person — a few notches of 100 px in quick succession,
 *   a pause, the next burst — from the top to the bottom and back. The
 *   bursts come from a fixed seed, so two runs turn the wheel the same way;
 * - "steady": 30 px every 100 ms, which is 300 px a second, top to bottom.
 * It counts every frame of the page (requestAnimationFrame): how many
 * frames the display would have shown in that time and how many the page
 * missed, the longest frames, the frames over 50 ms, and the tasks over
 * 50 ms with the scripts that took the time (long animation frames).
 * Next to it stands Chromium's own account of each frame of the display
 * (the trace events of its compositor): presented with the page's new
 * state, presented without it ("partial": the display repeats the old
 * place of the page, which the eye sees as a jerk when Lenis moves the
 * page), or dropped — and how long the frames waited in the graphics
 * process. A page can hand over every frame on time and still jerk there.
 * It also lists the pictures of the page: the file the browser chose, its
 * size in pixels, the size it is shown at, its type and weight.
 *
 * --slow=4 slows the processor of the page four times.
 * --trace=<folder> saves a full performance trace of the burst phase there
 *   (open it in DevTools, Performance, "Load profile") and prints where
 *   the time went in the frames that came late: script, style and layout,
 *   paint, raster, the decoding of pictures, the graphics process.
 * --off switches one part of the page off from outside, to see what it
 *   costs (nothing in the site's code changes):
 *     lenis        the wheel never reaches Lenis: the browser scrolls;
 *     reveal       the blocks of the site do not wait and appear (reveal.ts);
 *     stil-reveal  the same for the reveal of the style page;
 *     prefetch     next/link does not watch which links are in the window;
 *     photos       every photograph is a flat picture of a few bytes;
 *     fonts        no web font arrives;
 *     webgl        no 3D scene: the still picture stands in its place;
 *     motion       the system asks for reduced motion (no Lenis, no reveal).
 * --css=<rules> adds a style sheet to the page, for one more experiment.
 * --html=<file> serves that file as the page /__measure (with
 *   --pages=/__measure): a control page without any code of the site.
 * The result is printed as JSON (or written to --out), a summary for
 * people before it on stderr.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const args = process.argv.slice(2);
const option = (name) =>
  args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const base = args.find((arg) => arg.startsWith("http"));
if (!base) {
  console.error("usage: node scripts/measure-scroll.mjs <base url> [options]");
  process.exit(1);
}
const pages = (option("pages") ?? "/dev/stil,/,/referenzen,/ueber-uns").split(
  ",",
);
const phases = (option("phases") ?? "burst,steady").split(",");
const slow = Number(option("slow") ?? 1);
const traceFolder = option("trace");
const out = option("out");
const off = new Set((option("off") ?? "").split(",").filter(Boolean));
const label = option("label") ?? "";
const windowSize = option("window");
const extraCss = option("css");
const htmlFile = option("html");

/** One notch of a wheel in Chromium on Windows, in px. */
const NOTCH = 100;
/** Wheel steps of 30 px every 100 ms: 300 px a second. */
const STEADY = { pixels: 30, every: 100 };
/**
 * A page that moves at least this many px in each refresh is in motion: a
 * refresh without a new frame is a jerk then. Slower (the last moments of
 * a glide), the page may stand for a refresh without anybody seeing it.
 */
const MOVING = 1;
/** No direction of a scroll takes longer than this, in ms. */
const LIMIT = 150_000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** A fixed row of numbers from 0 to 1: every run turns the wheel the same way. */
function seeded(seed) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

/** Runs in the page before its scripts: every frame, long task and long frame. */
function observe() {
  const frames = [];
  const tasks = [];
  const longFrames = [];
  const places = [];
  // The place of the page at each scroll event: nothing is laid out for it.
  addEventListener(
    "scroll",
    () => places.push([performance.now(), window.scrollY]),
    { passive: true },
  );
  requestAnimationFrame(function frame(now) {
    frames.push(now);
    requestAnimationFrame(frame);
  });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      tasks.push({ start: entry.startTime, duration: entry.duration });
    }
  }).observe({ type: "longtask", buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      longFrames.push({
        start: entry.startTime,
        duration: entry.duration,
        blocking: entry.blockingDuration,
        render: entry.renderStart ? entry.renderStart - entry.startTime : null,
        layout: entry.styleAndLayoutStart
          ? entry.startTime + entry.duration - entry.styleAndLayoutStart
          : null,
        scripts: entry.scripts.map((script) => ({
          duration: Math.round(script.duration),
          forced: Math.round(script.forcedStyleAndLayoutDuration),
          invoker: script.invoker,
          source: `${script.sourceURL.split("/").pop()?.slice(0, 40)}:${script.sourceFunctionName}`,
        })),
      });
    }
  }).observe({ type: "long-animation-frame", buffered: true });
  Object.assign(window, {
    scrollMeasure: { frames, tasks, longFrames, places },
  });
}

/** For addInitScript: the parts of the page that --off switches off. */
function switchOff(parts) {
  if (parts.includes("lenis")) {
    // Lenis takes the wheel with a listener that may cancel it.
    const add = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, handler, options) {
      if (type === "wheel" && options && options.passive === false) return;
      return add.call(this, type, handler, options);
    };
  }
  const Native = window.IntersectionObserver;
  const quiet = (wanted) =>
    class extends Native {
      constructor(callback, options) {
        super(wanted(options ?? {}) ? () => {} : callback, options);
      }
    };
  const dropped = [];
  // reveal.ts watches with a margin of a million px above the window.
  if (parts.includes("reveal")) {
    dropped.push((options) => String(options.rootMargin).startsWith("1000000"));
  }
  // The reveal of the style page: a quarter of the block in the window.
  if (parts.includes("stil-reveal")) {
    dropped.push((options) => options.threshold === 0.25);
  }
  // next/link: 200 px around the window.
  if (parts.includes("prefetch")) {
    dropped.push((options) => options.rootMargin === "200px");
  }
  if (dropped.length > 0) {
    window.IntersectionObserver = quiet((options) =>
      dropped.some((test) => test(options)),
    );
  }
  // What React hears of a mouse coming over an element: next/link asks
  // for the page of a link under the mouse (onMouseEnter).
  if (parts.includes("hover-events")) {
    for (const type of ["mouseover", "mouseout", "pointerover", "pointerout"]) {
      window.addEventListener(type, (event) => event.stopPropagation(), true);
    }
  }
  // The hold on hover while the wheel carries the page (src/lib/glide.ts).
  if (parts.includes("glide")) {
    const set = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (name, value) {
      if (name === "data-gliding") return;
      set.call(this, name, value);
    };
  }
  // A link without href is no link to the browser: under the mouse it
  // shows no address at the bottom of the window. Its :hover rules stay.
  if (parts.includes("links")) {
    addEventListener("load", () => {
      setTimeout(() => {
        for (const link of document.querySelectorAll("a[href]")) {
          link.removeAttribute("href");
        }
      }, 1500);
    });
  }
  // The tilt of a picture follows pointermove (src/lib/tilt.ts).
  if (parts.includes("tilt")) {
    window.addEventListener(
      "pointermove",
      (event) => event.stopPropagation(),
      true,
    );
  }
  if (parts.includes("webgl")) {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      if (/webgl/.test(kind)) return null;
      return getContext.call(this, kind, ...rest);
    };
  }
}

/** The pictures of the page: what the browser chose and how it shows it. */
function readPictures() {
  const weights = new Map(
    performance
      .getEntriesByType("resource")
      .map((entry) => [
        entry.name,
        entry.transferSize || entry.encodedBodySize,
      ]),
  );
  return [...document.querySelectorAll("img")].map((image) => {
    const box = image.getBoundingClientRect();
    return {
      file:
        new URL(image.currentSrc || image.src, location.href).searchParams.get(
          "url",
        ) ?? (image.currentSrc || image.src).slice(0, 80),
      asked: new URL(
        image.currentSrc || image.src,
        location.href,
      ).searchParams.get("w"),
      natural: `${image.naturalWidth}x${image.naturalHeight}`,
      shown: `${Math.round(box.width)}x${Math.round(box.height)}`,
      // Pixels of the file for each pixel of the screen it covers (by width).
      density:
        box.width > 0
          ? Math.round(
              (image.naturalWidth / (box.width * devicePixelRatio)) * 100,
            ) / 100
          : null,
      bytes: weights.get(image.currentSrc || image.src) ?? null,
      loading: image.loading,
      decoding: image.decoding,
      complete: image.complete,
    };
  });
}

/** Where the page stands and how far it can go. */
const readScroll = () => ({
  y: Math.round(window.scrollY),
  max: Math.round(document.documentElement.scrollHeight - window.innerHeight),
  now: performance.now(),
});

/** The numbers of one stretch of frames, against a display of `interval` ms. */
function account(frames, tasks, longFrames, from, to, interval) {
  const inside = frames.filter((at) => at >= from && at <= to);
  let missed = 0;
  let longest = 0;
  const late = [];
  for (let index = 1; index < inside.length; index++) {
    const delta = inside[index] - inside[index - 1];
    missed += Math.max(0, Math.round(delta / interval) - 1);
    longest = Math.max(longest, delta);
    if (delta > interval * 1.5) {
      late.push({
        at: Math.round(inside[index - 1] - from),
        ms: Math.round(delta),
      });
    }
  }
  const drawn = Math.max(0, inside.length - 1);
  const stretch = tasks.filter(
    (task) => task.start >= from && task.start <= to,
  );
  return {
    seconds: Math.round((to - from) / 100) / 10,
    frames: drawn,
    missed,
    onTime:
      drawn + missed > 0
        ? Math.round((drawn / (drawn + missed)) * 1000) / 10
        : null,
    longestFrame: Math.round(longest * 10) / 10,
    framesOver50: late.filter((frame) => frame.ms > 50).length,
    lateFrames: late,
    tasksOver50: stretch.map((task) => ({
      at: Math.round(task.start - from),
      ms: Math.round(task.duration),
    })),
    longFrames: longFrames
      .filter((frame) => frame.start >= from && frame.start <= to)
      .map((frame) => ({
        at: Math.round(frame.start - from),
        ms: Math.round(frame.duration),
        blocking: Math.round(frame.blocking),
        layout: frame.layout === null ? null : Math.round(frame.layout),
        scripts: frame.scripts.filter((script) => script.duration >= 5),
      })),
  };
}

/** Self time of each event name on each thread of a trace, inside windows. */
function selfTimes(events, windows) {
  const inWindows = (start, end) => {
    let total = 0;
    for (const [from, to] of windows) {
      const overlap = Math.min(end, to) - Math.max(start, from);
      if (overlap > 0) total += overlap;
    }
    return total;
  };
  const byThread = new Map();
  for (const event of events) {
    if (event.ph !== "X" || !event.dur) continue;
    const key = `${event.pid}:${event.tid}`;
    if (!byThread.has(key)) byThread.set(key, []);
    byThread.get(key).push(event);
  }
  const result = new Map();
  for (const [key, list] of byThread) {
    list.sort((a, b) => a.ts - b.ts || b.dur - a.dur);
    const names = new Map();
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
      const inside = inWindows(event.ts, end);
      if (stack.length > 0) stack[stack.length - 1].children += inside;
      stack.push({ name: event.name, end, inside, children: 0 });
    }
    while (stack.length > 0) close(stack.pop());
    result.set(key, names);
  }
  return result;
}

/** The kind of work an event of the trace is. */
const KINDS = [
  [
    /^(Decode Image|ImageDecodeTask|Decode LazyPixelRef|Draw LazyPixelRef|ImageUploadTask)/,
    "decode",
  ],
  [
    /^(RasterTask|Rasterize|RasterizerTask|TileManager|DisplayItemList|PaintOpBufferSerializer|RasterBufferProvider)/,
    "raster",
  ],
  [
    /^(UpdateLayoutTree|Layout|RecalculateStyles|InvalidateLayout|ScheduleStyleRecalculation|HitTest|IntersectionObserverController|ParseAuthorStyleSheet|ResourceFetcher)/,
    "style and layout",
  ],
  [
    /^(Paint|PrePaint|Layerize|UpdateLayer|UpdateLayerTree|Commit|CompositeLayers|PaintImage|LayerTreeHost|LayerTreeImpl|ProxyMain|ProxyImpl|Scheduler::|ThreadProxy|ActivateLayerTree|DrawFrame|Graphics|LocalFrameView)/,
    "paint and commit",
  ],
  [
    /^(FunctionCall|EvaluateScript|v8\.|V8\.|FireAnimationFrame|EventDispatch|TimerFire|RunMicrotasks|FireIdleCallback|XHR|MinorGC|MajorGC|BlinkGC|v8::|Animation|ProfileCall|CpuProfiler)/,
    "script",
  ],
  [
    /^(GPUTask|CommandBuffer|GLES2|Skia|Swap|Present|Display::|DirectRenderer|SkiaRenderer|Graphite|Dawn|viz::|Surface)/,
    "graphics process",
  ],
];
const kindOf = (name) =>
  KINDS.find(([pattern]) => pattern.test(name))?.[1] ?? "other";

/** What a trace says: the frames of the compositor, and where the time went. */
function readTrace(trace, syncMark, lateWindows, phaseWindow) {
  const events = trace.traceEvents ?? trace;
  const threads = new Map();
  for (const event of events) {
    if (event.ph === "M" && event.name === "thread_name") {
      threads.set(`${event.pid}:${event.tid}`, event.args.name);
    }
  }
  // The clock of the trace against the clock of the page.
  const mark = events.find(
    (event) =>
      event.name === syncMark.name && event.cat?.includes("user_timing"),
  );
  if (!mark) return { error: "the trace has no mark of the page" };
  const toTrace = (ms) => mark.ts + (ms - syncMark.at) * 1000;
  const rendererPid = mark.pid;
  const from = toTrace(phaseWindow[0]);
  const to = toTrace(phaseWindow[1]);

  // Chromium's own account of the frames of this page.
  const reporters = events.filter(
    (event) =>
      event.name === "PipelineReporter" &&
      event.ts >= from &&
      event.ts <= to &&
      event.args?.frame_reporter,
  );
  const states = {};
  let affecting = 0;
  let droppedAffecting = 0;
  let checkerboarded = 0;
  const seen = new Set();
  for (const event of reporters) {
    const reporter = event.args.frame_reporter;
    // Begin and end of one reporter carry the same id: count it once.
    const id = `${event.pid}:${event.id2?.local ?? event.id ?? event.ts}`;
    if (seen.has(id)) continue;
    seen.add(id);
    if (!reporter.state) continue;
    states[reporter.state] = (states[reporter.state] ?? 0) + 1;
    if (reporter.affects_smoothness) {
      affecting++;
      if (reporter.state === "STATE_DROPPED") droppedAffecting++;
    }
    if (
      reporter.checkerboarded_needs_raster ||
      reporter.checkerboarded_needs_record
    ) {
      checkerboarded++;
    }
  }
  const frameEvents = { BeginFrame: 0, DrawFrame: 0, DroppedFrame: 0 };
  for (const event of events) {
    if (event.name in frameEvents && event.ts >= from && event.ts <= to) {
      frameEvents[event.name]++;
    }
  }

  const group = (key) => {
    const [pid] = key.split(":");
    const name = threads.get(key) ?? "";
    if (name === "CrRendererMain") {
      return Number(pid) === rendererPid ? "page: main thread" : null;
    }
    if (Number(pid) === rendererPid) {
      if (name === "Compositor") return "page: compositor thread";
      if (/CompositorTileWorker|ThreadPool/.test(name))
        return "page: raster and decode workers";
      return null;
    }
    if (/^CrGpuMain|VizCompositorThread|^CompositorGpuThread/.test(name)) {
      return "graphics process";
    }
    return null;
  };
  const summarize = (windows) => {
    const groups = {};
    for (const [key, names] of selfTimes(events, windows)) {
      const where = group(key);
      if (!where) continue;
      groups[where] ??= { total: 0, kinds: {}, names: {} };
      for (const [name, micro] of names) {
        const ms = micro / 1000;
        const kind =
          where === "graphics process" ? "graphics process" : kindOf(name);
        groups[where].total += ms;
        groups[where].kinds[kind] = (groups[where].kinds[kind] ?? 0) + ms;
        groups[where].names[name] = (groups[where].names[name] ?? 0) + ms;
      }
    }
    for (const entry of Object.values(groups)) {
      entry.total = Math.round(entry.total);
      entry.kinds = Object.fromEntries(
        Object.entries(entry.kinds)
          .sort((a, b) => b[1] - a[1])
          .map(([kind, ms]) => [kind, Math.round(ms)]),
      );
      entry.names = Object.fromEntries(
        Object.entries(entry.names)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 14)
          .map(([name, ms]) => [name, Math.round(ms)]),
      );
    }
    return groups;
  };
  const late = lateWindows.map(([a, b]) => [toTrace(a), toTrace(b)]);
  // The largest single pieces of work of the phase, whatever thread.
  const largest = events
    .filter(
      (event) =>
        event.ph === "X" &&
        event.dur > 12_000 &&
        event.ts >= from &&
        event.ts <= to &&
        group(`${event.pid}:${event.tid}`) &&
        !/^(RunTask|ThreadControllerImpl|ThreadPool_RunTask|SequenceManager|TaskGraphRunner|ScheduledTasks|MessageLoop|Receive mojo|Closed mojo|SimpleWatcher|Scheduler::)/.test(
          event.name,
        ),
    )
    .sort((a, b) => b.dur - a.dur)
    .slice(0, 25)
    .map((event) => ({
      name: event.name,
      ms: Math.round(event.dur / 100) / 10,
      at: Math.round((event.ts - from) / 1000),
      where: group(`${event.pid}:${event.tid}`),
      what:
        event.args?.data?.url?.slice(-60) ??
        event.args?.data?.functionName ??
        event.args?.imageType ??
        undefined,
    }));
  // The pictures the browser decoded while the page scrolled.
  const decodes = events.filter(
    (event) =>
      event.ph === "X" &&
      /^(Decode Image|ImageDecodeTask)$/.test(event.name) &&
      event.ts >= from &&
      event.ts <= to,
  );
  return {
    compositor: {
      reporters: seen.size,
      states,
      affectingSmoothness: affecting,
      droppedAffectingSmoothness: droppedAffecting,
      checkerboarded,
      frameEvents,
    },
    decodes: {
      count: decodes.length,
      totalMs: Math.round(
        decodes.reduce((sum, event) => sum + event.dur, 0) / 1000,
      ),
      longestMs: Math.round(
        Math.max(0, ...decodes.map((event) => event.dur)) / 1000,
      ),
    },
    wholePhase: summarize([[from, to]]),
    lateFrames: {
      windows: late.length,
      ms: Math.round(late.reduce((sum, [a, b]) => sum + (b - a), 0) / 1000),
      work: summarize(late),
    },
    largest,
  };
}

/**
 * Chromium's account of the frames of the display, from its trace: for a
 * stretch of the page's time, how many frames it presented with the page's
 * update, how many without it, how many it dropped; how long a frame took
 * from the display compositor's draw to the swap, and how long the
 * graphics process sat in Present. `places` gives the place of the page
 * for the seconds in which frames went wrong.
 */
function displayFrames(trace, syncMark) {
  const events = trace.traceEvents ?? trace;
  const mark = events.find(
    (event) =>
      event.name === syncMark.name && event.cat?.includes("user_timing"),
  );
  if (!mark)
    return { between: () => ({ error: "no mark of the page in the trace" }) };
  const toPage = (ts) => syncMark.at + (ts - mark.ts) / 1000;
  const open = new Map();
  const reporters = [];
  const async = events
    .filter(
      (event) =>
        (event.ph === "b" || event.ph === "e") &&
        event.pid === mark.pid &&
        /cc,benchmark|devtools\.timeline\.frame/.test(event.cat ?? ""),
    )
    .sort((a, b) => a.ts - b.ts);
  for (const event of async) {
    const id = event.id2?.local ?? event.id;
    if (event.ph === "b" && event.name === "PipelineReporter") {
      open.set(id, {
        at: toPage(event.ts),
        state: event.args?.frame_reporter?.state,
        stages: {},
        stack: [],
      });
    } else if (event.ph === "b") {
      open.get(id)?.stack.push([event.name, event.ts]);
    } else if (event.name === "PipelineReporter") {
      const reporter = open.get(id);
      if (reporter) {
        reporter.shownAt = toPage(event.ts);
        reporter.ms = reporter.shownAt - reporter.at;
        reporters.push(reporter);
        open.delete(id);
      }
    } else {
      const reporter = open.get(id);
      const stage = reporter?.stack.pop();
      if (stage) reporter.stages[stage[0]] = (event.ts - stage[1]) / 1000;
    }
  }
  const presents = events
    .filter(
      (event) =>
        event.ph === "X" && event.name === "DXGISwapChainImageBacking::Present",
    )
    .map((event) => ({ at: toPage(event.ts), ms: event.dur / 1000 }))
    .sort((a, b) => a.at - b.at);
  // The refreshes of the display, as the page's compositor heard of them,
  // each with its number: a refresh nobody asked a frame for is counted in.
  const heard = events
    .filter(
      (event) =>
        event.name === "BeginFrame" &&
        event.pid === mark.pid &&
        event.cat?.includes("devtools.timeline.frame"),
    )
    .map((event) => toPage(event.ts))
    .sort((a, b) => a - b);
  const apart = heard
    .slice(1)
    .map((at, index) => at - heard[index])
    .sort((a, b) => a - b);
  const refresh = apart[Math.floor(apart.length / 2)] ?? 1000 / 60;
  const refreshes = [];
  for (const at of heard) {
    const last = refreshes.at(-1);
    refreshes.push({
      at,
      number: last ? last.number + Math.round((at - last.at) / refresh) : 0,
    });
  }
  const rasters = events
    .filter(
      (event) => event.ph === "X" && event.name === "RendererRasterWorker",
    )
    .map((event) => ({ at: toPage(event.ts), ms: event.dur / 1000 }));
  const share = (list, part) => {
    const sorted = [...list].sort((a, b) => a - b);
    return sorted.length
      ? Math.round(
          sorted[
            Math.min(sorted.length - 1, Math.floor(sorted.length * part))
          ] * 10,
        ) / 10
      : null;
  };
  return {
    between(from, to, places, interval) {
      /*
       * What the eye gets: the moments the display showed a frame with the
       * page at a new place. One refresh apart is smooth; a wider gap
       * while the page moves is a jerk (the old picture stayed, then the
       * page jumped); two in one refresh is a frame nobody saw.
       */
      const full = reporters
        .filter(
          (r) =>
            r.state === "STATE_PRESENTED_ALL" &&
            r.shownAt >= from &&
            r.shownAt <= to + 150,
        )
        .sort((x, y) => x.shownAt - y.shownAt);
      // The place of the page each of them shows: its frame began at `at`.
      let cursor = 0;
      let place = places.length > 0 ? places[0][1] : 0;
      const shown = [...full]
        .sort((x, y) => x.at - y.at)
        .map((r) => {
          while (
            cursor < places.length &&
            places[cursor][0] < r.at + interval
          ) {
            place = places[cursor][1];
            cursor++;
          }
          return { at: r.shownAt, place, delay: Math.round(r.ms / interval) };
        })
        .sort((x, y) => x.at - y.at);
      let missedSlots = 0;
      let jerks = 0;
      let unseen = 0;
      let longestGap = 0;
      let steps = 0;
      let gapsOver50 = 0;
      const gaps = {};
      for (let index = 1; index < shown.length; index++) {
        const gap = shown[index].at - shown[index - 1].at;
        const slots = Math.round(gap / interval);
        const moved = Math.abs(shown[index].place - shown[index - 1].place);
        if (slots === 0) {
          unseen++;
          continue;
        }
        // Slower than a pixel a refresh, the page may well stand a refresh.
        if (slots >= 2 && moved < slots * MOVING) continue;
        if (moved < 0.5) continue;
        steps++;
        gaps[Math.min(slots, 13)] = (gaps[Math.min(slots, 13)] ?? 0) + 1;
        if (slots >= 2) {
          jerks++;
          missedSlots += slots - 1;
          longestGap = Math.max(longestGap, gap);
          if (gap > 50 + interval / 2) gapsOver50++;
        }
      }
      const delays = shown.map((frame) => frame.delay);
      let delayChanges = 0;
      for (let index = 1; index < delays.length; index++) {
        if (delays[index] !== delays[index - 1]) delayChanges++;
      }
      const eye = {
        shown: steps,
        missed: missedSlots,
        onTime:
          steps + missedSlots > 0
            ? Math.round((steps / (steps + missedSlots)) * 1000) / 10
            : null,
        jerks,
        unseen,
        longestGap: Math.round(longestGap * 10) / 10,
        gapsOver50,
        gaps,
        delay: { median: share(delays, 0.5), max: share(delays, 1) },
        delayChanges,
      };
      /*
       * What the display was handed: every call of Present gives it one
       * picture, and the pictures are shown in the order they came, one a
       * refresh. So a picture is for the refresh after its call, or for
       * the one after the picture before it. The times Chromium reports
       * (the eye, above) come late and two at a time while Present blocks,
       * as the report waits for the same thread; the calls do not.
       */
      const handed = [];
      {
        let tick = 0;
        let spot = 0;
        let at = places.length > 0 ? places[0][1] : 0;
        let before = null;
        for (const call of presents) {
          if (call.at < from || call.at > to + 150) continue;
          while (
            tick + 1 < refreshes.length &&
            refreshes[tick + 1].at <= call.at
          ) {
            tick++;
          }
          const heardAt = refreshes[tick];
          if (!heardAt || heardAt.at > call.at) continue;
          while (spot < places.length && places[spot][0] <= call.at) {
            at = places[spot][1];
            spot++;
          }
          const next =
            heardAt.number + 1 + Math.floor((call.at - heardAt.at) / refresh);
          const slot = before === null ? next : Math.max(before + 1, next);
          handed.push({ slot, place: at, waited: slot > next });
          before = slot;
        }
      }
      const swaps = {
        shown: 0,
        missed: 0,
        onTime: null,
        jerks: 0,
        longestGap: 0,
        gapsOver50: 0,
        waited: handed.filter((picture) => picture.waited).length,
      };
      for (let index = 1; index < handed.length; index++) {
        const slots = handed[index].slot - handed[index - 1].slot;
        const moved = Math.abs(handed[index].place - handed[index - 1].place);
        if (slots >= 2 && moved < slots * MOVING) continue;
        if (moved < 0.5) continue;
        swaps.shown++;
        if (slots >= 2) {
          swaps.jerks++;
          swaps.missed += slots - 1;
          swaps.longestGap = Math.max(
            swaps.longestGap,
            Math.round(slots * refresh * 10) / 10,
          );
          if (slots * refresh > 50 + refresh / 2) swaps.gapsOver50++;
        }
      }
      if (swaps.shown + swaps.missed > 0) {
        swaps.onTime =
          Math.round((swaps.shown / (swaps.shown + swaps.missed)) * 1000) / 10;
      }
      const inside = reporters.filter((r) => r.at >= from && r.at <= to);
      const count = (state) => inside.filter((r) => r.state === state).length;
      const inFull = count("STATE_PRESENTED_ALL");
      const partial = count("STATE_PRESENTED_PARTIAL");
      const dropped = count("STATE_DROPPED");
      const wanted = inFull + partial + dropped;
      const waits = inside
        .filter((r) => r.state === "STATE_PRESENTED_ALL")
        .map((r) => r.stages.StartDrawToSwapStart ?? 0);
      const whole = inside
        .filter((r) => r.state === "STATE_PRESENTED_ALL")
        .map(
          (r) =>
            r.stages.SubmitCompositorFrameToPresentationCompositorFrame ?? 0,
        );
      const present = presents.filter((p) => p.at >= from && p.at <= to);
      const raster = rasters.filter((p) => p.at >= from && p.at <= to);
      // The seconds in which frames went wrong, with the place of the page.
      const seconds = new Map();
      for (const reporter of inside) {
        if (reporter.state === "STATE_PRESENTED_ALL") continue;
        if (reporter.state === "STATE_NO_UPDATE_DESIRED") continue;
        const second = Math.floor((reporter.at - from) / 1000);
        seconds.set(second, (seconds.get(second) ?? 0) + 1);
      }
      const placeAt = (ms) => {
        let place = null;
        for (const [at, y] of places) {
          if (at > ms) break;
          place = y;
        }
        return place === null ? null : Math.round(place);
      };
      return {
        eye,
        swaps,
        frames: wanted,
        full: inFull,
        partial,
        dropped,
        // Frames shown with the page's new state, of those that had one to show.
        fullShare: wanted ? Math.round((inFull / wanted) * 1000) / 10 : null,
        drawToSwap: {
          median: share(waits, 0.5),
          p90: share(waits, 0.9),
          p99: share(waits, 0.99),
          max: share(waits, 1),
        },
        submitToPresent: {
          median: share(whole, 0.5),
          p90: share(whole, 0.9),
          p99: share(whole, 0.99),
          max: share(whole, 1),
        },
        // Share of the stretch the graphics process spent inside Present.
        presentShare:
          to > from
            ? Math.round(
                (present.reduce((sum, p) => sum + p.ms, 0) / (to - from)) *
                  1000,
              ) / 10
            : null,
        presentsOver8: present.filter((p) => p.ms > 8).length,
        presents: present.length,
        rasterMs: Math.round(raster.reduce((sum, p) => sum + p.ms, 0)),
        rasterMax: Math.round(Math.max(0, ...raster.map((p) => p.ms))),
        badSeconds: [...seconds.entries()]
          .filter(([, bad]) => bad >= 3)
          .map(([second, bad]) => ({
            second,
            bad,
            place: placeAt(from + second * 1000 + 500),
          })),
      };
    },
  };
}

/** A flat picture of a few bytes in place of each photograph (--off=photos). */
const FLAT =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1200"><rect width="1600" height="1200" fill="#8a7a66"/></svg>';

async function measure(browser, path) {
  const context = await browser.newContext({
    viewport: windowSize
      ? {
          width: Number(windowSize.split("x")[0]),
          height: Number(windowSize.split("x")[1]),
        }
      : null,
    reducedMotion: off.has("motion") ? "reduce" : "no-preference",
  });
  const page = await context.newPage();
  await page.addInitScript(observe);
  await page.addInitScript(switchOff, [...off]);
  if (off.has("photos")) {
    await page.route(/\/_next\/image\?/, (route) =>
      route.fulfill({ contentType: "image/svg+xml", body: FLAT }),
    );
  }
  if (extraCss) {
    await page.addInitScript((rules) => {
      addEventListener("DOMContentLoaded", () => {
        const sheet = document.createElement("style");
        sheet.textContent = rules;
        document.head.append(sheet);
      });
    }, extraCss);
  }
  if (htmlFile) {
    // A page of one's own under /__measure, for a control experiment.
    await page.route(/\/__measure$/, (route) =>
      route.fulfill({
        contentType: "text/html; charset=utf-8",
        body: readFileSync(htmlFile, "utf8"),
      }),
    );
  }
  if (off.has("fonts")) {
    await page.route(/\.woff2?(\?|$)/, (route) => route.abort());
  }
  const types = new Map();
  page.on("response", (response) => {
    if (response.request().resourceType() === "image") {
      types.set(response.url(), response.headers()["content-type"] ?? "");
    }
  });
  const problems = [];
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) {
      problems.push(`${message.type()}: ${message.text().slice(0, 200)}`);
    }
  });
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));

  const session = await context.newCDPSession(page);
  if (off.has("hover-look")) {
    // The rules under @media (hover: hover) fall away; the mouse still
    // meets the elements, and :hover itself still changes.
    await session.send("Emulation.setEmulatedMedia", {
      features: [
        { name: "hover", value: "none" },
        { name: "any-hover", value: "none" },
      ],
    });
  }
  if (!windowSize) {
    // The whole screen, as F11 does: no tabs, no address bar.
    const { windowId } = await session.send("Browser.getWindowForTarget");
    await session.send("Browser.setWindowBounds", {
      windowId,
      bounds: { windowState: "fullscreen" },
    });
    await sleep(800);
  }
  await page.goto(`${base}${path}`, { waitUntil: "load" });
  await sleep(3000);
  const size = await page.evaluate(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: window.devicePixelRatio,
    screen: `${screen.width}x${screen.height}`,
    pageHeight: document.documentElement.scrollHeight,
    lenis: document.documentElement.classList.contains("lenis"),
  }));
  // The refresh rate of the display, from two seconds of frames at rest.
  const interval = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const stamps = [];
        requestAnimationFrame(function frame(now) {
          stamps.push(now);
          if (stamps.length < 120) requestAnimationFrame(frame);
          else {
            const deltas = stamps
              .slice(1)
              .map((at, index) => at - stamps[index])
              .sort((a, b) => a - b);
            resolve(deltas[Math.floor(deltas.length / 2)]);
          }
        });
      }),
  );
  const renderer = await page.evaluate(() => {
    const context = document.createElement("canvas").getContext("webgl2");
    if (!context) return "no WebGL 2";
    const info = context.getExtension("WEBGL_debug_renderer_info");
    const name = info
      ? context.getParameter(info.UNMASKED_RENDERER_WEBGL)
      : context.getParameter(context.RENDERER);
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return String(name);
  });

  if (slow > 1) {
    await session.send("Emulation.setCPUThrottlingRate", { rate: slow });
  }
  await page.mouse.move(size.width / 2, size.height / 2);

  // Always the compositor's account of the frames; with --trace everything.
  await browser.startTracing(page, {
    categories: traceFolder
      ? [
          "-*",
          "devtools.timeline",
          "disabled-by-default-devtools.timeline",
          "disabled-by-default-devtools.timeline.frame",
          "blink.user_timing",
          "cc",
          "benchmark",
          "gpu",
          "v8.execute",
          "loading",
          "latencyInfo",
        ]
      : [
          "-*",
          "disabled-by-default-devtools.timeline.frame",
          "blink.user_timing",
          "benchmark",
          "gpu",
        ],
  });
  // One moment both clocks know: the page's and the trace's.
  const syncMark = await page.evaluate(() => {
    const name = "scroll-measure-sync";
    const mark = performance.mark(name);
    return { name, at: mark.startTime };
  });

  const windows = {};
  const random = seeded(74);
  /** Turns the wheel in bursts until the page stands at its end. */
  const bursts = async (direction) => {
    const started = Date.now();
    let stuck = 0;
    let last = (await page.evaluate(readScroll)).y;
    while (Date.now() - started < LIMIT) {
      const notches = 2 + Math.floor(random() * 6);
      for (let notch = 0; notch < notches; notch++) {
        await page.mouse.wheel(0, direction * NOTCH);
        await sleep(12 + random() * 28);
      }
      await sleep(250 + random() * 650);
      const { y, max } = await page.evaluate(readScroll);
      if (direction > 0 ? y >= max - 2 : y <= 0) break;
      stuck = y === last ? stuck + 1 : 0;
      if (stuck >= 6) break;
      last = y;
    }
    await sleep(1200);
  };

  if (phases.includes("burst")) {
    const from = (await page.evaluate(readScroll)).now;
    await bursts(1);
    const turned = await page.evaluate(readScroll);
    await bursts(-1);
    const back = await page.evaluate(readScroll);
    windows.burstDown = [from, turned.now, turned];
    windows.burstUp = [turned.now, back.now, back];
  }
  if (phases.includes("steady")) {
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await sleep(1500);
    const from = (await page.evaluate(readScroll)).now;
    const started = Date.now();
    let next = started;
    let end = null;
    let stuck = 0;
    let last = -1;
    while (Date.now() - started < LIMIT) {
      await page.mouse.wheel(0, STEADY.pixels);
      next = Math.max(next + STEADY.every, Date.now());
      await sleep(Math.max(0, next - Date.now()));
      // Every half second: has the page reached its end?
      if (Math.round((Date.now() - started) / STEADY.every) % 5 === 0) {
        end = await page.evaluate(readScroll);
        if (end.y >= end.max - 2) break;
        stuck = end.y === last ? stuck + 1 : 0;
        if (stuck >= 10) break;
        last = end.y;
      }
    }
    end = await page.evaluate(readScroll);
    windows.steady = [from, end.now, end];
  }

  const buffer = await browser.stopTracing();
  const trace = { file: null, parsed: JSON.parse(buffer.toString()) };
  if (traceFolder) {
    mkdirSync(traceFolder, { recursive: true });
    const name = `${label ? `${label}-` : ""}${path.replace(/\W+/g, "_") || "_"}.json`;
    trace.file = join(traceFolder, name);
    writeFileSync(trace.file, buffer);
  }

  const pictures = (await page.evaluate(readPictures)).map(
    (picture) => picture,
  );
  const sources = await page.evaluate(() =>
    [...document.querySelectorAll("img")].map(
      (image) => image.currentSrc || image.src,
    ),
  );
  pictures.forEach((picture, index) => {
    picture.type = types.get(sources[index]) ?? null;
  });
  const { frames, tasks, longFrames, places } = await page.evaluate(
    () => window.scrollMeasure,
  );
  await context.close();

  const result = {
    path,
    label,
    off: [...off],
    slowedBy: slow,
    window: `${size.width}x${size.height}`,
    dpr: size.dpr,
    screen: size.screen,
    pageHeight: size.pageHeight,
    lenis: size.lenis,
    hz: Math.round(1000 / interval),
    interval: Math.round(interval * 100) / 100,
    renderer,
    phases: {},
    console: problems,
  };
  const display = displayFrames(trace.parsed, syncMark);
  for (const [name, [from, to, end]] of Object.entries(windows)) {
    result.phases[name] = {
      ...account(frames, tasks, longFrames, from, to, interval),
      display: display.between(from, to, places, interval),
      endedAt: `${end.y} of ${end.max}`,
    };
  }
  if (traceFolder && windows.burstDown) {
    const [from] = windows.burstDown;
    const [, to] = windows.burstUp;
    const inside = frames.filter((at) => at >= from && at <= to);
    const lateWindows = [];
    for (let index = 1; index < inside.length; index++) {
      if (inside[index] - inside[index - 1] > interval * 1.5) {
        lateWindows.push([inside[index - 1], inside[index]]);
      }
    }
    result.trace = {
      file: trace.file,
      ...readTrace(trace.parsed, syncMark, lateWindows, [from, to]),
    };
  }
  result.pictures = pictures;
  return result;
}

const browser = await chromium.launch({
  headless: false,
  args: [
    "--enable-gpu",
    "--ignore-gpu-blocklist",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
  ],
});
const results = [];
for (const path of pages) {
  const result = await measure(browser, path);
  results.push(result);
  const lines = [
    `${result.path}${label ? ` [${label}]` : ""}${off.size ? ` off: ${[...off].join(", ")}` : ""}${slow > 1 ? `, processor slowed ${slow} times` : ""}`,
    `window ${result.window} at ${result.dpr}x on a ${result.hz} Hz display (${result.interval} ms a frame), ${result.renderer}; page ${result.pageHeight} px tall; Lenis ${result.lenis ? "runs" : "does not run"}`,
  ];
  for (const [name, phase] of Object.entries(result.phases)) {
    lines.push(
      `${name}: ${phase.seconds} s, ${phase.frames} frames, ${phase.missed} missed, ${phase.onTime} % on time; longest frame ${phase.longestFrame} ms, frames over 50 ms: ${phase.framesOver50}, tasks over 50 ms: ${phase.tasksOver50.length}${phase.tasksOver50.length ? ` (${phase.tasksOver50.map((task) => task.ms).join(", ")})` : ""}; ended at ${phase.endedAt}`,
      `    handed to the display: ${phase.display.swaps.shown} pictures of the moving page, ${phase.display.swaps.missed} refreshes without one in ${phase.display.swaps.jerks} jerks: ${phase.display.swaps.onTime} % on time; longest gap ${phase.display.swaps.longestGap} ms, gaps over 50 ms: ${phase.display.swaps.gapsOver50}; ${phase.display.swaps.waited} waited behind the one before`,
      `    as Chromium reports it: ${phase.display.eye.shown} frames shown, ${phase.display.eye.missed} refreshes missed in ${phase.display.eye.jerks} jerks: ${phase.display.eye.onTime} % on time; longest gap ${phase.display.eye.longestGap} ms, gaps over 50 ms: ${phase.display.eye.gapsOver50}; ${phase.display.eye.unseen} frames nobody saw; delay ${phase.display.eye.delay.median} refreshes (up to ${phase.display.eye.delay.max}), changed ${phase.display.eye.delayChanges} times; gaps ${JSON.stringify(phase.display.eye.gaps)}`,
      `    graphics: ${phase.display.full} in full, ${phase.display.partial} late by a refresh, ${phase.display.dropped} dropped; draw to swap ${JSON.stringify(phase.display.drawToSwap)} ms; in Present ${phase.display.presentShare} % of the time, ${phase.display.presentsOver8} of ${phase.display.presents} over 8 ms; raster ${phase.display.rasterMs} ms (longest ${phase.display.rasterMax}); bad seconds ${phase.display.badSeconds.map((s) => `${s.second}s@${s.place}px:${s.bad}`).join(" ") || "none"}`,
    );
  }
  if (result.trace?.compositor) {
    const { compositor, decodes, lateFrames } = result.trace;
    lines.push(
      `compositor: ${compositor.reporters} frames, ${JSON.stringify(compositor.states)}; affecting smoothness ${compositor.affectingSmoothness}, dropped of them ${compositor.droppedAffectingSmoothness}; checkerboarded ${compositor.checkerboarded}; ${JSON.stringify(compositor.frameEvents)}`,
      `pictures decoded while scrolling: ${decodes.count}, ${decodes.totalMs} ms in all, the longest ${decodes.longestMs} ms`,
      `late frames: ${lateFrames.windows} windows, ${lateFrames.ms} ms: ${Object.entries(
        lateFrames.work,
      )
        .map(
          ([where, work]) =>
            `${where} ${work.total} ms ${JSON.stringify(work.kinds)}`,
        )
        .join("; ")}`,
    );
  } else if (result.trace?.error) {
    lines.push(`trace: ${result.trace.error}`);
  }
  if (result.console.length)
    lines.push(`console: ${result.console.join(" | ")}`);
  console.error(lines.join("\n  "));
}
await browser.close();
const json = JSON.stringify(results, null, 2);
if (out) writeFileSync(out, json);
else console.log(json);
