/*
 * The sweep of docs/upgrade-brief.md (A2, step 2): the 15 pages and the 404
 * at the four sizes in the three browsers, and at the window of Fedor's
 * laptop (1265 × 667 at a display scale of 150 %, session 76), against a
 * production server that is already running with MAIL_TRANSPORT=log:
 *
 *   node scripts/sweep.mjs http://localhost:3200 --out=docs/screenshots/s72
 *     [--browser=firefox] [--size=390x844] [--page=/kontakt] [--no-shots]
 *     [--gpu]
 *
 * --gpu lets headless Chromium use the graphics card of this computer, as
 * headless Firefox and WebKit do by themselves: then all three show the 3D
 * scene on the home page, not Chromium the still picture.
 *
 * One browser, one window and one page at a time. Each page is loaded,
 * taken down to its end a screen at a time and back to the top, and then
 * photographed whole. On the way the script notes
 * - what the console says (errors and warnings, with where they come from),
 *   uncaught errors, requests that fail or answer 400 and above;
 * - whether the page is wider than the window, and what sticks out;
 * - text that another box lies over (between the header and the phone
 *   bar), text cut by its own box, pictures that did not load;
 * - text that is still half transparent, or still behind the mask it
 *   appears from, a second after the scroll stopped;
 * - where the headings, pictures and sections stand and what the wardrobe
 *   section shows (the 3D scene or the still picture); when more than one
 *   browser was swept, the summary lists where they differ from the first;
 * - the answer of the page itself: 404 for the one missing address, 200 for
 *   every other one;
 * - the language switch: to the same page in the other language and back,
 *   through the menu, which has the switch at every width (decision 15).
 * The result goes to <out>/sweep.json, the pictures to
 * <out>/<browser>/<size>/<page>.png; a summary is printed for people.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, firefox, webkit } from "@playwright/test";

const PAGES = [
  "/",
  "/en",
  "/leistungen",
  "/leistungen/kuechen",
  "/referenzen",
  "/referenzen/wohnkueche-in-eiche",
  "/ueber-uns",
  "/karriere",
  "/karriere/schreiner",
  "/karriere/danke",
  "/anfrage",
  "/anfrage/danke",
  "/kontakt",
  "/impressum",
  "/datenschutz",
  "/seite-gibt-es-nicht",
];
/** The one address that has to answer 404; every other one answers 200. */
const MISSING = "/seite-gibt-es-nicht";
/** The same pages in the other language, where the switch has to lead. */
const OTHER_LANGUAGE = {
  "/": "/en",
  "/en": "/",
  "/leistungen": "/en/services",
  "/leistungen/kuechen": "/en/services/kitchens",
  "/referenzen": "/en/projects",
  "/referenzen/wohnkueche-in-eiche": null,
  "/ueber-uns": "/en/about",
  "/karriere": "/en/careers",
  "/karriere/schreiner": null,
  "/karriere/danke": "/en/careers/thank-you",
  "/anfrage": "/en/request",
  "/anfrage/danke": "/en/request/thank-you",
  "/kontakt": "/en/contact",
  "/impressum": "/en/imprint",
  "/datenschutz": "/en/privacy",
  "/seite-gibt-es-nicht": "/en",
};
const SIZES = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  // Chrome maximized on 1920 × 1200 at 150 %. The window here is whole
  // pixels wide; the real one is 1264.67 (scripts/measure-width.mjs).
  { width: 1265, height: 667, scale: 1.5 },
];
const BROWSERS = { chromium, firefox, webkit };

const args = process.argv.slice(2);
const option = (name) =>
  args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const base = args.find((arg) => arg.startsWith("http"));
const out = option("out");
const withShots = !args.includes("--no-shots");
if (!base || !out) {
  console.error("usage: node scripts/sweep.mjs <base url> --out=<folder>");
  process.exit(1);
}
const browsers = Object.keys(BROWSERS).filter(
  (name) => !option("browser") || option("browser") === name,
);
const sizes = SIZES.filter(
  ({ width, height }) =>
    !option("size") || option("size") === `${width}x${height}`,
);
const pages = PAGES.filter(
  (path) => !option("page") || option("page") === path,
);

const fileOf = (path) =>
  path === "/" ? "home" : path.slice(1).replaceAll("/", "_");

