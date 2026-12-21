import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import SiteLayout from "@/app/(frontend)/[locale]/(site)/layout";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { MobileActionBar } from "@/components/layout/MobileActionBar";
import {
  MAIN_NAVIGATION,
  PAGES_WITHOUT_ACTION_BAR,
} from "@/components/layout/navigation";
import { SkipLink } from "@/components/layout/SkipLink";
import { VacationBanner } from "@/components/layout/VacationBanner";
import { displayEm } from "@/lib/display-type";
import { classesOf, render, tagWithId } from "./support/render";

/*
 * SiteSettings as the seed writes them (seed/data.ts), the way
 * getSiteSettings returns them, in both languages.
 */
const SITE = vi.hoisted(() => {
  const company = {
    name: "Schreinerei Tannrieder",
    logoWord: "Tannrieder",
    owner: "Johannes Tannrieder",
    street: "Werkstattweg 4",
    postalCode: "85999",
    city: "Wendelfing",
    phone: "089 99998 412",
    email: "info@tannrieder.example",
  };
  return {
    de: {
      company,
      tagline: "Schreinerei mit eigener Werkstatt in Wendelfing, seit 1989.",
      openingHours: [
        { id: "a", days: "Mo–Do", hours: "7:00–16:30" },
        { id: "b", days: "Fr", hours: "7:00–12:00" },
      ],
      vacation: null,
    },
    en: {
      company,
      tagline: "Joinery with its own workshop in Wendelfing, since 1989.",
      openingHours: [
        { id: "a", days: "Mon–Thu", hours: "7:00–16:30" },
        { id: "b", days: "Fri", hours: "7:00–12:00" },
      ],
      vacation: null,
    },
  };
});

const route = vi.hoisted(() => ({
  pathname: "/" as string,
  params: {} as Record<string, string>,
}));

/*
 * Link is a plain <a>; the locale it was given shows up as data-locale.
 * getPathname builds the paths as next-intl does (support/navigation.ts).
 */
vi.mock("@/i18n/navigation", async () => ({
  getPathname: (await import("./support/navigation")).getPathname,
  Link: ({
    href,
    locale,
    children,
    ...rest
  }: {
    href: string | { pathname: string };
    locale?: string;
    children: ReactNode;
  }) => (
    <a
      href={typeof href === "string" ? href : href.pathname}
      data-locale={locale}
      {...rest}
    >
      {children}
    </a>
  ),
  usePathname: () => route.pathname,
}));

vi.mock("next/navigation", () => ({
  useParams: () => route.params,
  // The address in the browser (SiteMenu closes on a new one).
  usePathname: () => route.pathname,
  notFound: () => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  },
}));

vi.mock("next-intl/server", () => ({ setRequestLocale: () => {} }));

/*
 * The layout reads SiteSettings and the translated slugs from Payload; here
 * the settings are the fixture above and there are no slugs.
 */
vi.mock("@/lib/content", () => ({
  getSiteSettings: async (locale: "de" | "en") => SITE[locale],
  getSlugTranslations: async () => ({}),
}));

const css = readFileSync("src/app/(frontend)/globals.css", "utf8");

/** The opening tag of the first element that matches. */
const openingTag = (html: string, pattern: RegExp): string =>
  html.match(pattern)?.[0] ?? "";

const site = SITE.de;

