import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CodeVisual } from "@/components/ui/CodeVisual";
import { MOTIFS } from "@/components/visuals";
import { VISUAL_MOTIFS } from "@/lib/visuals";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import { classesOf, render } from "./support/render";

const css = readFileSync("src/app/(frontend)/globals.css", "utf8");

/** The color tokens from @theme: the only colors a drawing may use. */
const TOKENS = [...css.matchAll(/^\s*--color-([a-z-]+):/gm)].map(
  (match) => match[1],
);

/** Tailwind utilities that take a color, as in bg-holz or from-weiss/70. */
const COLOR_UTILITY =
  /^(?:@[\w-]+:)?(bg|text|border|fill|stroke|from|via|to)-(.+?)(?:\/\d+)?$/;
/** Utilities with these prefixes that are not colors. */
const NOT_A_COLOR = /^(linear-to-[a-z]+|[trblxy]|\d+|none|current)$/;

const LOCALES = [
  ["de", de],
  ["en", en],
] as const;

const FRAME = "aspect-4/3";

/** The opening tag of the outermost element. */
const rootTag = (html: string): string => html.match(/^<[^>]+>/)?.[0] ?? "";

describe("CodeVisual", () => {
  it("draws every motif of src/lib/visuals.ts and has a caption for each in de and en", () => {
    expect(Object.keys(MOTIFS).sort()).toEqual([...VISUAL_MOTIFS].sort());
    for (const [, messages] of LOCALES) {
      expect(Object.keys(messages.Visuals).sort()).toEqual(
        [...VISUAL_MOTIFS].sort(),
      );
    }
  });

  describe.each(LOCALES)("in %s", (locale, messages) => {
    it.each(VISUAL_MOTIFS)(
      "%s: an image with its caption from messages",
      (motif) => {
        const html = render(
          <CodeVisual motif={motif} frameClassName={FRAME} />,
          locale,
        );
        const root = rootTag(html);

        expect(root).toContain('role="img"');
        expect(root).toContain(`aria-label="${messages.Visuals[motif]}"`);
        expect(root).not.toContain("aria-hidden");
        // Only the frame is an image: what is inside it is the drawing.
        expect(html.split('role="img"')).toHaveLength(2);
        expect(html.split("aria-label=")).toHaveLength(2);
      },
    );
  });

  it.each(VISUAL_MOTIFS)(
    "%s: decorative in a card, hidden from screen readers without a caption",
    (motif) => {
      const html = render(
        <CodeVisual motif={motif} frameClassName={FRAME} decorative />,
      );

      expect(rootTag(html)).toContain('aria-hidden="true"');
      expect(html).not.toContain('role="img"');
      expect(html).not.toContain("aria-label");
    },
  );

  it.each([false, true])(
    "without a motif keeps the empty frame, hidden from screen readers (decorative: %s)",
    (decorative) => {
      const html = render(
        <CodeVisual
          motif={null}
          frameClassName="aspect-3/2"
          decorative={decorative}
        />,
      );

      expect(html).toMatch(/^<div aria-hidden="true" class="[^"]*"><\/div>$/);
      expect(classesOf(html)).toEqual(
        expect.arrayContaining(["visual-frame", "bg-moos", "aspect-3/2"]),
      );
      expect(html).not.toContain('role="img"');
    },
  );

  it("keeps the frame of CmsImage and adds the classes of the page", () => {
    const html = render(
      <CodeVisual motif="kueche" frameClassName="h-80 md:h-130" />,
    );
    const frame = classesOf(rootTag(html));

    for (const name of [
      "visual-frame",
      "relative",
      "overflow-hidden",
      "rounded",
      "bg-moos",
      "border",
      "border-linie",
      "h-80",
      "md:h-130",
    ]) {
      expect(frame).toContain(name);
    }
  });

  it.each(VISUAL_MOTIFS)(
    "%s: the edges read on a Papier page: no Papier surface, a floor darker than the wall",
    (motif) => {
      const html = render(<CodeVisual motif={motif} frameClassName={FRAME} />);

      expect(classesOf(html)).not.toContain("bg-papier");
      const floor = [...html.matchAll(/<div class="([^"]*)" style="([^"]*)"/g)]
        .filter(([, , style]) => /height:14%/.test(style))
        .map(([, classes]) => classes.split(" "))
        .find((classes) => classes.includes("bottom-0"));
      expect(floor).toBeDefined();
      expect(floor).toContain("border-feldrand");
      expect(floor?.some((name) => /^bg-(linie|holz)/.test(name))).toBe(true);
    },
  );

  it.each(VISUAL_MOTIFS)(
    "%s: daylight falls on the wall and stops at the floor",
    (motif) => {
      const html = render(<CodeVisual motif={motif} frameClassName={FRAME} />);

      for (const [, classes] of html.matchAll(/<div class="([^"]*)"/g)) {
        if (classes.split(" ").includes("sunlight")) {
          expect(classes).not.toContain("inset-0");
        }
      }
    },
  );

  it.each(VISUAL_MOTIFS)(
    "%s: no image files, no links, nothing from other domains",
    (motif) => {
      const html = render(<CodeVisual motif={motif} frameClassName={FRAME} />);

      expect(html).not.toMatch(
        /<(img|image|picture|source|use|script|style|link|iframe|foreignObject)\b/i,
      );
      expect(html).not.toMatch(/\b(src|srcset|href|xlink:href)=/i);
      expect(html).not.toMatch(/url\(|https?:|\/\//i);
    },
  );

  it.each(VISUAL_MOTIFS)(
    "%s: colors only from the tokens, inline styles only for geometry",
    (motif) => {
      const html = render(<CodeVisual motif={motif} frameClassName={FRAME} />);

      expect(html).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(/i);
      // No arbitrary values such as bg-[#b98d60] or h-[350%].
      expect(classesOf(html).filter((name) => name.includes("["))).toEqual([]);

      const colors = classesOf(html)
        .map((name) => name.match(COLOR_UTILITY)?.[2])
        .filter((name): name is string => !!name && !NOT_A_COLOR.test(name));
      expect(colors.length).toBeGreaterThan(0);
      for (const color of colors) {
        expect([...TOKENS, "transparent"]).toContain(color);
      }

      const styles = [...html.matchAll(/style="([^"]*)"/g)].map(
        (match) => match[1],
      );
      for (const style of styles) {
        const properties = style
          .split(";")
          .filter(Boolean)
          .map((rule) => rule.split(":")[0].trim());
        for (const property of properties) {
          expect([
            "left",
            "top",
            "bottom",
            "width",
            "height",
            "aspect-ratio",
          ]).toContain(property);
        }
      }
    },
  );

  it.each(VISUAL_MOTIFS)(
    "%s: every svg is hidden from screen readers and not focusable",
    (motif) => {
      const html = render(<CodeVisual motif={motif} frameClassName={FRAME} />);

      for (const svg of html.match(/<svg\b[^>]*>/g) ?? []) {
        expect(svg).toContain('aria-hidden="true"');
        expect(svg).toContain('focusable="false"');
      }
    },
  );

  it("captions describe a drawing honestly, without stand-in words", () => {
    for (const [, messages] of LOCALES) {
      for (const caption of Object.values(messages.Visuals)) {
        expect(caption).toMatch(/^(Zeichnung|Drawing)\b/);
        expect(caption).not.toMatch(
          /Platzhalter|Placeholder|Foto|Photo|Lorem/i,
        );
      }
    }
  });

  it("is a server component without JavaScript of its own", () => {
    for (const path of [
      "src/components/ui/CodeVisual.tsx",
      ...VISUAL_MOTIFS.map((motif) => `src/components/visuals/${motif}.tsx`),
      "src/components/visuals/parts.tsx",
    ]) {
      const source = readFileSync(path, "utf8");
      expect(source, path).not.toMatch(/["']use client["']/);
      expect(source, path).not.toMatch(/\buse(State|Effect|Ref)\b|next\/image/);
    }
  });
});

describe("drawing patterns in globals.css", () => {
  const utilities = [
    ...css.matchAll(/@utility ([a-z-]+) \{([\s\S]*?)\n\}/g),
  ].filter(([, name]) =>
    [
      "visual-frame",
      "wood",
      "wood-across",
      "panelling",
      "tiles",
      "sunlight",
    ].includes(name),
  );

  it("has the patterns the motifs use", () => {
    expect(utilities.map(([, name]) => name)).toEqual([
      "visual-frame",
      "wood",
      "wood-across",
      "panelling",
      "tiles",
      "sunlight",
    ]);
  });

  it.each(utilities.map(([, name, body]) => [name, body] as const))(
    "%s takes its colors from the tokens and nothing from outside",
    (_, body) => {
      expect(body).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|url\(/i);
      for (const [, name] of body.matchAll(/var\(--color-([a-z-]+)\)/g)) {
        expect(TOKENS).toContain(name);
      }
    },
  );
});
