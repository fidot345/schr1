import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CodeVisual } from "@/components/ui/CodeVisual";
import { MOTIFS } from "@/components/visuals";
import { visualFile } from "@/lib/visual-files";
import { VISUAL_MOTIFS } from "@/lib/visuals";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import { classesOf, drawingsOf, otherImagesOf, render } from "./support/render";

const css = readFileSync("src/app/(frontend)/globals.css", "utf8");

/** The color tokens from @theme: the only colors a drawing may use. */
const TOKENS = [...css.matchAll(/^\s*--color-([a-z-]+):/gm)].map(
  (match) => match[1],
);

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
        const [drawing] = drawingsOf(html);

        // The img of the drawing has the caption; the frame and the room
        // around it are no image of their own.
        expect(drawingsOf(html)).toHaveLength(1);
        expect(drawing).toContain(`alt="${messages.Visuals[motif]}"`);
        expect(drawing).toContain(`src="${visualFile(motif).href}"`);
        expect(root).not.toContain("role=");
        expect(root).not.toContain("aria-");
        expect(html.split("alt=")).toHaveLength(2);
        expect(html).not.toContain("aria-label");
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
      expect(drawingsOf(html)[0]).toContain('alt=""');
      expect(html).not.toContain('role="img"');
      expect(html).not.toContain("aria-label");
    },
  );

  it("loads the top picture first, in a picture element, the others lazily", () => {
    const top = render(
      <CodeVisual motif="werkbank" frameClassName={FRAME} priority />,
    );
    const card = render(
      <CodeVisual motif="werkbank" frameClassName={FRAME} decorative />,
    );

    // React gives no preload hint to an img inside a picture element: a
    // hint in the RSC payload would load the file on every page that
    // prefetches this one.
    expect(top).toMatch(
      /<picture><img [^>]*fetchpriority="high"[^>]*><\/picture>/i,
    );
    expect(top).not.toContain('loading="lazy"');
    expect(card).toContain('loading="lazy"');
    expect(card.toLowerCase()).not.toContain("fetchpriority");
    expect(card).not.toContain("<picture>");
  });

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

  it("draws its frame and adds the classes of the page", () => {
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

  // The files, their colors and the light: tests/unit/relief-visuals.test.tsx.

  it.each(VISUAL_MOTIFS)(
    "%s: the drawing is a file of the site, not markup of the page",
    (motif) => {
      const html = render(<CodeVisual motif={motif} frameClassName={FRAME} />);

      expect(html).not.toContain("<svg");
      expect(otherImagesOf(html)).toEqual([]);
      expect(drawingsOf(html)[0]).toMatch(
        new RegExp(`src="/visuals/${motif}\\.[0-9a-f]{10}\\.svg"`),
      );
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
      "src/components/ui/ReliefRoom.tsx",
      ...VISUAL_MOTIFS.map((motif) => `src/components/visuals/${motif}.tsx`),
      "src/components/visuals/solid.tsx",
    ]) {
      const source = readFileSync(path, "utf8");
      expect(source, path).not.toMatch(/["']use client["']/);
      expect(source, path).not.toMatch(
        /\buse(State|Effect|Ref)\b|from "next\/image"/,
      );
    }
  });
});

describe("drawing patterns in globals.css", () => {
  const utilities = [
    ...css.matchAll(/@utility ([a-z-]+) \{([\s\S]*?)\n\}/g),
  ].filter(([, name]) => ["visual-frame", "sunlight"].includes(name));

  it("has the patterns the motifs use", () => {
    expect(utilities.map(([, name]) => name)).toEqual([
      "visual-frame",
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
