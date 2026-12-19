import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { DetailStrip } from "@/components/ui/DetailStrip";
import { Photo, photoAltKey } from "@/components/ui/Photo";
import { PHOTOS, photoOf, SPARE_PHOTOS } from "@/lib/photos";
import de from "../../messages/de.json";
import en from "../../messages/en.json";
import { altsOf, classesOf, render } from "./support/render";

/*
 * The photographs in their frames (src/components/ui/Photo.tsx). Until
 * session 78 the pictures drawn in code had tests of their own
 * (code-visual.test.tsx, relief-visuals.test.tsx); what they guarded that
 * still matters is tested here for the photos that took their place:
 * every picture says what it shows, in both languages and without
 * stand-in words; the first picture of a page is fetched at once and
 * first, every other one lazily; a crop says nothing to a screen reader;
 * the frame takes the classes of its place; the file is served by the
 * site itself; and none of it carries JavaScript of its own.
 */

/* The masters are imported as files, which only the Next.js build reads. */
vi.mock("@/lib/photo-files", () => ({
  photoFile: (photo: { file: string; width: number; height: number }) => ({
    src: `/_next/static/media/${photo.file}`,
    width: photo.width,
    height: photo.height,
  }),
}));

const LOCALES = [
  ["de", de],
  ["en", en],
] as const;

/** The 20 photos the site shows: the spares 21 and 22 stand by. */
const SHOWN = PHOTOS.filter((photo) => !SPARE_PHOTOS.includes(photo.number));

const imagesOf = (html: string): string[] => html.match(/<img [^>]*>/g) ?? [];

