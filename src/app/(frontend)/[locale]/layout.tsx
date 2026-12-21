import type { Metadata } from "next";
import { Albert_Sans, Big_Shoulders, Instrument_Serif } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { PageScroll } from "@/components/layout/PageScroll";
import { ScrollReveal } from "@/components/layout/ScrollReveal";
import { SkipLink } from "@/components/layout/SkipLink";
import { ClientMessages, SHELL_MESSAGES } from "@/i18n/ClientMessages";
import { routing } from "@/i18n/routing";
import { robotsMetadata, siteUrl } from "@/lib/seo";
import "../globals.css";

/*
 * The three fonts of the look (Fedor's decisions 11 and 16), all under the
 * SIL Open Font License 1.1 (docs/credits.md). next/font fetches the files
 * while the site is built and serves them from our own domain; the browser
 * never asks Google (AGENTS.md rule 6).
 *
 * Albert Sans is one variable file for every weight: 400 for text and the
 * small headings, 300 for the statement and the phone number, 500 for
 * buttons and labels.
 */
const albertSans = Albert_Sans({
  subsets: ["latin"],
  variable: "--font-albert",
  display: "swap",
});

/*
 * Big Shoulders for the large headings (decision 16, session 80): the
 * first screen's title, h1, h2, the items of the menu and the company's
 * word in the footer — in capitals, weight 800, optical size 72 (the
 * display cut; globals.css sets both). One variable file with the two axes.
 * Fetched ahead: it is the title of every first screen.
 *
 * No fallback of next/font's own: that one is fitted to the width of mixed
 * text in the regular weight, and these are narrow heavy capitals. The
 * fallback is "Shoulders Fallback" in globals.css, and a title's words
 * keep their widths whatever font draws them (src/lib/display-type.ts).
 */
const bigShoulders = Big_Shoulders({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-shoulders",
  display: "swap",
  adjustFontFallback: false,
});

/*
 * Instrument Serif Italic for the few italic words: the intro statement and
 * the first words of the facts under the first screen, nowhere else. Not
 * fetched ahead: the words stand below the title and may arrive a moment
 * later.
 */
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  variable: "--font-instrument",
  display: "swap",
  preload: false,
});

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: Omit<LayoutProps, "children">): Promise<Metadata> {
  const { locale } = await params;
  // For the metadata of (site)/not-found.tsx, which gets no params: it
  // awaits this metadata and then reads the locale set here.
  if (!hasLocale(routing.locales, locale)) {
    // A path that is no language, such as /humans.txt (the proxy skips
    // file names), is a 404 too. Without a locale here, next-intl would
    // read the request headers, and the page built ahead fails with 500.
    setRequestLocale(routing.defaultLocale);
    return { robots: robotsMetadata() };
  }
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return {
    // Absolute URLs for alternates and previews; unset when the variable is.
    metadataBase: siteUrl() ?? undefined,
    title: {
      default: t("title"),
      template: t("template"),
    },
    // noindex, nofollow on every page of the demo, SITE_INDEXING.
    robots: robotsMetadata(),
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  // The smoothness lab (src/lib/perf-lab.ts): only a local build made with
  // PERF_LAB=true has the panel. Every other build cuts this branch out,
  // and the panel's file with it.
  let lab: ReactNode = null;
  if (process.env.PERF_LAB === "true") {
    const { PerfLab } = await import("@/components/lab/PerfLab");
    lab = <PerfLab />;
  }

  /*
   * <body> holds the skip link and then the page shell: VacationBanner,
   * Header, <main id="main">, Footer, MobileActionBar, in that order and as
   * direct children (sticky works only inside the parent). The shell comes
   * from (site)/layout.tsx; /dev/ui has none of it. The body is a column at
   * least as tall as the screen, so the mobile bar stays at the bottom of
   * the screen on a short page too (main grows, see (site)/layout.tsx).
   */
  return (
    <html
      lang={locale}
      className={`${albertSans.variable} ${bigShoulders.variable} ${instrumentSerif.variable}`}
    >
      <body className="flex min-h-dvh flex-col">
        <SkipLink />
        {/* Only what the shell's client components read; a form adds its own. */}
        <ClientMessages namespaces={SHELL_MESSAGES}>
          <PageScroll>{children}</PageScroll>
        </ClientMessages>
        <ScrollReveal />
        {lab}
      </body>
    </html>
  );
}
