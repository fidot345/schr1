/*
 * The sheets Fedor looks at. Made for docs/upgrade-brief.md, B1 step 4
 * (the style page next to three sites); since B2 (session 75) the home
 * page stands where the style page stood, and the sheets of B2 step 12
 * come from here too. Against a production build (`npm run build`,
 * `npx next start -p 3210`):
 *
 *   node scripts/stil-sheets.mjs http://localhost:3210 --out=docs/screenshots/s75
 *     [--only=home,sites,sheets,contrast,before,still,scene,photos]
 *     [--before=http://localhost:3201] [--sites=docs/screenshots/s73/parts]
 *     [--scene=BEFORE_DIR,AFTER_DIR] [--plain=DIR] [--sizes=768x1024,1920x1080]
 *
 * home      the home page at 1440×900 and 390×844: the first screen and
 *           the whole page.
 * sites     the first screen of the three reference sites at the same two
 *           sizes, their cookie banners declined. This step alone visits
 *           other people's sites; with --sites=DIR the pictures of an
 *           earlier run are taken from DIR and nobody is visited.
 * sheets    per size, the first screen of the home page next to the three
 *           sites.
 * contrast  the text of the first screen against the pixels under it; the
 *           script fails when a text has less contrast than WCAG asks for
 *           its size (4.5:1, large text 3:1).
 * before    with --before=URL (the build of the branch to compare with):
 *           the whole home page before and after, at the four sizes of
 *           scripts/sweep.mjs in Chromium, Firefox and WebKit.
 * still     with --before=URL: the still picture of the 3D scene, as a
 *           browser without a graphics card shows it, before and after.
 * scene     with --scene=BEFORE_DIR,AFTER_DIR: the frames that
 *           `scripts/measure-scene.mjs --gpu --shots=DIR` saved of the two
 *           builds, one row under the other.
 * photos    all masters of src/assets/photos with their numbers, as
 *           cropped; and with --plain=DIR (`node scripts/make-photos.ts
 *           --plain DIR`) four of them before and after the tone grade.
 *
 * Not in the list by default: before, still, scene (they need a second
 * build or the frames) and photos. The pictures are not committed
 * (docs/screenshots is for looking at).
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { chromium, firefox, webkit } from "@playwright/test";
import sharp from "sharp";

/** The two sizes of the brief; --sizes puts others in their place. */
const DEFAULT_SIZES = "1440x900,390x844";
/** The four sizes of scripts/sweep.mjs, for the page before and after. */
const ALL_SIZES = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];
const BROWSERS = { chromium, firefox, webkit };
const SCENE = 'section[aria-labelledby="szene-titel"]';
const SITES = [
  { id: "zeitraum", name: "Zeitraum", url: "https://www.zeitraum-moebel.de" },
  { id: "team7", name: "TEAM 7", url: "https://www.team7-home.com/de/de/" },
  { id: "holzrausch", name: "Holzrausch", url: "https://www.holzrausch.de" },
];
/** What a button that declines cookies says, the strictest first. */
const DECLINE = [
  /^alle ablehnen$/i,
  /^ablehnen$/i,
  /ablehnen/i,
  /nur (technisch )?(notwendige|erforderliche|essenzielle)/i,
  /^(decline|reject)( all)?$/i,
  /verweigern/i,
];
/** The masters shown before and after the grade. */
const GRADE_SAMPLES = ["04-", "09-", "12-", "18-"];
const MASTERS = "src/assets/photos";
const PAPER = "#f6f4ef";

const args = process.argv.slice(2);
const base = args.find((arg) => arg.startsWith("http"));
const option = (name) =>
  args.find((arg) => arg.startsWith(`--${name}=`))?.split("=")[1];
const out = option("out") ?? "docs/screenshots/s75";
const only = option("only")?.split(",") ?? [
  "home",
  "sites",
  "sheets",
  "contrast",
];
const plain = option("plain");
const before = option("before");
const sitesFrom = option("sites");
const sceneFrames = option("scene")?.split(",");
const SIZES = (option("sizes") ?? DEFAULT_SIZES).split(",").map((size) => {
  const [width, height] = size.split("x").map(Number);
  return { width, height };
});

if (
  !base &&
  only.some((part) => ["home", "contrast", "before", "still"].includes(part))
) {
  console.error("The address of the server is missing.");
  process.exit(1);
}
if (!before && only.some((part) => part === "before" || part === "still")) {
  console.error("--before=URL is missing: the build to compare with.");
  process.exit(1);
}
mkdirSync(join(out, "parts"), { recursive: true });

const sizeName = ({ width, height }) => `${width}x${height}`;
const part = (name) => join(out, "parts", name);

