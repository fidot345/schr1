import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  MORPH_MS,
  type MorphPart,
  morphByTransform,
  projectPhotoName,
  servicePhotoName,
} from "@/lib/view-transitions";

/*
 * Changes of page (decision 15, session 79): only transform and opacity,
 * at most 400 ms, nothing with reduced motion. The browser draws them;
 * tests/e2e/page-change.spec.ts watches them in Chromium.
 */

const css = readFileSync("src/app/(frontend)/globals.css", "utf8");

/** A token of @theme in ms: --motion-page-out → 150. */
const ms = (name: string): number => {
  const match = css.match(new RegExp(`--${name}: (\\d+)ms;`));
  if (!match) throw new Error(`No token --${name}`);
  return Number(match[1]);
};

/** The group of a shared photo, with the browser's own morph running. */
const groupOf = (
  from: Record<string, string> | null,
  landed = { width: "1265px", transform: "matrix(1, 0, 0, 1, 0, 412)" },
) => {
  const own = {
    cancel: vi.fn(),
    effect: from ? { getKeyframes: () => [{ offset: 0, ...from }] } : null,
  };
  const motion = { cancel: vi.fn() };
  const group = {
    getAnimations: vi.fn(() => (from === undefined ? [] : [own])),
    getComputedStyle: vi.fn(() => landed),
    animate: vi.fn(() => motion),
  };
  return { own, motion, group: group as unknown as MorphPart & typeof group };
};

describe("the names that tie a photo to its page", () => {
  it("are one per project and per service, the same on the card and on the page", () => {
    expect(projectPhotoName("wohnkueche-in-eiche")).toBe(
      "projekt-wohnkueche-in-eiche",
    );
    expect(servicePhotoName("kuechen")).toBe("leistung-kuechen");
    // A view-transition-name may not start with a digit: a prefix keeps
    // any slug a name.
    expect(projectPhotoName("2025")).toMatch(/^[a-z]/);
    expect(servicePhotoName("2025")).toMatch(/^[a-z]/);
  });
});

describe("the morph of a photo, by transform alone", () => {
  it("cancels the browser's morph and moves and scales the photo from the card in 400 ms", () => {
    const { own, motion, group } = groupOf({
      width: "422px",
      height: "281px",
      transform: "matrix(1, 0, 0, 1, 40, 900)",
    });
    const stop = morphByTransform({ group }, false);

    expect(own.cancel).toHaveBeenCalledOnce();
    expect(group.animate).toHaveBeenCalledOnce();
    const [frames, options] = group.animate.mock.calls[0] as unknown as [
      Keyframe[],
      KeyframeAnimationOptions,
    ];
    // Transform only: no width, no height, no clip.
    expect(frames.flatMap((frame) => Object.keys(frame))).toEqual([
      "transform",
      "transform",
    ]);
    expect(frames[0].transform).toBe(
      `matrix(1, 0, 0, 1, 40, 900) scale(${422 / 1265})`,
    );
    expect(frames[1].transform).toBe("matrix(1, 0, 0, 1, 0, 412)");
    expect(options).toMatchObject({ duration: 400, fill: "both" });
    expect(MORPH_MS).toBeLessThanOrEqual(400);

    stop?.();
    expect(motion.cancel).toHaveBeenCalledOnce();
  });

  it("does nothing with reduced motion", () => {
    const { own, group } = groupOf({
      width: "422px",
      transform: "matrix(1, 0, 0, 1, 40, 900)",
    });
    expect(morphByTransform({ group }, true)).toBeUndefined();
    expect(own.cancel).not.toHaveBeenCalled();
    expect(group.animate).not.toHaveBeenCalled();
  });

  it("leaves the browser's morph alone when it cannot read where the photo was", () => {
    const unread: (Record<string, string> | null)[] = [
      null,
      { width: "0px", transform: "none" },
      {},
    ];
    for (const from of unread) {
      const { own, group } = groupOf(from);
      expect(morphByTransform({ group }, false)).toBeUndefined();
      expect(own.cancel).not.toHaveBeenCalled();
      expect(group.animate).not.toHaveBeenCalled();
    }
  });
});