describe("Header", () => {
  route.pathname = "/";
  const html = render(<Header company={site.company} />);
  /** The menu: the popover that "Menü" opens. */
  const menuOf = (page: string) => tagWithId(page, "menu");
  const insideMenu = (page: string) =>
    page.slice(page.indexOf('<div id="menu"'));
  const beforeMenu = (page: string) =>
    page.slice(0, page.indexOf('<div id="menu"'));

  it("is a sticky <header> with a Linie line, as high as --header-height", () => {
    route.pathname = "/leistungen";
    const inner = render(<Header company={site.company} />);
    route.pathname = "/";
    const header = openingTag(inner, /<header [^>]*>/);
    expect(classesOf(header)).toEqual(
      expect.arrayContaining([
        "sticky",
        "top-0",
        "border-b",
        "border-linie",
        "bg-papier",
        "bar-solid",
        "min-h-(--header-height)",
      ]),
    );
    expect(header).not.toContain("data-over");
    // globals.css: focus inside a sticky bar gets no scroll margin.
    expect(header).toContain("data-sticky-bar");
  });

  it("lies clear over the dark first screen of the home page, in paper, until the page is scrolled", () => {
    const header = openingTag(html, /<header [^>]*>/);

    expect(header).toContain('data-over=""');
    expect(classesOf(header)).toEqual(
      expect.arrayContaining([
        "sticky",
        "bar-over",
        "border-transparent",
        "focus-ring-light",
      ]),
    );
    expect(classesOf(header)).not.toContain("bg-papier");
    // Without JavaScript nothing says when the page has left its top: the
    // bar is solid from the start.
    expect(classesOf(header)).toEqual(
      expect.arrayContaining(["noscript:bar-solid", "noscript:bg-papier"]),
    );
    // And its focus ring is the dark one again: the light ring of the bar
    // over the photo would be paper on paper (review of session 75).
    expect(classesOf(header)).toContain(
      "noscript:[--focus-ring-color:var(--color-tannengruen)]",
    );
    // What stands in the bar reads the colours of the bar, the open menu's
    // as well (decision 15).
    for (const name of [
      "ink",
      "muted",
      "accent",
      "ground",
      "action",
      "action-ink",
      "action-hover",
      "action-hover-ink",
    ]) {
      for (const bar of ["bar-over", "bar-solid", "bar-green"]) {
        expect(css).toMatch(
          new RegExp(`@utility ${bar} \\{[^}]*--bar-${name}:[^}]*\\}`),
        );
      }
    }
  });

  it("links the logo to the home page with a name that contains the visible text", () => {
    expect(html).toMatch(
      /<a href="\/" aria-label="Schreinerei Tannrieder, zur Startseite"/,
    );
    // The full logo (from xl) and the compact one (below xl), one of them hidden.
    expect(html).toMatch(/text-\[0\.75rem\][^>]*>Schreinerei<\/span> <span/);
    expect(html).toContain("max-xl:hidden");
    expect(html).toMatch(/xl:hidden[^>]*><svg[^>]*width="21"/);
  });

  it("has the logo, the request button and 'Menü' in its row at every width, and no menu of its own", () => {
    // Decision 15 (session 79): the pages and the language are in the menu.
    const row = beforeMenu(html);
    expect(row).not.toMatch(/<nav /);
    expect(row).not.toContain("hidden xl:block");
    const button = openingTag(
      row,
      /<a href="\/anfrage" class="[^"]*min-h-12[^"]*">/,
    );
    expect(button).not.toBe("");
    // Filled with the action colour of the bar: Tannengrün on paper,
    // paper over the first screen (decision 15).
    expect(classesOf(button)).toEqual(
      expect.arrayContaining(["bg-(--bar-action)", "text-(--bar-action-ink)"]),
    );
    // Said shorter on a phone, as the phone bar says it.
    expect(row).toMatch(
      /<span class="sm:hidden">Anfrage<\/span><span class="max-sm:hidden">Projekt anfragen<\/span><\/a>/,
    );
    expect(row).toMatch(/<\/svg>Menü<\/button>/);
  });

  it("opens the menu from 'Menü' as a native popover, without JavaScript", () => {
    const button = openingTag(html, /<button [^>]*>/);
    expect(button).toContain('type="button"');
    // React writes popoverTarget; HTML reads attribute names in any case.
    expect(button).toMatch(/ popovertarget="menu"/i);
    expect(button).toContain('aria-controls="menu"');
    // Unknown on the server: the browser says it for the popover until
    // the script takes over.
    expect(button).not.toContain("aria-expanded");
    expect(classesOf(button)).toEqual(
      expect.arrayContaining(["min-h-11", "text-(--bar-ink)"]),
    );
    expect(classesOf(button)).not.toContain("xl:hidden");

    const menu = menuOf(html);
    expect(menu).toMatch(/^<div /);
    expect(menu).toContain('popover="auto"');
    expect(menu).toContain('role="dialog"');
    // Modal only once the script keeps the focus inside (review of
    // session 79): without it the popover is not modal.
    expect(menu).not.toContain("aria-modal");
    expect(menu).not.toContain("data-open");
    expect(menu).toContain('aria-label="Menü"');
    // On Tannengrün at every width, whatever the bar behind it looks like.
    expect(classesOf(menu)).toEqual(
      expect.arrayContaining(["site-menu", "bar-green", "focus-ring-light"]),
    );
    expect(classesOf(menu)).not.toContain("xl:hidden");
    // A display class would override the display:none of a closed popover.
    expect(
      classesOf(menu).filter((name) =>
        /^(block|flex|grid|inline|inline-block|inline-flex)$/.test(name),
      ),
    ).toEqual([]);
    expect(css).toMatch(
      /\.site-menu \{[^}]*background-color: var\(--color-tannengruen\);/,
    );
    // "Schließen" closes it the same way.
    expect(insideMenu(html)).toMatch(
      /<button type="button"[^>]*popovertarget="menu" popovertargetaction="hide"[^>]*>.*?<\/svg>Schließen<\/button>/i,
    );
  });

  it("fills the menu with the pages in the large type, the request button and DE | EN", () => {
    const menu = insideMenu(html);
    const nav = menu.slice(menu.indexOf('<nav aria-label="Hauptmenü"'));
    expect(
      [
        ...nav.matchAll(
          /<a href="([^"]+)" class="[^"]*text-h1[^"]*"><span class="link-line[^"]*">([^<]+)<\/span><\/a>/g,
        ),
      ].map((m) => [m[1], m[2]]),
    ).toEqual([
      ["/leistungen", "Leistungen"],
      ["/referenzen", "Referenzen"],
      ["/ueber-uns", "Über uns"],
      ["/karriere", "Karriere"],
      ["/kontakt", "Kontakt"],
    ]);
    expect(MAIN_NAVIGATION).toHaveLength(5);
    expect(menu).toContain('<nav aria-label="Sprache im Menü"');
    // The request button, paper on the green, ends with an arrow.
    expect(menu).toMatch(
      /<a href="\/anfrage" class="[^"]*bg-\(--bar-action\)[^"]*">Projekt anfragen<svg [^>]*class="[^"]*arrow-shift/,
    );
  });

  it("ends the menu with a line of the phone and the address", () => {
    const menu = insideMenu(html);
    const foot = menu.slice(menu.indexOf("border-t border-linie-gruen"));
    expect(foot).toMatch(/<a href="tel:\+?\d+"[^>]*>089 99998 412<\/a>/);
    expect(foot).toContain("Werkstattweg 4, 85999 Wendelfing");
    // Not in the header's row.
    expect(beforeMenu(html)).not.toContain("tel:");

    // Without them in SiteSettings, nothing is left of the line.
    const bare = render(
      <Header
        company={{
          ...site.company,
          phone: null,
          street: null,
          postalCode: null,
          city: null,
        }}
      />,
    );
    expect(insideMenu(bare)).not.toContain("border-t border-linie-gruen");
  });

  it("marks the current page in the menu, with a line and aria-current", () => {
    expect(html).not.toMatch(/<a [^>]*aria-current/);

    for (const [pathname, current] of [
      ["/leistungen", "page"],
      ["/leistungen/[slug]", "true"],
    ]) {
      route.pathname = pathname;
      const page = render(<Header company={site.company} />);
      route.pathname = "/";

      const links = page.match(/<a [^>]*aria-current[^>]*>/g) ?? [];
      expect(links).toHaveLength(1);
      expect(links[0]).toContain(
        `href="/leistungen" aria-current="${current}"`,
      );
      // The line under a menu item is drawn for the mouse and stays under
      // the current page.
      expect(page).toMatch(
        /<a [^>]*aria-current[^>]*><span class="link-line \[--link-rest:transparent\]">Leistungen<\/span>/,
      );
    }
    expect(css).toMatch(
      /\[aria-current\] > \.link-line::after \{\s*transform: none;/,
    );
  });

  it("is in English on /en", () => {
    const english = render(<Header company={site.company} />, "en");
    expect(english).toContain('aria-label="Schreinerei Tannrieder, home page"');
    expect(english).toContain('<nav aria-label="Main menu"');
    expect(english).toMatch(/<\/svg>Menu<\/button>/);
    expect(english).toMatch(/<\/svg>Close<\/button>/);
    expect(english).toMatch(/>Request a project<\/span><\/a>/);
    expect(english).toMatch(/<span class="sm:hidden">Request<\/span>/);
    expect(english).toMatch(/>Services<\/span><\/a>/);
  });
});