/** A line of text as a picture, for the captions of a sheet. */
const caption = (text, width, height = 44) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
      `<text x="0" y="${Math.round(height * 0.68)}" font-family="Arial, sans-serif" ` +
      `font-size="${Math.round(height * 0.5)}" fill="#1c1a17">${text
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")}</text></svg>`,
  );

/** Pictures in a grid, each under its caption. */
const sheet = async (cells, columns, file) => {
  const gap = 32;
  const label = 44;
  const sized = await Promise.all(
    cells.map(async (cell) => ({
      ...cell,
      ...(await sharp(cell.input).metadata()),
    })),
  );
  const cellWidth = Math.max(...sized.map(({ width }) => width));
  const cellHeight = Math.max(...sized.map(({ height }) => height));
  const rows = Math.ceil(cells.length / columns);

  await sharp({
    create: {
      width: columns * (cellWidth + gap) + gap,
      height: rows * (cellHeight + label + gap) + gap,
      channels: 3,
      background: "#ffffff",
    },
  })
    .composite(
      sized.flatMap(({ input, text }, index) => {
        const left = gap + (index % columns) * (cellWidth + gap);
        const top =
          gap + Math.floor(index / columns) * (cellHeight + label + gap);
        return [
          { input: caption(text, cellWidth, label), left, top },
          { input, left, top: top + label },
        ];
      }),
    )
    .jpeg({ quality: 90 })
    .toFile(file);
  console.log(`  ${file}`);
};

const browser = only.some((name) =>
  ["home", "sites", "contrast", "still"].includes(name),
)
  ? await chromium.launch()
  : null;

const open = async (size, url, from = browser) => {
  const context = await from.newContext({
    viewport: size,
    deviceScaleFactor: 1,
    locale: "de-DE",
    // Firefox knows no phone: there a narrow window is all there is.
    ...(from.browserType().name() === "firefox"
      ? {}
      : { isMobile: size.width < 600, hasTouch: size.width < 600 }),
  });
  const page = await context.newPage();
  const said = [];
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) {
      said.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on("pageerror", (error) => said.push(`error: ${error.message}`));
  await page.goto(url, { waitUntil: "load", timeout: 120_000 });
  await page
    .waitForLoadState("networkidle", { timeout: 30_000 })
    .catch(() => {});
  return { context, page, said };
};

/* ---------- The home page ---------- */

/**
 * The whole page as it stands at rest: down a screen at a time, so every
 * photo loads and every block has appeared, then back to the top.
 */
const wholePage = async (page, size, file) => {
  const total = await page.evaluate(
    () => document.documentElement.scrollHeight,
  );
  for (let y = 0; y < total; y += size.height * 0.8) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(350);
  }
  await page
    .waitForLoadState("networkidle", { timeout: 30_000 })
    .catch(() => {});
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: file, fullPage: true });
};

if (only.includes("home")) {
  console.log("The home page");
  for (const size of SIZES) {
    const { context, page, said } = await open(size, `${base}/`);
    await page.waitForTimeout(1800);
    await page.screenshot({ path: part(`home-${sizeName(size)}.png`) });
    const whole = join(out, `home-${sizeName(size)}-whole.png`);
    await wholePage(page, size, whole);
    console.log(
      `  ${whole}${said.length ? `\n    ${said.join("\n    ")}` : ""}`,
    );
    await context.close();
  }
}

/* ---------- The text on the photo ---------- */

