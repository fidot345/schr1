/*
 * The sheets of docs/upgrade-brief.md, B1 step 4: what Fedor looks at
 * before B2 changes the site. Against `next dev`, which alone shows
 * /dev/stil:
 *
 *   npm run dev -- -p 3210
 *   node scripts/stil-sheets.mjs http://localhost:3210 --out=docs/screenshots/s73
 *     [--only=stil,sites,sheets,contrast,photos] [--plain=DIR]
 *     [--sizes=768x1024,1920x1080]
 *
 * stil      the style page at 1440×900 and 390×844 with each font pair:
 *           the first screen and the whole page.
 * sites     the first screen of the three reference sites at the same two
 *           sizes, their cookie banners declined. This step alone visits
 *           other people's sites.
 * sheets    per size and pair, the first screen of the style page next to
 *           the three sites.
 * contrast  the text that stands on the photo of the first screen against
 *           the pixels under it; the script fails when a text has less
 *           contrast than WCAG asks for its size (4.5:1, large text 3:1).
 * photos    all masters of src/assets/photos with their numbers, as
 *           cropped; and with --plain=DIR (`node scripts/make-photos.ts
 *           --plain DIR`) four of them before and after the tone grade.
 *
 * The pictures are not committed (docs/screenshots is for looking at).
 */
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

/** The two sizes of the brief; --sizes puts others in their place. */
const DEFAULT_SIZES = "1440x900,390x844";
const PAIRS = ["1", "2"];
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
const out = option("out") ?? "docs/screenshots/s73";
const only = option("only")?.split(",") ?? [
  "stil",
  "sites",
  "sheets",
  "contrast",
  "photos",
];
const plain = option("plain");
const SIZES = (option("sizes") ?? DEFAULT_SIZES).split(",").map((size) => {
  const [width, height] = size.split("x").map(Number);
  return { width, height };
});

if (!base && only.some((part) => part === "stil" || part === "contrast")) {
  console.error("The address of the dev server is missing.");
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
  ["stil", "sites", "contrast"].includes(name),
)
  ? await chromium.launch()
  : null;

const open = async (size, url, from = browser) => {
  const context = await from.newContext({
    viewport: size,
    deviceScaleFactor: 1,
    locale: "de-DE",
    isMobile: size.width < 600,
    hasTouch: size.width < 600,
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

/* ---------- The style page ---------- */

const stilAddress = (pair) => `${base}/dev/stil?pair=${pair}`;

const withoutDevTools = (page) =>
  page.evaluate(() => document.querySelector("nextjs-portal")?.remove());

if (only.includes("stil")) {
  console.log("The style page");
  for (const size of SIZES) {
    for (const pair of PAIRS) {
      const { context, page, said } = await open(size, stilAddress(pair));
      await page.waitForTimeout(1800);
      await withoutDevTools(page);
      await page.screenshot({
        path: part(`stil-${sizeName(size)}-pair${pair}.png`),
      });

      // Down a screen at a time, so every photo loads and every block shows.
      const total = await page.evaluate(
        () => document.documentElement.scrollHeight,
      );
      for (let y = 0; y < total; y += size.height * 0.8) {
        await page.evaluate((top) => window.scrollTo(0, top), y);
        await page.waitForTimeout(350);
      }
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(1500);
      const whole = join(out, `stil-${sizeName(size)}-pair${pair}-whole.png`);
      await page.screenshot({ path: whole, fullPage: true });
      console.log(
        `  ${whole}${said.length ? `\n    ${said.join("\n    ")}` : ""}`,
      );
      await context.close();
    }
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
    const { context, page } = await open(size, stilAddress("1"));
    await page.waitForTimeout(1800);
    await withoutDevTools(page);

    // Every piece of text of the first screen, the light button apart: it
    // brings its own ground.
    const texts = await page.evaluate(() => {
      const hero = document.querySelector("#stil > div");
      const found = [];
      const walker = document.createTreeWalker(hero, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        if (
          !node.textContent.trim() ||
          parent.closest('[class*="buttonLight"]')
        ) {
          continue;
        }
        const range = document.createRange();
        range.selectNodeContents(node);
        const box = range.getBoundingClientRect();
        const style = getComputedStyle(parent);
        if (box.width === 0 || style.visibility === "hidden") {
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
      // The ground alone: the text goes, the photo and its shade stay. The
      // switch of the pairs is no part of the look.
      document.querySelector("#stil fieldset").style.visibility = "hidden";
      for (const element of hero.querySelectorAll("header, h1, p, a")) {
        if (!element.matches('[class*="buttonLight"]')) {
          element.style.visibility = "hidden";
        }
      }
      return found;
    });
    const ground = await page.screenshot({ fullPage: true });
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

if (only.includes("sites")) {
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

await browser?.close();

if (only.includes("sheets")) {
  console.log("The style page next to the three sites");
  for (const size of SIZES) {
    for (const pair of PAIRS) {
      await sheet(
        [
          {
            input: part(`stil-${sizeName(size)}-pair${pair}.png`),
            text: `Tannrieder /dev/stil, pair ${pair} · ${sizeName(size)}`,
          },
          ...SITES.map((site) => ({
            input: part(`${site.id}-${sizeName(size)}.png`),
            text: `${site.name} · ${site.url.replace("https://", "")}`,
          })),
        ],
        size.width > 1000 ? 2 : 4,
        join(out, `sheet-${sizeName(size)}-pair${pair}.jpg`),
      );
    }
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