describe("LocaleSwitcher", () => {
  const renderOn = (locale: "de" | "en") => {
    route.pathname = "/";
    return render(<LocaleSwitcher />, locale);
  };

  it("shows the current language as text and the other one as a link", () => {
    const html = renderOn("de");
    expect(html).toMatch(/<span lang="de" aria-current="true"[^>]*>/);
    expect(html).toMatch(
      /<a lang="en" hrefLang="en" aria-label="EN – English"[^>]*href="\/en"[^>]*>EN<\/a>/,
    );
    expect(html).toMatch(
      /<span aria-hidden="true" class="text-\(--bar-muted\)">\|<\/span>/,
    );
    expect(html).toContain('<nav aria-label="Sprache"');
  });

  it("is turned around on /en", () => {
    const html = renderOn("en");
    expect(html).toMatch(/<span lang="en" aria-current="true"/);
    expect(html).toMatch(/<a lang="de"[^>]*aria-label="DE – Deutsch"/);
    expect(html).toContain('<nav aria-label="Language"');
  });

  it("links German without the /de prefix, which would redirect", () => {
    route.pathname = "/leistungen";
    const html = render(<LocaleSwitcher />, "en");
    expect(html).toMatch(/<a lang="de"[^>]*href="\/leistungen"/);
  });
});