const luminance = ([r, g, b]) => {
  const [x, y, z] = [r, g, b].map((value) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
};
const ratio = (one, other) => {
  const [light, dark] = [luminance(one), luminance(other)].sort(
    (a, b) => b - a,
  );
  return (light + 0.05) / (dark + 0.05);
};

let tooFaint = 0;

if (only.includes("contrast")) {
  console.log("The text on the photo of the first screen");
  for (const size of SIZES) {
    const { context, page } = await open(size, `${base}/`);
    await page.waitForTimeout(1800);

    // Every piece of text of the first screen and of the header over it,
    // the light button apart: it brings its own ground.
    const texts = await page.evaluate(() => {
      const hero = document.querySelector(".hero-field");
      const bar = document.querySelector("[data-over]");
      const found = [];
      // A button with a fill of its own brings its ground with it.
      const light = (element) => {
        const button = element.closest("a, button");
        if (!button) return false;
        const fill = getComputedStyle(button).backgroundColor.match(/[\d.]+/g);
        return fill.length < 4 || Number(fill[3]) > 0;
      };
      const nodes = [];
      for (const root of [hero, bar]) {
        if (!root) continue;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          nodes.push(node);
        }
      }
      for (const node of nodes) {
        const parent = node.parentElement;
        if (
          !node.textContent.trim() ||
          light(parent) ||
          parent.closest(".sr-only, dialog:not([open])")
        ) {
          continue;
        }
        const range = document.createRange();
        range.selectNodeContents(node);
        const box = range.getBoundingClientRect();
        const style = getComputedStyle(parent);
        if (
          box.width === 0 ||
          box.height < 2 ||
          !parent.checkVisibility({ visibilityProperty: true })
        ) {
          continue;
        }
        found.push({
          text: node.textContent.trim(),
          box: { x: box.x, y: box.y, width: box.width, height: box.height },
          color: style.color.match(/\d+/g).slice(0, 3).map(Number),
          large:
            Number.parseFloat(style.fontSize) >= 24 ||
            (Number.parseFloat(style.fontSize) >= 18.66 &&
              Number(style.fontWeight) >= 700),
        });
      }
      // The ground alone: the text goes, the photo and its shade stay.
      for (const node of nodes) {
        const parent = node.parentElement;
        if (!light(parent)) {
          // At once: a link changes its colour softly (soft-colors).
          parent.style.transition = "none";
          parent.style.color = "transparent";
        }
      }
      for (const drawn of document.querySelectorAll(
        ".hero-field svg, [data-over] svg",
      )) {
        drawn.style.visibility = "hidden";
      }
      return found;
    });
    const ground = await page.screenshot();
    const { data, info } = await sharp(ground)
      .raw()
      .toBuffer({ resolveWithObject: true });

    for (const { text, box, color, large } of texts) {
      let worst = Number.POSITIVE_INFINITY;
      const right = Math.min(info.width, Math.ceil(box.x + box.width));
      const bottom = Math.min(info.height, Math.ceil(box.y + box.height));
      for (let y = Math.max(0, Math.floor(box.y)); y < bottom; y++) {
        for (let x = Math.max(0, Math.floor(box.x)); x < right; x++) {
          const at = (y * info.width + x) * info.channels;
          worst = Math.min(
            worst,
            ratio(color, [data[at], data[at + 1], data[at + 2]]),
          );
        }
      }
      const needs = large ? 3 : 4.5;
      const fine = worst >= needs;
      if (!fine) {
        tooFaint += 1;
      }
      console.log(
        `  ${sizeName(size)}  ${worst.toFixed(2).padStart(5)}:1  needs ${needs}  ${fine ? "ok " : "LOW"}  ${text}`,
      );
    }
    await context.close();
  }
}

/* ---------- The three sites ---------- */

const decline = async (page) => {
  for (const frame of page.frames()) {
    for (const words of DECLINE) {
      for (const role of ["button", "link"]) {
        const button = frame.getByRole(role, { name: words }).first();
        if (await button.isVisible().catch(() => false)) {
          await button.click({ timeout: 5000 }).catch(() => {});
          return `${role} «${await button.textContent().catch(() => words)}»`;
        }
      }
    }
  }
  return null;
};

if (only.includes("sites") && sitesFrom) {
  console.log(`The three sites, as ${sitesFrom} has them`);
  for (const size of SIZES) {
    for (const site of SITES) {
      const name = `${site.id}-${sizeName(size)}.png`;
      copyFileSync(join(sitesFrom, name), part(name));
    }
  }
} else if (only.includes("sites")) {
  console.log("The three sites");
  // Their first screens are films: the Chromium of Playwright has no
  // decoder for them and shows black, the Edge of this computer has one.
  const edge = await chromium.launch({ channel: "msedge" }).catch(() => null);
  if (!edge) {
    console.log("  no Edge on this computer: films may stay black");
  }
  for (const size of SIZES) {
    for (const site of SITES) {
      const { context, page } = await open(size, site.url, edge ?? browser);
      await page.waitForTimeout(3000);
      const declined = await decline(page);
      await page.waitForTimeout(6000);
      const file = part(`${site.id}-${sizeName(size)}.png`);
      await page.screenshot({ path: file });
      console.log(
        `  ${file}  cookies: ${declined ? `declined with ${declined.replace(/\s+/g, " ").trim()}` : "no banner found"}`,
      );
      await context.close();
    }
  }
  await edge?.close();
}

/* ---------- The still picture of the scene ---------- */

if (only.includes("still")) {
  console.log("The still picture of the scene, before and after");
  // The Chromium of Playwright draws WebGL without a graphics card here,
  // and the section shows its still picture in the scene's place.
  for (const size of SIZES) {
    const cells = [];
    for (const [word, address] of [
      ["before", before],
      ["after", base],
    ]) {
      const { context, page } = await open(size, `${address}/`);
      const section = page.locator(SCENE);
      await section.scrollIntoViewIfNeeded();
      await page.waitForTimeout(2500);
      // The section alone: the bars that stay in the window would be
      // photographed into the middle of a section taller than the window.
      await page.addStyleTag({
        content: "[data-sticky-bar] { visibility: hidden !important; }",
      });
      const file = part(`still-${word}-${sizeName(size)}.png`);
      await section.screenshot({ path: file });
      cells.push({ input: file, text: `${word} · ${sizeName(size)}` });
      await context.close();
    }
    await sheet(cells, 2, join(out, `scene-still-${sizeName(size)}.jpg`));
  }
}

