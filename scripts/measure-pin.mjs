/*
 * Measures the pin of the 3D scene as the display shows it (session 77):
 * whether the pinned panel ever lags behind the page for a frame or more
 * on its way in and out of the pin. Without Lenis the browser scrolls the
 * page on its own thread, and a pin that a script sets on the scroll event
 * can come a frame late: the page has moved on, the panel with it, and the
 * next frame puts it back.
 *
 *   node scripts/measure-pin.mjs http://localhost:3200
 *     [--label=<text>] [--out=<folder>] [--query=<text>]
 *     [--minimize=<program>] [--runs=<n, 1>]
 *
 * The installed Google Chrome with a fresh profile, maximized, the wheel
 * of Windows (scripts/wheel-input.ps1), as scripts/measure-wheel.mjs has
 * them. Chrome sends what it composites (DevTools screencast) while the
 * wheel takes the page down through the pin and back up. Two kinds of mark
 * are put into the page: small cyan squares down its left edge, every 200
 * px of the document, which move with the page, and a magenta line along
 * the top of the scene's frame, which moves with the panel. In every frame
 * the cyan squares say where the page stands on the display, the magenta
 * line where the panel is; with the start and the length of the pin (read
 * from the page at rest) the place of the panel is known for each place of
 * the page. A frame with the panel more than 3 px from its place is a frame
 * the eye sees the panel jump.
 *
 * The result goes to <out>/<label>.json, a summary to the console.
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const option = (name) =>
  args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const base = args.find((arg) => arg.startsWith("http"));
if (!base) {
  console.error("usage: node scripts/measure-pin.mjs <base url> [options]");
  process.exit(1);
}
const label = option("label") ?? "pin";
const outFolder = option("out") ?? "docs/screenshots/s77/pin";
const query = option("query") ?? "";
const minimize = (option("minimize") ?? "").split(",").filter(Boolean);
const runs = Number(option("runs") ?? 1);

/** Marks every this many px of the document. */
const EVERY = 200;
/** A frame with the panel further than this from its place, in CSS px. */
const OFF = 3;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The pointer and the wheel of Windows (as in scripts/measure-wheel.mjs). */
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
    plan: (steps) =>
      send(
        `plan ${steps.map(([at, n]) => `${Math.round(at)}:${n}`).join(",")}`,
      ),
    stop: () => child.stdin.write("quit\n"),
  };
}