describe("MobileActionBar", () => {
  const renderOn = (
    pathname: string,
    locale: "de" | "en" = "de",
    params: Record<string, string> = {},
  ) => {
    route.pathname = pathname;
    route.params = params;
    return render(<MobileActionBar phone="089 99998 412" />, locale);
  };

  it("is a sticky bar at the bottom, only below md, Papier with a Linie line", () => {
    const nav = openingTag(renderOn("/"), /^<nav [^>]*>/);
    expect(nav).toContain('aria-label="Schnellkontakt"');
    expect(classesOf(nav)).toEqual(
      expect.arrayContaining([
        "sticky",
        "bottom-0",
        "md:hidden",
        "bg-papier",
        "border-t",
        "border-linie",
        "pt-3",
        "pb-4",
        "px-4",
      ]),
    );
    expect(classesOf(nav)).not.toContain("fixed");
    expect(nav).toContain("data-sticky-bar");
  });

  it("calls through a tel: link with a phone icon, the secondary button", () => {
    const html = renderOn("/");
    const link = openingTag(html, /<a href="tel:\+498999998412"[^>]*>/);
    expect(classesOf(link)).toEqual(
      expect.arrayContaining(["border", "border-feldrand", "w-full"]),
    );
    expect(html).toMatch(
      /<svg[^>]*aria-hidden="true"[^>]*>.*<\/svg>Anrufen<\/a>/,
    );
  });

  it("links 'Anfrage' to the request page as the primary button", () => {
    const html = renderOn("/");
    const link = openingTag(html, /<a href="\/anfrage"[^>]*>/);
    expect(classesOf(link)).toEqual(
      expect.arrayContaining(["bg-tannengruen", "text-papier", "w-full"]),
    );
    expect(html).toMatch(/>Anfrage<\/a>/);
  });

  it("is in English on /en", () => {
    const html = renderOn("/", "en");
    expect(html).toMatch(/^<nav aria-label="Quick contact"/);
    expect(html).toMatch(/>Call<\/a>/);
    expect(html).toMatch(/>Request<\/a>/);
  });

  it.each(PAGES_WITHOUT_ACTION_BAR)("is not shown on %s", (pathname) => {
    expect(renderOn(pathname)).toBe("");
  });

  it("is not shown on an English job page while it is prerendered", () => {
    // next-intl's usePathname gives the raw internal address there.
    expect(renderOn("/karriere/joiner", "en", { slug: "joiner" })).toBe("");
  });

  it.each(["/", "/leistungen", "/referenzen/[slug]", "/impressum"])(
    "is shown on %s",
    (pathname) => {
      expect(renderOn(pathname)).toMatch(/^<nav /);
    },
  );
});