await browser?.close();

/* ---------- The home page before and after ---------- */

if (only.includes("before")) {
  console.log("The home page before and after");
  for (const [name, type] of Object.entries(BROWSERS)) {
    const engine = await type.launch();
    for (const size of ALL_SIZES) {
      const cells = [];
      for (const [word, address] of [
        ["before", before],
        ["after", base],
      ]) {
        const { context, page } = await open(size, `${address}/`, engine);
        await page.waitForTimeout(1800);
        const file = part(`${word}-${name}-${sizeName(size)}.png`);
        await wholePage(page, size, file);
        // A whole page is long: half the size shows it well enough.
        const { width, height } = await sharp(file).metadata();
        const small = await sharp(file)
          .resize(Math.round(width / 2), Math.round(height / 2))
          .png()
          .toBuffer();
        cells.push({
          input: small,
          text: `${word} · ${name} · ${sizeName(size)}`,
        });
        await context.close();
      }
      await sheet(
        cells,
        2,
        join(out, `home-before-after-${name}-${sizeName(size)}.jpg`),
      );
    }
    await engine.close();
  }
}

/* ---------- The scene before and after ---------- */

if (only.includes("scene") && sceneFrames) {
  console.log("The scene before and after");
  const [beforeDir, afterDir] = sceneFrames;
  const sizes = new Set(
    readdirSync(afterDir).map((file) => file.split("-")[1]),
  );
  for (const size of sizes) {
    const cells = [];
    for (const [word, folder] of [
      ["before", beforeDir],
      ["after", afterDir],
    ]) {
      for (const file of readdirSync(folder)
        .filter((name) => name.split("-")[1] === size)
        .sort()) {
        const { width, height } = await sharp(join(folder, file)).metadata();
        const scale = width > 1000 ? 0.5 : 1;
        cells.push({
          input: await sharp(join(folder, file))
            .resize(Math.round(width * scale), Math.round(height * scale))
            .png()
            .toBuffer(),
          text: `${word} · ${file.replace(".png", "")}`,
        });
      }
    }
    await sheet(cells, cells.length / 2, join(out, `scene-${size}.jpg`));
  }
}

if (only.includes("sheets")) {
  console.log("The home page next to the three sites");
  for (const size of SIZES) {
    await sheet(
      [
        {
          input: part(`home-${sizeName(size)}.png`),
          text: `Tannrieder, home page · ${sizeName(size)}`,
        },
        ...SITES.map((site) => ({
          input: part(`${site.id}-${sizeName(size)}.png`),
          text: `${site.name} · ${site.url.replace("https://", "")}`,
        })),
      ],
      size.width > 1000 ? 2 : 4,
      join(out, `sheet-${sizeName(size)}.jpg`),
    );
  }
}

/* ---------- The photographs ---------- */

if (only.includes("photos")) {
  console.log("The photographs");
  const files = readdirSync(MASTERS)
    .filter((file) => file.endsWith(".jpg"))
    .sort();
  const small = async (file, box) => {
    const { width, height } = await sharp(file).metadata();
    const input = await sharp(file)
      .resize(box, box, { fit: "inside" })
      .flatten({ background: PAPER })
      .extend({ background: PAPER })
      .jpeg({ quality: 90 })
      .toBuffer();
    return { input, width, height };
  };

  await sheet(
    await Promise.all(
      files.map(async (file) => {
        const { input, width, height } = await small(join(MASTERS, file), 520);
        return {
          input,
          text: `${file.replace(".jpg", "")} · ${width}×${height}`,
        };
      }),
    ),
    6,
    join(out, "photos-masters.jpg"),
  );

  if (plain && existsSync(plain)) {
    const samples = files.filter((file) =>
      GRADE_SAMPLES.some((start) => file.startsWith(start)),
    );
    const cells = [];
    for (const file of samples) {
      for (const [folder, word] of [
        [plain, "before"],
        [MASTERS, "after the grade"],
      ]) {
        const { input } = await small(join(folder, file), 900);
        cells.push({ input, text: `${file.replace(".jpg", "")} · ${word}` });
      }
    }
    await sheet(cells, 2, join(out, "photos-grade.jpg"));
  } else {
    console.log("  no --plain folder: the before/after sheet is left out");
  }
}

if (tooFaint > 0) {
  console.error(`${tooFaint} text(s) on the photo have too little contrast.`);
  process.exit(1);
}