/** Chrome as a person starts it (as in scripts/measure-wheel.mjs). */
async function startChrome() {
  const profile = mkdtempSync(join(tmpdir(), "schr1-pin-"));
  mkdirSync(join(profile, "Default"), { recursive: true });
  writeFileSync(
    join(profile, "Default", "Preferences"),
    JSON.stringify({ bookmark_bar: { show_on_all_tabs: true } }),
  );
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chrome",
    headless: false,
    viewport: null,
    ignoreDefaultArgs: true,
    args: [
      "--remote-debugging-pipe",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--start-maximized",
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

/** Runs in the page: the marks, and the page's own log of its scroll. */
function marks(every) {
  const log = [];
  Object.assign(window, { pinLog: log });
  addEventListener(
    "scroll",
    () =>
      log.push([performance.timeOrigin + performance.now(), window.scrollY]),
    { passive: true },
  );
  addEventListener("DOMContentLoaded", () => {
    const sheet = document.createElement("style");
    sheet.textContent = `
      [data-scene-frame] { border-top: 4px solid #ff00ff !important; }
      .pin-mark { position: absolute; left: 4px; width: 14px; height: 6px;
        background: #00ffff; z-index: 2147483647; pointer-events: none; }`;
    document.head.append(sheet);
    const place = () => {
      for (const old of document.querySelectorAll(".pin-mark")) old.remove();
      const height = document.documentElement.scrollHeight;
      for (let y = 0; y < height; y += every) {
        const mark = document.createElement("div");
        mark.className = "pin-mark";
        mark.style.top = `${y}px`;
        document.body.append(mark);
      }
    };
    place();
    // The page grows when the pin comes: the marks follow.
    new ResizeObserver(place).observe(document.documentElement);
  });
}

/** Where the pin is: its start, its length, the frame's line in the page. */
async function readPin(page) {
  return page.evaluate(async () => {
    const frame = () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    const line = document.querySelector("[data-scene-frame]");
    const section = line?.closest("section");
    if (!line || !section) return null;
    const from = window.scrollY;
    const top = () => line.getBoundingClientRect().top;
    // Before the pin: the line's place in the document.
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, sectionTop - 200);
    await frame();
    const lineInPage = top() + window.scrollY;
    // A screen into the section the panel is surely held: where the line
    // stands there, it stands all through the pin, which starts where the
    // page brings the line to that place.
    window.scrollTo(0, sectionTop + window.innerHeight);
    await frame();
    const held = top();
    const start = Math.round(lineInPage - held);
    let low = start;
    let high = start + 6 * window.innerHeight;
    while (high - low > 2) {
      const mid = Math.round((low + high) / 2);
      window.scrollTo(0, mid);
      await frame();
      if (Math.abs(top() - held) < 1) low = mid;
      else high = mid;
    }
    window.scrollTo(0, from);
    await frame();
    const box = line.getBoundingClientRect();
    return {
      start,
      length: low - start,
      lineInPage,
      held,
      column: Math.round(box.left + box.width / 2),
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      dpr: window.devicePixelRatio,
      pinSpacer: document.querySelector(".pin-spacer") !== null,
    };
  });
}

/** Where the panel should be on the display when the page stands at `y`. */
const expectedLine = (pin, y) =>
  y < pin.start
    ? pin.lineInPage - y
    : y <= pin.start + pin.length
      ? pin.held
      : pin.lineInPage - y + pin.length;

/** The rows of a colour in one column of a raw RGB image. */
function runsOf(raw, width, height, x, match) {
  const rows = [];
  let open = null;
  for (let y = 0; y < height; y += 1) {
    const at = (y * width + x) * 3;
    const hit = match(raw[at], raw[at + 1], raw[at + 2]);
    if (hit && open === null) open = y;
    if (!hit && open !== null) {
      rows.push([open, y - 1]);
      open = null;
    }
  }
  if (open !== null) rows.push([open, height - 1]);
  return rows;
}
const cyan = (r, g, b) => r < 90 && g > 170 && b > 170;
const magenta = (r, g, b) => r > 170 && g < 90 && b > 170;

/** Reads one frame: where the page stands and where the panel's line is. */
async function readFrame(data, pin, near) {
  const { data: raw, info } = await sharp(Buffer.from(data, "base64"))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  // CSS px of the window per px of the frame.
  const scale = pin.innerWidth / info.width;
  const markX = Math.round(11 / scale);
  const lineX = Math.min(info.width - 1, Math.round(pin.column / scale));
  const squares = runsOf(raw, info.width, info.height, markX, cyan)
    .map(([a, b]) => ((a + b) / 2) * scale)
    .filter((center) => center > 2 && center < pin.innerHeight - 2);
  if (squares.length === 0) return null;
  // Each square is at n * EVERY + 3 in the document; the n that puts the
  // page nearest to where its own log has it at that moment (the display
  // is a frame or two from the main thread, far less than EVERY / 2).
  const first = squares[0];
  const guess = Math.round((near + first - 3) / EVERY);
  let best = null;
  for (const n of [guess - 1, guess, guess + 1]) {
    const y = n * EVERY + 3 - first;
    if (best === null || Math.abs(y - near) < Math.abs(best - near)) best = y;
  }
  const lines = runsOf(raw, info.width, info.height, lineX, magenta).map(
    ([a]) => a * scale,
  );
  return { y: best, line: lines[0] ?? null };
}

/** One pass of the wheel: down through the pin and back up. */
async function wheelThrough(input, notches, direction) {
  const sign = direction === "down" ? -1 : 1;
  const steps = [];
  let at = 0;
  // Single notches first, then series of four, as in measure-wheel.
  for (let i = 0; i < 6; i += 1) {
    steps.push([at, sign]);
    at += 450;
  }
  for (let left = notches - 6; left > 0; left -= 4) {
    for (let n = 0; n < Math.min(4, left); n += 1)
      steps.push([at + n * 45, sign]);
    at += 800;
  }
  await input.plan(steps);
  await sleep(1800);
}

async function measure(run) {
  const { context, close } = await startChrome();
  const input = startInput();
  await input.ready;
  try {
    await context.addInitScript(marks, EVERY);
    const page = context.pages()[0] ?? (await context.newPage());
    await page.bringToFront();
    const address = new URL("/", base);
    if (query) address.search = query;
    await page.goto(address.href, { waitUntil: "load" });
    const win = await page.evaluate(() => ({
      x: window.screenX,
      y: window.screenY,
      outerWidth: window.outerWidth,
      outerHeight: window.outerHeight,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      dpr: window.devicePixelRatio,
    }));
    const side = (win.outerWidth - win.innerWidth) / 2;
    const topBar = win.outerHeight - win.innerHeight - side;
    const pointer = [
      (win.x + side + win.innerWidth / 2) * win.dpr,
      (win.y + topBar + win.innerHeight / 2) * win.dpr,
    ];
    for (const name of minimize) await input.minimize(name);
    const front = await input.front();
    await sleep(300);
    await input.move(...pointer);
    const under = await input.under(...pointer);
    if (!front.startsWith("done") || !under.endsWith("Google Chrome")) {
      throw new Error(
        `The pointer is not over Chrome: "${front}", "${under}".`,
      );
    }
    // A screen and a half above the section: the visitor heads for it, the
    // pin comes; the scene may come too, at this pause.
    await page.evaluate(() => {
      const section = document
        .querySelector("[data-scene-frame]")
        ?.closest("section");
      if (!section) throw new Error("no scene on this page");
      const top = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, top - 1.5 * window.innerHeight);
    });
    await sleep(500);
    await input.plan([[0, -1]]);
    await sleep(3500);
    const pin = await readPin(page);
    if (!pin) throw new Error("the scene's frame is not on the page");
    const startY = await page.evaluate(() => window.scrollY);

    const cdp = await context.newCDPSession(page);
    const frames = [];
    cdp.on("Page.screencastFrame", (event) => {
      frames.push({ at: event.metadata.timestamp, data: event.data });
      cdp
        .send("Page.screencastFrameAck", { sessionId: event.sessionId })
        .catch(() => {});
    });
    await cdp.send("Page.startScreencast", {
      format: "jpeg",
      quality: 70,
      maxWidth: 960,
      maxHeight: 960,
      everyNthFrame: 1,
    });
    await sleep(300);
    // Down from a screen and a half above the pin to a screen below its end.
    const down = Math.ceil(
      (pin.start + pin.length + win.innerHeight - startY) / 100,
    );
    await wheelThrough(input, down, "down");
    const middle = frames.length;
    await wheelThrough(input, down, "up");
    await cdp.send("Page.stopScreencast");
    const log = await page.evaluate(() => window.pinLog);
    /** Where the page's own log has the page at `at` (epoch ms). */
    const logged = (at) => {
      let y = startY;
      for (const [time, place] of log) {
        if (time > at) break;
        y = place;
      }
      return y;
    };

    const read = [];
    for (const [index, frame] of frames.entries()) {
      const seen = await readFrame(frame.data, pin, logged(frame.at * 1000));
      if (!seen) continue;
      const want = expectedLine(pin, seen.y);
      read.push({
        at: frame.at,
        pass: index < middle ? "down" : "up",
        y: Math.round(seen.y),
        line: seen.line === null ? null : Math.round(seen.line),
        want: Math.round(want),
        off: seen.line === null ? null : Math.round(seen.line - want),
      });
    }
    const near = (row, edge) => Math.abs(row.y - edge) < 400;
    const summary = {};
    for (const pass of ["down", "up"]) {
      for (const [name, edge] of [
        ["in", pin.start],
        ["out", pin.start + pin.length],
      ]) {
        const rows = read.filter(
          (row) => row.pass === pass && near(row, edge) && row.line !== null,
        );
        const off = rows.filter((row) => Math.abs(row.off) > OFF);
        summary[`${pass} ${name}`] = {
          frames: rows.length,
          off: off.length,
          worst: rows.reduce((max, row) => Math.max(max, Math.abs(row.off)), 0),
          offRows: off.slice(0, 8),
        };
      }
    }
    const all = read.filter((row) => row.line !== null);
    const result = {
      label,
      run,
      pin,
      frames: frames.length,
      read: read.length,
      offAnywhere: all.filter((row) => Math.abs(row.off) > OFF).length,
      summary,
      rows: read,
    };
    return result;
  } finally {
    if (minimize.length > 0) await input.restore().catch(() => {});
    input.stop();
    await close();
  }
}

mkdirSync(outFolder, { recursive: true });
for (let run = 1; run <= runs; run += 1) {
  const result = await measure(run);
  writeFileSync(
    join(outFolder, `${label}-${run}.json`),
    JSON.stringify(result, null, 1),
  );
  console.log(
    `\n=== ${label} run ${run}: pin from ${result.pin.start} for ${result.pin.length} px (${result.pin.pinSpacer ? "ScrollTrigger pin" : "no pin-spacer"}), ${result.frames} frames, ${result.read} read, panel off its place by more than ${OFF} px: ${result.offAnywhere}`,
  );
  for (const [name, part] of Object.entries(result.summary)) {
    console.log(
      `  ${name}: ${part.frames} frames near the edge, ${part.off} off (worst ${part.worst} px)${part.offRows.length ? ` — ${part.offRows.map((row) => `y ${row.y} line ${row.line} want ${row.want}`).join("; ")}` : ""}`,
    );
  }
}