describe("VacationBanner", () => {
  const FROM = "2026-08-11T12:00:00.000Z";
  const TO = "2026-08-22T12:00:00.000Z";

  it("is a Moos strip with Graphit text in 15px, named for screen readers", () => {
    const html = render(<VacationBanner enabled from={FROM} to={TO} />);
    expect(html).toMatch(/^<section aria-label="Betriebsurlaub"/);
    expect(classesOf(html)).toEqual(
      expect.arrayContaining(["bg-moos", "text-graphit", "text-xs"]),
    );
  });

  it("writes the dates in the language of the page", () => {
    expect(render(<VacationBanner enabled from={FROM} to={TO} />)).toContain(
      "Betriebsurlaub vom 11. August 2026 bis 22. August 2026",
    );
    expect(
      render(<VacationBanner enabled from={FROM} to={TO} />, "en"),
    ).toContain(
      "Closed for company holidays from August 11, 2026 to August 22, 2026",
    );
  });

  it("takes its own text instead of the standard one", () => {
    const html = render(
      <VacationBanner enabled from={FROM} to={TO} text="Wir sind im Urlaub" />,
    );
    expect(html).toContain("Wir sind im Urlaub");
    expect(html).not.toContain("Betriebsurlaub vom");
  });

  it.each([
    ["switched off", { enabled: false, from: FROM, to: TO }],
    ["without dates", { enabled: true }],
    ["with an invalid date", { enabled: true, from: "soon", to: TO }],
    ["ending before it starts", { enabled: true, from: TO, to: FROM }],
  ])("shows nothing %s", (_name, props) => {
    expect(render(<VacationBanner {...props} />)).toBe("");
  });
});