describe("Photo", () => {
  it("is one of the 20 photos the site shows, each with its alt text in both languages", () => {
    expect(SHOWN.map((photo) => photo.number)).toEqual(
      Array.from({ length: 20 }, (_, index) => index + 1),
    );
  });

  describe.each(LOCALES)("in %s", (locale, messages) => {
    it.each(SHOWN.map((photo) => [photo.number, photo] as const))(
      "photo %i says what it shows, from the messages",
      (_, photo) => {
        const html = render(<Photo photo={photo} sizes="50vw" />, locale);

        expect(imagesOf(html)).toHaveLength(1);
        expect(altsOf(html)).toEqual([messages.Photos[photoAltKey(photo)]]);
        // The frame and its layers are no image of their own.
        expect(html).not.toContain("role=");
        expect(html).not.toContain("aria-");
      },
    );
  });

  it("alt texts say plainly what a photo shows, without stand-in words", () => {
    for (const [, messages] of LOCALES) {
      for (const alt of Object.values(messages.Photos)) {
        expect(alt.length).toBeGreaterThan(15);
        expect(alt).not.toMatch(
          /Platzhalter|Placeholder|Zeichnung|Drawing|Lorem|^(Foto|Bild|Photo|Picture|Image) (von|of)\b/i,
        );
      }
    }
  });

  it("fetches the first photo of a page at once and before the others, never lazily", () => {
    const html = render(
      <Photo photo={photoOf(1)} sizes="(min-width: 64rem) 66vw, 100vw" first />,
    );
    const [image] = imagesOf(html);

    expect(html).toMatch(/^<link rel="preload" as="image" /);
    expect(image).toContain('fetchPriority="high"');
    expect(image).toContain('loading="eager"');
    expect(image).toContain('decoding="async"');
    expect(image).toContain('sizes="(min-width: 64rem) 66vw, 100vw"');
  });

  it("fetches every other photo lazily, without a priority", () => {
    const html = render(<Photo photo={photoOf(9)} sizes="50vw" opens />);
    const [image] = imagesOf(html);

    expect(html).not.toContain('rel="preload"');
    expect(image).toContain('loading="lazy"');
    expect(image.toLowerCase()).not.toContain("fetchpriority");
    expect(image).toContain('decoding="async"');
  });

  it("serves the file of the registry through the site's own image route", () => {
    for (const photo of SHOWN) {
      const [image] = imagesOf(render(<Photo photo={photo} sizes="50vw" />));
      const src = image.match(/ src="([^"]*)"/)?.[1] ?? "";

      expect(src).toMatch(/^\/_next\/image\?url=%2F_next%2Fstatic%2Fmedia%2F/);
      expect(decodeURIComponent(src)).toContain(photo.file);
      expect(src).toMatch(/&amp;w=\d+&amp;q=\d+$/);
      expect(image).not.toMatch(/https?:/);
    }
  });

  it("says nothing to a screen reader as a crop or as a decorative photo", () => {
    const crop = render(
      <Photo
        photo={photoOf(8)}
        sizes="50vw"
        crop={{ zoom: 2.5, focus: [15, 72] }}
      />,
      "en",
    );
    const decorative = render(
      <Photo photo={photoOf(15)} sizes="50vw" decorative />,
    );

    expect(altsOf(crop)).toEqual([""]);
    expect(crop).toContain('data-photo="8"');
    expect(crop).toContain('data-crop=""');
    expect(crop).toMatch(/scale:2\.5/);
    expect(altsOf(decorative)).toEqual([""]);
    expect(decorative).not.toContain("data-crop");
  });

  it("stands in the frame of its place, cut around the photo's focus", () => {
    const photo = photoOf(7);
    const html = render(
      <Photo photo={photo} sizes="50vw" className="aspect-3/2 md:col-span-7" />,
    );

    expect(classesOf(html.match(/^<span [^>]*>/)?.[0] ?? "")).toEqual([
      "photo",
      "aspect-3/2",
      "md:col-span-7",
    ]);
    expect(html).toContain(
      `object-position:${photo.focus[0]}% ${photo.focus[1]}%`,
    );
  });

  it("opens once only where a page asks for it", () => {
    expect(render(<Photo photo={photoOf(4)} sizes="50vw" />)).not.toContain(
      "data-motion",
    );
    expect(render(<Photo photo={photoOf(4)} sizes="50vw" opens />)).toContain(
      'data-motion="open"',
    );
  });

  it("drifts only where a page asks for it, in a layer of its own inside the frame", () => {
    const still = render(<Photo photo={photoOf(19)} sizes="100vw" opens />);
    const drifting = render(
      <Photo photo={photoOf(19)} sizes="100vw" opens dark drift />,
    );

    expect(still).not.toContain("data-drift");
    expect(still).not.toContain("photo-drift");
    // The frame says so; the photo lies in a layer between the ground and
    // the image, so the opening (photo-inner) and the drift never share
    // an element (decision 13, session 78).
    expect(drifting).toMatch(/^<span [^>]*data-drift=""[^>]*class="photo"/);
    expect(drifting).toMatch(
      /<span class="photo-inner"><span class="photo-drift"><img /,
    );
    expect(altsOf(drifting)).toEqual([de.Photos["19"]]);
  });

  it("has a dark ground on a dark band, until the file is there", () => {
    expect(render(<Photo photo={photoOf(19)} sizes="100vw" dark />)).toContain(
      "--photo-ground:var(--color-linie-nacht)",
    );
  });
});

describe("DetailStrip", () => {
  it("shows its photos side by side, each opening once; a crop says nothing", () => {
    const html = render(
      <DetailStrip
        items={[
          { photo: photoOf(8), crop: { zoom: 2.5, focus: [15, 72] } },
          { photo: photoOf(8), crop: { zoom: 2.8, focus: [62, 18] } },
          { photo: photoOf(15) },
        ]}
      />,
    );

    expect(imagesOf(html)).toHaveLength(3);
    expect(altsOf(html)).toEqual(["", "", de.Photos["15"]]);
    expect(html.split('data-motion="open"')).toHaveLength(4);
    for (const image of imagesOf(html)) {
      expect(image).toContain('loading="lazy"');
    }
  });
});

describe("server code", () => {
  it("has no JavaScript of its own: a photo is a server component", () => {
    for (const path of [
      "src/components/ui/Photo.tsx",
      "src/components/ui/DetailStrip.tsx",
      "src/components/ui/PageIntro.tsx",
      "src/lib/photo-files.ts",
    ]) {
      const source = readFileSync(path, "utf8");
      expect(source, path).not.toMatch(/["']use client["']/);
      expect(source, path).not.toMatch(/\buse(State|Effect|Ref)\b/);
    }
  });
});
