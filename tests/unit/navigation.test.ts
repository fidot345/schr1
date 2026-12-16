import { describe, expect, it } from "vitest";
import {
  MAIN_NAVIGATION,
  menuCurrent,
  PAGES_WITHOUT_ACTION_BAR,
  type Pathname,
  showsActionBar,
} from "@/components/layout/navigation";
import { routing } from "@/i18n/routing";

describe("menuCurrent", () => {
  const marked = (pathname: Pathname) =>
    MAIN_NAVIGATION.flatMap(({ href }) => {
      const current = menuCurrent(href, pathname);
      return current ? [[href, current]] : [];
    });

  it("marks the page itself, and the item above a page below it", () => {
    expect(marked("/leistungen")).toEqual([["/leistungen", "page"]]);
    expect(marked("/kontakt")).toEqual([["/kontakt", "page"]]);
    expect(marked("/leistungen/[slug]")).toEqual([["/leistungen", "true"]]);
    expect(marked("/karriere/danke")).toEqual([["/karriere", "true"]]);
  });

  it("marks nothing on a page that is not in the menu", () => {
    for (const pathname of ["/", "/anfrage", "/impressum"] as const) {
      expect(marked(pathname)).toEqual([]);
    }
  });
});

describe("showsActionBar", () => {
  it("knows every pathname from routing", () => {
    const pathnames = Object.keys(routing.pathnames) as Pathname[];
    for (const pathname of PAGES_WITHOUT_ACTION_BAR) {
      expect(pathnames).toContain(pathname);
    }
    const shown = pathnames.filter(showsActionBar);
    expect(shown).toHaveLength(
      pathnames.length - PAGES_WITHOUT_ACTION_BAR.length,
    );
  });
});