describe("Footer", () => {
  const html = render(
    <Footer
      company={site.company}
      openingHours={site.openingHours}
      tagline={site.tagline}
    />,
  );

  it("is a Tannengrün band with Salbei text, 15px, and a light focus ring", () => {
    const footer = openingTag(html, /^<footer [^>]*>/);
    expect(classesOf(footer)).toEqual(
      expect.arrayContaining([
        // Decision 15 (session 79): on the green, not on Nacht.
        "bg-tannengruen",
        "text-salbei",
        "text-small",
        "focus-ring-light",
        "pb-8",
      ]),
    );
  });

  it("carries the company's word across the width: text on one line, sized by the footer's width", () => {
    // Decision 15: TANNRIEDER, not a picture; footer-word sets its size by
    // the @container around it. Decision 16: in Big Shoulders, and the
    // capitals are the rule's of the large headings (globals.css), so the
    // word carries no class for them; its width in ems comes with it.
    const container = openingTag(html, /<div [^>]*data-motion="reveal"[^>]*>/);
    expect(classesOf(container)).toContain("@container");
    const word = openingTag(html, /<p [^>]*footer-word[^>]*>/);
    expect(classesOf(word)).toEqual(
      expect.arrayContaining([
        "footer-word",
        "whitespace-nowrap",
        "overflow-x-clip",
        "text-papier",
      ]),
    );
    expect(word).toContain(`style="--title-em:${displayEm("Tannrieder")}"`);
    expect(word).toContain('translate="no"');
    expect(html).toMatch(/footer-word[^>]*>Tannrieder<\/p>/);
    // No logo picture in the footer any more: the word is the mark.
    expect(html).not.toMatch(/<svg[^>]*width="24"[^>]*height="27"/);
  });

  it("sizes the word in a clamp of cqi, once, without a step", () => {
    const css = readFileSync("src/app/(frontend)/globals.css", "utf8");
    const rule = css.slice(css.indexOf("@utility footer-word"));
    // The footer's width divided by the word's width in ems (decision 16).
    expect(rule.slice(0, rule.indexOf("}"))).toMatch(
      /font-size: clamp\(3rem, calc\(99\.8cqi \/ var\(--title-em, [\d.]+\)\), 20rem\);/,
    );
    expect(rule.slice(0, rule.indexOf("}"))).toContain("font-weight: 800;");
  });

  it("leaves the tagline out when SiteSettings has none", () => {
    const bare = render(
      <Footer
        company={site.company}
        openingHours={site.openingHours}
        tagline={null}
      />,
    );
    expect(bare).not.toContain("seit 1989");
    expect(bare).toContain(">Tannrieder</p>");
  });

  it("has the address in Wendelfing with the line of SiteSettings ('seit 1989'), the phone and the e-mail", () => {
    expect(html).toMatch(
      /<h2 class="[^"]*text-label[^"]*text-salbei[^"]*">Kontakt<\/h2>/,
    );
    expect(html).toMatch(
      /<address [^>]*>Werkstattweg 4<br\/>85999 Wendelfing<\/address>/,
    );
    expect(html).toContain(
      "Schreinerei mit eigener Werkstatt in Wendelfing, seit 1989.",
    );
    const phone = openingTag(html, /<a href="tel:\+498999998412"[^>]*>/);
    expect(classesOf(phone)).toContain("text-tel");
    expect(html).toMatch(
      /<a href="tel:\+498999998412"[^>]*>089 99998 412<\/a>/,
    );
    expect(html).toMatch(
      /<a href="mailto:info@tannrieder\.example"[^>]*>info@tannrieder\.example<\/a>/,
    );
  });

  it("has the opening hours with 'Uhr' in German and without it in English", () => {
    expect(html).toContain("Mo–Do 7:00–16:30 Uhr");
    expect(html).toContain("Fr 7:00–12:00 Uhr");

    const english = SITE.en;
    const htmlEn = render(
      <Footer
        company={english.company}
        openingHours={english.openingHours}
        tagline={english.tagline}
      />,
      "en",
    );
    expect(htmlEn).toContain("Mon–Thu 7:00–16:30<");
    expect(htmlEn).toContain("Fri 7:00–12:00<");
    expect(htmlEn).not.toContain("Uhr");
    expect(htmlEn).toMatch(/>Request a project<\/span>/);
    // The width of the English words, for the size of the large link.
    expect(htmlEn).toContain(
      `style="--title-em:${displayEm("Request a project")}"`,
    );
  });

  it("has the pages as a named navigation of large links", () => {
    expect(html).toMatch(/<nav aria-labelledby="footer-pages"/);
    expect(html).toMatch(/<h2 id="footer-pages"[^>]*>Seiten<\/h2>/);
    const nav = html.slice(
      html.indexOf('<nav aria-labelledby="footer-pages"'),
      html.indexOf("</nav>"),
    );
    for (const item of MAIN_NAVIGATION) {
      const link = openingTag(nav, new RegExp(`<a href="${item.href}"[^>]*>`));
      expect(classesOf(link)).toContain("text-h3");
    }
  });

  it("asks for the project with one large link, where the band at the foot of the pages did until session 79", () => {
    const links = [...html.matchAll(/<a href="\/anfrage"[^>]*>/g)];
    expect(links).toHaveLength(1);
    // An h2 that never outgrows its row (footer-ask, session 80): the
    // server gives the width of the words in ems, the row is a container.
    expect(classesOf(links[0][0])).toEqual(
      expect.arrayContaining(["footer-ask", "text-papier"]),
    );
    expect(classesOf(links[0][0])).not.toContain("text-h2");
    // With a known width the words never break: the size keeps them in.
    expect(classesOf(links[0][0])).toContain("whitespace-nowrap");
    expect(links[0][0]).toContain(
      `style="--title-em:${displayEm("Projekt anfragen")}"`,
    );
    expect(html).toMatch(/<p class="@container [^"]*"><a href="\/anfrage"/);
    expect(html).toMatch(/>Projekt anfragen<\/span><svg/);
    expect(html).not.toContain("Erzählen Sie uns von Ihrem Projekt");
  });

  it("keeps the large link in one line of its row: the size of an h2, or what the row allows", () => {
    const css = readFileSync("src/app/(frontend)/globals.css", "utf8");
    const rule = css.slice(css.indexOf("@utility footer-ask"));
    const body = rule.slice(0, rule.indexOf("}")).replace(/\s+/g, " ");
    // The row less the gap, divided by the words and the arrow in ems.
    expect(body).toContain(
      "font-size: min( var(--text-h2), calc((100cqi - 1rem) / (var(--title-em, 1) + 0.66)) );",
    );
    expect(body).toContain("font-weight: var(--text-h2--font-weight);");
    expect(body).toContain("line-height: var(--text-h2--line-height);");
  });

  it("ends with the concept note and the legal pages under a line of the green", () => {
    expect(html).toContain("border-t border-linie-gruen");
    expect(html).toContain(
      "Konzeptprojekt – die Schreinerei Tannrieder ist ein fiktives Unternehmen.",
    );
    expect(html).toMatch(/<nav aria-label="Rechtliches"/);
    expect(html).toMatch(/<a href="\/impressum"[^>]*>Impressum<\/a>/);
    expect(html).toMatch(/<a href="\/datenschutz"[^>]*>Datenschutz<\/a>/);
  });

  it("makes every link paper with a line that turns paper on hover, as high as its line", () => {
    const links = [...html.matchAll(/<a [^>]*>/g)]
      .map((match) => match[0])
      .filter((link) => !link.startsWith('<a href="/anfrage"'));
    expect(links.length).toBeGreaterThanOrEqual(9);
    for (const link of links) {
      expect(classesOf(link)).toEqual(
        expect.arrayContaining([
          "text-papier",
          "decoration-salbei",
          "hover:decoration-current",
          "inline-block",
        ]),
      );
    }
  });
});