describe("the header, the phone bar and the menu in a change of page", () => {
  it("stand above the changing page, in their new state at once; a menu just closed fades out above them", () => {
    // Review of session 79: in the picture of the whole page they lay under
    // the page that left, which covered them for 150 ms.
    const header = readFileSync("src/components/layout/HeaderBar.tsx", "utf8");
    const bar = readFileSync(
      "src/components/layout/MobileActionBar.tsx",
      "utf8",
    );
    expect(header).toContain("[view-transition-name:site-header]");
    expect(bar).toContain("[view-transition-name:site-bar]");
    expect(css).toMatch(/\.site-menu \{[^}]*view-transition-name: site-menu;/);
    expect(css).toMatch(
      /::view-transition-group\(site-header\),\s*::view-transition-group\(site-bar\) \{\s*z-index: 10;\s*animation: none;/,
    );
    expect(css).toMatch(
      /::view-transition-old\(site-header\),\s*::view-transition-old\(site-bar\) \{\s*display: none;/,
    );
    expect(css).toMatch(
      /::view-transition-group\(site-menu\) \{\s*z-index: 20;/,
    );
  });

  it("has a menu for a browser without the Popover API: hidden, and open by the script's data-open", () => {
    expect(css).toMatch(
      /@supports not selector\(:popover-open\) \{\s*\.site-menu \{\s*display: none;\s*z-index: 50;\s*\}\s*\.site-menu\[data-open\] \{\s*display: block;/,
    );
  });
});

describe("the rules of a change of page (globals.css)", () => {
  const block = css.slice(css.indexOf("::view-transition {"));

  it("move nothing but opacity and translate, and none of them longer than 400 ms", () => {
    for (const name of ["page-out", "page-in"]) {
      const keyframes = block.slice(block.indexOf(`@keyframes ${name}`));
      const body = keyframes.slice(0, keyframes.indexOf("\n}\n"));
      const properties = [...body.matchAll(/^\s+([a-z-]+):/gm)].map(
        (match) => match[1],
      );
      expect(properties.length).toBeGreaterThan(0);
      for (const property of properties) {
        expect(["opacity", "translate", "transform"]).toContain(property);
      }
    }
    expect(block).not.toMatch(/clip-path/);
    // The settings are tokens (AGENTS.md rule 13), none longer than 400 ms,
    // the new page in with its pause included; the morph of the code is the
    // token's.
    expect(block).not.toMatch(/\d+ms/);
    for (const name of [
      "motion-page-out",
      "motion-page-in",
      "motion-morph",
      "motion-morph-fade",
      "motion-menu",
    ]) {
      expect(ms(name), name).toBeLessThanOrEqual(400);
    }
    expect(ms("motion-page-pause") + ms("motion-page-in")).toBeLessThanOrEqual(
      400,
    );
    expect(ms("motion-morph")).toBe(MORPH_MS);
    expect(ms("motion-menu")).toBeGreaterThanOrEqual(150);
    expect(ms("motion-menu")).toBeLessThanOrEqual(300);
  });

  it("let the mouse through, and stand still with reduced motion", () => {
    expect(block).toMatch(/::view-transition \{\s*pointer-events: none;/);
    expect(block).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*:root::view-transition-group\(\*\),\s*:root::view-transition-image-pair\(\*\),\s*:root::view-transition-old\(\*\),\s*:root::view-transition-new\(\*\) \{\s*animation: none;/,
    );
  });

  it("grow the photo from its top left corner, the card's picture in its own shape giving way to the large one in 200 ms", () => {
    expect(block).toMatch(
      /::view-transition-group\(\.photo-morph\) \{[^}]*transform-origin: 0 0;/,
    );
    expect(block).toMatch(
      /::view-transition-new\(\.photo-morph\) \{[^}]*object-fit: cover;/,
    );
    expect(block).toMatch(
      /::view-transition-old\(\.photo-morph\),\s*::view-transition-new\(\.photo-morph\) \{\s*animation-duration: var\(--motion-morph-fade\);/,
    );
    // The old picture is not cut to the frame it flies in.
    expect(block).not.toMatch(/::view-transition-image-pair\(\.photo-morph\)/);
  });
});
