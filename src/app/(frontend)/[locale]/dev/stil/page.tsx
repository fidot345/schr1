import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "@/i18n/routing";

/*
 * /dev/stil and /en/dev/stil: the style page of the look «Werkstatt im
 * Licht», docs/upgrade-brief.md, B1 step 3. Fedor looks at it before B2
 * changes the site; B2 removes it again.
 *
 * Like /dev/ui, the route is not in routing.pathnames (it is no page of
 * the site) and exists only in `next dev`. In a production build NODE_ENV
 * is "production", the branch below falls away, and neither the showcase
 * nor its fonts and photographs are part of the build: the page is a 404.
 *
 * One exception, for measuring the scroll on the production build (session
 * 74): a build made with STIL_PAGE=true on the owner's machine has the
 * page. next.config.ts writes the value into the code at build time and
 * never on Vercel, so the deployed site answers 404 whatever is set there.
 * Both conditions are spelled out in each place, as plain comparisons the
 * build can decide, so the branch still falls away.
 *
 * `?pair=2` opens the page with the second font pair; the switch on the
 * page keeps the address in step.
 */

type PageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<{ pair?: string | string[] }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.STIL_PAGE !== "true"
  ) {
    return {};
  }
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "DevStil" });

  return {
    title: t("metaTitle"),
    robots: { index: false, follow: false },
  };
}

export default async function DevStilPage({ params, searchParams }: PageProps) {
  if (
    process.env.NODE_ENV === "development" ||
    process.env.STIL_PAGE === "true"
  ) {
    const [{ locale }, { pair }] = await Promise.all([params, searchParams]);
    setRequestLocale(locale);
    const [{ StilShowcase }, { pairOf }, content] = await Promise.all([
      import("@/components/stil/StilShowcase"),
      import("@/components/stil/tokens"),
      import("@/lib/content"),
    ]);
    const [home, services, { company }] = await Promise.all([
      content.getHomePage(locale),
      content.getServices(locale),
      content.getSiteSettings(locale),
    ]);

    return (
      <StilShowcase
        pair={pairOf(pair)}
        home={home}
        services={services}
        company={company}
      />
    );
  }
  notFound();
}