describe("SkipLink", () => {
  it("jumps to <main> and shows only on focus", () => {
    const html = render(<SkipLink />);
    expect(html).toMatch(/^<a href="#main"/);
    expect(html).toContain(">Zum Inhalt springen</a>");
    expect(classesOf(html)).toEqual(
      expect.arrayContaining([
        "sr-only",
        "focus:not-sr-only",
        "focus:fixed",
        "focus:bg-tannengruen",
      ]),
    );
  });
});

describe("SiteLayout", () => {
  const renderLayout = async (locale: "de" | "en") =>
    render(
      await SiteLayout({
        children: <p>Seite</p>,
        params: Promise.resolve({ locale }),
      }),
      locale,
    );

  it("puts header, main, footer and the mobile bar after each other, with no holiday notice", async () => {
    route.pathname = "/";
    const html = await renderLayout("de");
    const order = [
      html.indexOf("<header"),
      html.indexOf('<main id="main"'),
      html.indexOf("<footer"),
      html.indexOf('<nav aria-label="Schnellkontakt"'),
    ];
    expect(order.every((index) => index >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(html).not.toContain('aria-label="Betriebsurlaub"');
    expect(html).toMatch(
      /<main id="main" class="flex-1"><p>Seite<\/p><\/main>/,
    );
  });

  it("is in English on /en", async () => {
    route.pathname = "/";
    const html = await renderLayout("en");
    expect(html).toContain('<nav aria-label="Quick contact"');
    expect(html).toContain("Joinery with its own workshop in Wendelfing");
  });

  it("is a 404 for an unknown language", async () => {
    await expect(
      SiteLayout({
        children: null,
        params: Promise.resolve({ locale: "fr" }),
      }),
    ).rejects.toThrow("404");
  });
});

describe("scroll margins under the sticky bars (WCAG 2.4.11)", () => {
  it("knows the height of the header and of the mobile bar", () => {
    expect(css).toMatch(/--header-height: 4rem;/);
    expect(css).toMatch(/--action-bar-height: 5\.0625rem;/);
    expect(css).toMatch(/@variant xl \{\s*--header-height: 4\.8125rem;/);
  });

  it("keeps focus and anchors below the header, and focus above the mobile bar", () => {
    // Every element with an id, not :target: a jump through next/link
    // changes the address with pushState, and :target does not follow it.
    expect(css).toMatch(
      /:focus,\s*\[id\] \{\s*scroll-margin-top: calc\(var\(--header-height\) \+ var\(--spacing\) \* 4\);/,
    );
    expect(css).toMatch(
      /:focus \{\s*@variant max-md \{\s*scroll-margin-bottom: calc\(var\(--action-bar-height\) \+ var\(--spacing\) \* 4\);/,
    );
  });

  it("leaves the bars' own elements alone", () => {
    expect(css).toMatch(
      /\[data-sticky-bar\] :focus,\s*\[data-sticky-bar\] \[id\] \{\s*scroll-margin: 0;/,
    );
  });
});
