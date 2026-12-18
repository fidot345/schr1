import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import DevUiPage, {
  generateMetadata,
} from "@/app/(frontend)/[locale]/dev/ui/page";
import { VISUAL_MOTIFS } from "@/lib/visuals";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import { render } from "./support/render";

const css = readFileSync("src/app/(frontend)/globals.css", "utf8");

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  },
}));

/* The showcase links with "#" and "tel:", so Link is never rendered; the
   mock only keeps next-intl's navigation out of Node. */
vi.mock("@/i18n/navigation", () => ({ Link: () => null }));

/* Phone and opening hours come from SiteSettings; here a fixture. */
vi.mock("@/lib/content", () => ({
  getSiteSettings: async () => ({
    company: { phone: "089 99998 412" },
    openingHours: [
      { id: "a", days: "Mo–Do", hours: "7:00–16:30" },
      { id: "b", days: "Fr", hours: "7:00–12:00" },
    ],
  }),
}));

/* The masters are imported as files, which only the Next.js build reads. */
vi.mock("@/lib/photo-files", () => ({
  photoFile: (photo: { file: string; width: number; height: number }) => ({
    src: `/_next/static/media/${photo.file}`,
    width: photo.width,
    height: photo.height,
  }),
}));

vi.mock("next-intl/server", () => ({
  setRequestLocale: () => {},
  getTranslations: async () => (key: string) => key,
}));