/** Runs in the page: what is wrong on the screen as it stands now. */
function lookAtScreen() {
  const root = document.documentElement;
  const short = (element) => {
    const id = element.id ? `#${element.id}` : "";
    const name = (element.getAttribute("class") ?? "").split(" ")[0];
    return `${element.tagName.toLowerCase()}${id}${name ? `.${name}` : ""}`;
  };
  const words = (text) => (text ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
  // Hidden on purpose: faded out whole, or kept for screen readers in a
  // box of one pixel (the captions of the scene that are not the current
  // one, the steps of a form that are not open).
  const hiddenOnPurpose = (element) => {
    for (let box = element; box; box = box.parentElement) {
      const style = getComputedStyle(box);
      if (Number(style.opacity) === 0) return true;
      if (
        style.overflowX !== "visible" &&
        (box.clientWidth <= 1 || box.clientHeight <= 1)
      ) {
        return true;
      }
    }
    return false;
  };

  // Wider than the window.
  const sticksOut = [];
  if (root.scrollWidth > root.clientWidth) {
    const clipped = (element) => {
      for (let box = element.parentElement; box; box = box.parentElement) {
        if (getComputedStyle(box).overflowX !== "visible") return true;
      }
      return false;
    };
    for (const element of document.body.querySelectorAll("*")) {
      if (
        element.getBoundingClientRect().right > root.clientWidth + 0.5 &&
        !clipped(element)
      ) {
        sticksOut.push(
          `${short(element)} to ${Math.round(element.getBoundingClientRect().right)} px: ${words(element.textContent)}`,
        );
      }
    }
  }

  // Text under another box, between the header and the phone bar.
  const bars = [...document.querySelectorAll("[data-sticky-bar]")].filter(
    (bar) => getComputedStyle(bar).display !== "none",
  );
  let top = 0;
  let bottom = window.innerHeight;
  for (const bar of bars) {
    const box = bar.getBoundingClientRect();
    if (box.top <= 1) top = Math.max(top, box.bottom);
    else if (box.bottom >= window.innerHeight - 1) {
      bottom = Math.min(bottom, box.top);
    }
  }
  const covered = [];
  const cut = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent.trim()) continue;
    const element = node.parentElement;
    if (
      !element ||
      element.closest(
        "[data-sticky-bar], script, style, noscript, .sr-only, [hidden], dialog:not([open]), [popover]:not(:popover-open)",
      )
    ) {
      continue;
    }
    const style = getComputedStyle(element);
    if (style.visibility === "hidden" || style.display === "none") continue;
    if (hiddenOnPurpose(element)) continue;
    // A word of a heading on its way out from behind its mask (.word,
    // AGENTS.md rule 13): for that moment it lies under the mask of the
    // line below. Whether it arrived is asked at rest (lookAtPage).
    if (element.matches(".word > span") && style.transform !== "none") {
      continue;
    }
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const box of range.getClientRects()) {
      if (box.width < 2 || box.height < 2) continue;
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      if (y <= top + 1 || y >= bottom - 1 || x < 0 || x >= root.clientWidth) {
        continue;
      }
      const hit = document.elementFromPoint(x, y);
      if (!hit || hit === element) continue;
      if (element.contains(hit) || hit.contains(element)) continue;
      const key = `${short(element)} under ${short(hit)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      covered.push(`${key}: ${words(node.textContent)}`);
    }
    // Cut by its own box.
    if (!seen.has(element) && element.clientWidth > 0) {
      seen.add(element);
      const hidesX = style.overflowX !== "visible";
      const hidesY = style.overflowY !== "visible";
      if (
        (hidesX && element.scrollWidth > element.clientWidth + 1) ||
        (hidesY && element.scrollHeight > element.clientHeight + 1)
      ) {
        const box = element.getBoundingClientRect();
        if (box.bottom > top && box.top < bottom) {
          cut.push(
            `${short(element)} ${element.scrollWidth}x${element.scrollHeight} in ${element.clientWidth}x${element.clientHeight}: ${words(node.textContent)}`,
          );
        }
      }
    }
  }
  return {
    scroll: root.scrollWidth,
    client: root.clientWidth,
    sticksOut,
    covered,
    cut,
  };
}

/** Runs in the page at rest, back at the top: what stayed wrong, and where things stand. */
function lookAtPage() {
  const words = (text) => (text ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
  const faded = [];
  for (const element of document.body.querySelectorAll("*")) {
    const style = getComputedStyle(element);
    // In a box that is not laid out (a step of a form that is not open),
    // nobody sees how transparent it is.
    if (
      Number(style.opacity) < 1 &&
      style.display !== "none" &&
      element.getClientRects().length > 0
    ) {
      const text = words(element.textContent);
      if (text && !element.closest("[aria-hidden='true'], .sr-only")) {
        faded.push(
          `${element.tagName.toLowerCase()} opacity ${style.opacity}: ${text}`,
        );
      }
    }
  }
  // Still behind its mask: a word of a heading, or a photo in its frame.
  for (const part of document.body.querySelectorAll(
    ".word > span, .photo-clip, .photo-inner",
  )) {
    if (
      getComputedStyle(part).transform !== "none" &&
      part.getClientRects().length > 0
    ) {
      faded.push(
        `${part.tagName.toLowerCase()} behind its mask: ${
          words(part.textContent) ||
          part.querySelector("img")?.getAttribute("alt") ||
          "a photo"
        }`,
      );
    }
  }
  // A picture without a box is not shown and, loading lazily, was never
  // asked for: the frame of the 3D scene that does not fit this window.
  const pictures = [...document.images]
    .filter((image) => image.getClientRects().length > 0)
    .filter((image) => !(image.complete && image.naturalWidth > 0))
    .map((image) => image.currentSrc || image.src);
  const place = (element, index) => {
    const box = element.getBoundingClientRect();
    return {
      key: `${element.tagName.toLowerCase()}[${index}]`,
      text: words(element.textContent),
      x: Math.round(box.left + window.scrollX),
      y: Math.round(box.top + window.scrollY),
      width: Math.round(box.width),
      height: Math.round(box.height),
    };
  };
  const places = [];
  for (const selector of ["h1", "h2", "h3", "main section", "img", "footer"]) {
    [...document.querySelectorAll(selector)]
      .filter((element) => element.getClientRects().length > 0)
      .forEach((element, index) => {
        places.push({ ...place(element, index), selector });
      });
  }
  const section = document.querySelector(
    'section[aria-labelledby="szene-titel"]',
  );
  return {
    path: location.pathname,
    language: document.documentElement.lang,
    title: document.title,
    headings: [...document.querySelectorAll("h1")].map((h1) =>
      words(h1.textContent),
    ),
    height: document.documentElement.scrollHeight,
    waiting: document.querySelectorAll("[data-motion-state]").length,
    faded,
    pictures,
    places,
    scene: section
      ? {
          canvas: section.querySelectorAll("canvas").length,
          // The runs the browser holds the panel over (sticky, session 77).
          pinned: [...document.querySelectorAll("[data-scene-run]")].filter(
            (run) => run.getClientRects().length > 0,
          ).length,
          captions: section.querySelectorAll("ol > li").length,
          marked: section.querySelectorAll("[aria-current]").length,
        }
      : null,
  };
}

/** Goes to the same page in the other language and back; says what went wrong. */
async function switchLanguage(page, path) {
  const target = OTHER_LANGUAGE[path];
  const english = path.startsWith("/en");
  const there = english ? "DE – Deutsch" : "EN – English";
  const back = english ? "EN – English" : "DE – Deutsch";
  const menu = english ? "Menu" : "Menü";
  const problems = [];
  // The switch is in the menu at every width since decision 15 (session
  // 79): the menu opens over the whole window from "Menü" of the header.
  const click = async (name, menuName) => {
    await page
      .locator("body > header")
      .getByRole("button", { name: menuName, exact: true })
      .click();
    const menu = page.getByRole("dialog");
    await menu.waitFor({ state: "visible", timeout: 5000 });
    await menu.getByRole("link", { name }).click();
  };
  try {
    await click(there, menu);
    await page.waitForFunction(
      (language) => document.documentElement.lang === language,
      english ? "de" : "en",
      { timeout: 10_000 },
    );
    const landed = new URL(page.url()).pathname;
    if (target && landed !== target) {
      problems.push(`the switch led to ${landed}, not ${target}`);
    }
    if ((await page.locator("h1").count()) !== 1) {
      problems.push(`${landed} has no single H1`);
    }
    if (path === "/seite-gibt-es-nicht") return { landed, problems };
    await click(back, english ? "Menü" : "Menu");
    await page.waitForFunction(
      (language) => document.documentElement.lang === language,
      english ? "en" : "de",
      { timeout: 10_000 },
    );
    const returned = new URL(page.url()).pathname;
    if (returned !== path) problems.push(`back led to ${returned}`);
    return { landed, problems };
  } catch (error) {
    problems.push(`the switch failed: ${String(error).split("\n")[0]}`);
    return { landed: null, problems };
  }
}

async function sweepPage(browser, name, size, path) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: size.scale ?? 1,
  });
  const page = await context.newPage();
  const consoleLines = [];
  const requests = [];
  page.on("console", (message) => {
    const type = message.type();
    if (type !== "error" && type !== "warning") return;
    const { url, lineNumber } = message.location();
    consoleLines.push(`${type}: ${message.text()} (${url}:${lineNumber})`);
  });
  page.on("pageerror", (error) =>
    consoleLines.push(`pageerror: ${error.message}`),
  );
  page.on("requestfailed", (request) => {
    requests.push(
      `failed: ${request.url()} ${request.failure()?.errorText ?? ""}`,
    );
  });
  page.on("response", (response) => {
    const own = new URL(response.url()).pathname === path;
    if (response.status() >= 400 && !(own && response.status() === 404)) {
      requests.push(`${response.status()}: ${response.url()}`);
    }
  });

  const result = { browser: name, size: `${size.width}x${size.height}`, path };
  try {
    const response = await page.goto(base + path, { waitUntil: "load" });
    result.status = response?.status();
    await page.evaluate(() => document.fonts.ready);

    const screens = [];
    const note = async (at) => {
      const seen = await page.evaluate(lookAtScreen);
      screens.push({ at, ...seen });
      // The window as it stood when something lay over a text or stuck out.
      if (withShots && (seen.covered.length || seen.sticksOut.length)) {
        const folder = join(out, name, result.size, "found");
        mkdirSync(folder, { recursive: true });
        await page.screenshot({
          path: join(folder, `${fileOf(path)}-${at.replaceAll(" ", "-")}.png`),
        });
      }
    };
    await note("first paint");
    // Down a screen at a time, as far as the page goes while it grows.
    for (let step = 1; step < 200; step++) {
      const { y, end } = await page.evaluate((step) => {
        const y = step * window.innerHeight;
        window.scrollTo({ top: y, behavior: "instant" });
        return {
          y: window.scrollY,
          end:
            window.scrollY + window.innerHeight >=
            document.documentElement.scrollHeight - 1,
        };
      }, step);
      await page.waitForTimeout(150);
      await note(`${Math.round(y)} px`);
      if (end) break;
    }
    await page.waitForTimeout(600);
    result.end = await page.evaluate(() => {
      const footer = document.querySelector("footer");
      const bar = [...document.querySelectorAll("nav[data-sticky-bar]")].find(
        (nav) => getComputedStyle(nav).display !== "none",
      );
      return {
        footerBottom: footer
          ? Math.round(footer.getBoundingClientRect().bottom)
          : null,
        barTop: bar ? Math.round(bar.getBoundingClientRect().top) : null,
        barBottom: bar ? Math.round(bar.getBoundingClientRect().bottom) : null,
        window: window.innerHeight,
      };
    });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    // Every motion has come to rest a second after the scroll stopped.
    await page.waitForTimeout(1100);
    await note("back at the top");
    Object.assign(result, await page.evaluate(lookAtPage));

    result.wide = screens
      .filter((screen) => screen.scroll > screen.client)
      .map(
        ({ at, scroll, client, sticksOut }) =>
          `${at}: ${scroll} in ${client}: ${sticksOut.slice(0, 5).join(" | ")}`,
      );
    result.covered = [...new Set(screens.flatMap((screen) => screen.covered))];
    result.cut = [...new Set(screens.flatMap((screen) => screen.cut))];

    if (withShots) {
      const folder = join(out, name, result.size);
      mkdirSync(folder, { recursive: true });
      result.shot = join(folder, `${fileOf(path)}.png`);
      await page.screenshot({ path: result.shot, fullPage: true });
      result.shotOf = await page.evaluate(() => location.pathname);
    }
    result.languageSwitch = await switchLanguage(page, path);
  } catch (error) {
    result.failed = String(error).split("\n")[0];
  }
  result.console = consoleLines;
  result.requests = requests;
  await context.close();
  return result;
}

/** What the section of the wardrobe shows: the 3D scene or the still picture. */
const sceneOf = (result) =>
  result.scene?.canvas && result.scene?.pinned
    ? "the 3D scene"
    : result.scene?.canvas
      ? "a canvas that is not pinned"
      : "the still picture";

/**
 * The browsers against the first one, page by page: the height of the page,
 * what the wardrobe section shows, and where headings, sections and
 * pictures stand (more than 6 px apart in place or size).
 */
function differences(results) {
  const LIMIT = 6;
  const lines = [];
  const [first, ...others] = [...new Set(results.map((r) => r.browser))];
  for (const base of results.filter((r) => r.browser === first)) {
    for (const name of others) {
      const other = results.find(
        (r) =>
          r.browser === name && r.size === base.size && r.path === base.path,
      );
      if (!other || base.failed || other.failed) continue;
      const found = [];
      if (Math.abs(other.height - base.height) > LIMIT) {
        found.push(`page ${other.height} px high, ${first} ${base.height}`);
      }
      if (base.scene && sceneOf(base) !== sceneOf(other)) {
        found.push(`${sceneOf(other)}, ${first} ${sceneOf(base)}`);
      }
      const places = new Map(
        (other.places ?? []).map((place) => [
          `${place.selector}|${place.key}`,
          place,
        ]),
      );
      for (const place of base.places ?? []) {
        const there = places.get(`${place.selector}|${place.key}`);
        const what = `${place.key} "${place.text.slice(0, 24)}"`;
        if (!there) {
          found.push(`no ${what}`);
          continue;
        }
        const apart = ["x", "width", "height"]
          .map((side) => [side, there[side] - place[side]])
          .filter(([, by]) => Math.abs(by) > LIMIT);
        if (apart.length) {
          found.push(
            `${what}: ${apart.map(([side, by]) => `${side} ${by > 0 ? "+" : ""}${Math.round(by)}`).join(", ")}`,
          );
        }
      }
      if (found.length) {
        lines.push(
          `${name} ${base.size} ${base.path}:\n  ${found.slice(0, 12).join("\n  ")}${found.length > 12 ? `\n  and ${found.length - 12} more` : ""}`,
        );
      }
    }
  }
  return lines;
}

const results = [];
for (const name of browsers) {
  const browser = await BROWSERS[name].launch(
    name === "chromium" && args.includes("--gpu")
      ? {
          args: ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"],
        }
      : {},
  );
  for (const size of sizes) {
    for (const path of pages) {
      const result = await sweepPage(browser, name, size, path);
      results.push(result);
      const expected = path === MISSING ? 404 : 200;
      const problems = [
        result.failed,
        result.failed || result.status === expected
          ? null
          : `answered ${result.status}, not ${expected}`,
        ...(result.console ?? []),
        ...(result.requests ?? []),
        ...(result.wide ?? []).map((line) => `wide: ${line}`),
        ...(result.covered ?? []).map((line) => `covered: ${line}`),
        ...(result.cut ?? []).map((line) => `cut: ${line}`),
        ...(result.faded ?? []).map((line) => `faded: ${line}`),
        ...(result.pictures ?? []).map((line) => `no picture: ${line}`),
        ...(result.languageSwitch?.problems ?? []),
        result.waiting ? `${result.waiting} blocks still waiting` : null,
        result.headings?.length === 1 ? null : "no single H1",
        result.end?.barTop !== null &&
        result.end?.footerBottom > result.end?.barTop + 1
          ? `the phone bar lies over the footer by ${result.end.footerBottom - result.end.barTop} px`
          : null,
      ].filter(Boolean);
      // On the home page: what stands in the section of the wardrobe.
      const scene = result.scene ? ` [${sceneOf(result)}]` : "";
      console.error(
        `${name} ${result.size} ${path}${scene}: ${problems.length ? `\n  ${problems.join("\n  ")}` : "clean"}`,
      );
    }
  }
  await browser.close();
}

mkdirSync(out, { recursive: true });
const file = join(
  out,
  `sweep${option("browser") ? `-${option("browser")}` : ""}.json`,
);
writeFileSync(file, JSON.stringify(results, null, 1));
console.error(`\n${results.length} pages swept, written to ${file}`);
if (browsers.length > 1) {
  const apart = differences(results);
  console.error(
    apart.length
      ? `\nThe browsers differ on ${apart.length} pages:\n${apart.join("\n")}`
      : "\nThe browsers show every page alike.",
  );
}