const props = (locale: "de" | "en") => ({
  params: Promise.resolve({ locale }),
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("/dev/ui", () => {
  it("is a 404 in production", async () => {
    vi.stubEnv("NODE_ENV", "production");

    await expect(DevUiPage(props("de"))).rejects.toThrow("404");
    await expect(DevUiPage(props("en"))).rejects.toThrow("404");
    expect(await generateMetadata(props("de"))).toEqual({});
  });

  it("is noindex in development", async () => {
    vi.stubEnv("NODE_ENV", "development");

    expect(await generateMetadata(props("de"))).toMatchObject({
      robots: { index: false, follow: false },
    });
  });

  it.each([
    ["de", de],
    ["en", en],
  ] as const)(
    "shows the palette and the whole type scale in %s",
    async (locale, messages) => {
      vi.stubEnv("NODE_ENV", "development");
      const html = render(await DevUiPage(props(locale)), locale);

      expect(html).toContain(`>${messages.DevUi.title}</h1>`);
      expect(html).toContain(`>${messages.DevUi.groups.colors}</h2>`);
      expect(html).toContain(`>${messages.DevUi.groups.typeScale}</h2>`);

      const hexes = [...css.matchAll(/--color-[a-z-]+: (#[0-9a-f]{6});/g)].map(
        (match) => match[1].toUpperCase(),
      );
      // Ten colors of the light pages, four of the dark bands and the
      // four wood colors.
      expect(hexes).toHaveLength(18);
      for (const hex of hexes) {
        expect(html).toContain(`>${hex}</p>`);
      }

      const steps = [
        ...new Set(
          [
            ...css.matchAll(/^\s*--text-([a-z][a-z0-9]*(?:-[a-z0-9]+)*): /gm),
          ].map((match) => match[1]),
        ),
      ];
      expect(steps).toHaveLength(14);
      for (const step of steps) {
        expect(html).toContain(`class="mt-2 text-${step}"`);
      }
      expect(html.split(messages.DevUi.sample)).toHaveLength(15);
      // The look has one family; the fonts of the old look are gone.
      expect(html).toContain("Albert Sans");
      expect(html).not.toMatch(/Zilla|Atkinson/);
    },
  );

  it.each([
    ["de", de],
    ["en", en],
  ] as const)(
    "shows the components, with hover and focus pinned, in %s",
    async (locale, messages) => {
      vi.stubEnv("NODE_ENV", "development");
      const html = render(await DevUiPage(props(locale)), locale);

      for (const group of [
        "logo",
        "buttons",
        "links",
        "steps",
        "icons",
        "sections",
        "form",
      ] as const) {
        expect(html).toContain(`>${messages.DevUi.groups[group]}</h2>`);
      }

      // Three Logo variants.
      expect(html).toContain('id="dev-logo-full"');
      expect(html).toContain('id="dev-logo-compact"');
      expect(html).toContain('id="dev-logo-light"');

      // Every interactive component in its three states.
      const hover = html.split('data-pin="hover"').length - 1;
      const focus = html.split('data-pin="focus"').length - 1;
      expect(hover).toBeGreaterThanOrEqual(14);
      expect(focus).toBe(hover);

      // The buttons of the dark bands and of the bar over the first screen
      // stand on their ground.
      expect(html).toMatch(/class="bar-over [^"]*bg-nacht[^"]*"><a /);
      expect(html.split("arrow-shift").length - 1).toBeGreaterThanOrEqual(9);

      // The four Section variants, each named by its heading.
      for (const id of [
        "dev-section-default",
        "dev-section-dark",
        "dev-section-moos",
        "dev-section-line",
      ]) {
        expect(html).toContain(`aria-labelledby="${id}"`);
        expect(html).toContain(`<h2 id="${id}"`);
      }

      // Step numbers: three states in two sizes, plus the three next steps
      // of the form block. The drawings have round shapes of their own.
      const withoutVisuals = html.replace(
        /<section aria-labelledby="dev-visuals".*?<\/section>/s,
        "",
      );
      expect(withoutVisuals.split("rounded-full").length - 1).toBe(9);
    },
  );

  it.each([
    ["de", de],
    ["en", en],
  ] as const)(
    "shows the photographs in their frames and the dimension line, in %s",
    async (locale, messages) => {
      vi.stubEnv("NODE_ENV", "development");
      const html = render(await DevUiPage(props(locale)), locale);
      const block =
        html.match(
          /<section aria-labelledby="dev-photos".*?<\/section>/s,
        )?.[0] ?? "";

      expect(block).toContain(`>${messages.DevUi.groups.photos}</h2>`);
      expect(block).toContain(`>${messages.DevUi.photos.note}</p>`);
      // A wide and an upright frame on paper, one on a dark ground; each
      // opens once and has its alt text.
      const frames = block.match(
        /<span data-motion="open" data-photo="\d+"[^>]*>/g,
      );
      expect(frames).toHaveLength(3);
      expect(
        block.match(/--photo-ground:var\(--color-linie-nacht\)/g),
      ).toHaveLength(1);
      for (const number of ["09", "11", "18"] as const) {
        expect(block).toContain(`alt="${messages.Photos[number]}"`);
      }
      expect(block).toContain('class="mass-line flex-1"');
    },
  );

  it.each([
    ["de", de],
    ["en", en],
  ] as const)(
    "shows every picture drawn in code in the three frames of the pages, in %s",
    async (locale, messages) => {
      vi.stubEnv("NODE_ENV", "development");
      const html = render(await DevUiPage(props(locale)), locale);

      expect(html).toContain(`>${messages.DevUi.groups.visuals}</h2>`);
      for (const motif of VISUAL_MOTIFS) {
        const label = messages.Visuals[motif];
        // The caption under the motif's name, and once on the first
        // picture of its row, the one that tilts.
        expect(html).toContain(`>${label}</p>`);
        expect(html.split(`alt="${label}"`)).toHaveLength(2);
      }
      const rows = VISUAL_MOTIFS.length;
      expect(html).toContain(`>${messages.DevUi.visuals.note}</p>`);
      expect(html.split("relief-frame").length - 1).toBe(rows * 3);
      expect(html.split("visual-frame").length - 1).toBe(rows * 3);
      expect(
        html.match(/<div aria-hidden="true" class="visual-frame/g),
      ).toHaveLength(rows * 2);
    },
  );

  it.each([
    ["de", de],
    ["en", en],
  ] as const)(
    "shows the form as in mockup 03, with its error, in %s",
    async (locale, messages) => {
      vi.stubEnv("NODE_ENV", "development");
      const html = render(await DevUiPage(props(locale)), locale);
      const form = messages.DevUi.form;

      expect(html).toContain('id="dev-form-sample"');
      expect(html).toContain(`aria-label="${messages.Form.stepper.label}"`);
      expect(html).toContain('aria-current="step"');
      expect(html).toContain('role="alert"');
      expect(html).toContain(`>${form.description.summary}</a>`);
      expect(html).toContain('href="#beschreibung"');

      // The invalid field is tied to its error and its hint.
      expect(html).toContain('id="beschreibung-error"');
      expect(html).toContain(
        'aria-describedby="beschreibung-hint beschreibung-error"',
      );
      expect(html).toContain('aria-invalid="true"');

      // The choice of the type of work: one radio per type, the first chosen.
      expect(html.split('name="typ"').length - 1).toBe(5);
      expect(html.split('checked=""').length - 1).toBe(1);
      expect(html).toContain(`>${form.typeLegend}</legend>`);

      // The column beside the form, and the demo note under it.
      expect(html).toContain('aria-labelledby="dev-form-next"');
      expect(html).toContain('href="tel:+498999998412"');
      expect(html).toContain(messages.Demo.notice);
    },
  );
});
