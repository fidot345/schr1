import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AboutIntro } from "@/components/about/AboutIntro";
import { AboutPrinciples } from "@/components/about/AboutPrinciples";
import { TeamList } from "@/components/about/TeamList";
import { RequestCta } from "@/components/sections/RequestCta";
import { DetailStrip } from "@/components/ui/DetailStrip";
import { JsonLd } from "@/components/ui/JsonLd";
import { breadcrumbs } from "@/i18n/json-ld";
import { pageMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";
import { getHomePage, getTeam } from "@/lib/content";
import { blockPhoto, type Crop } from "@/lib/photos";

type PageProps = {
  params: Promise<{ locale: string }>;
};

/** Built ahead for both languages: /ueber-uns and /en/about. */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }
  const [t, home] = await Promise.all([
    getTranslations({ locale, namespace: "AboutPage" }),
    getHomePage(locale),
  ]);

  return {
    title: t("title"),
    // The first paragraph of the story.
    description: home.about.paragraphs[0],
    ...(await pageMetadata(locale, () => "/ueber-uns")),
  };
}

/**
 * About us, BRIEF.md section 2: the story with the mark "Meisterbetrieb"
 * and a picture of the workshop, the principles of the work, then the team.
 * Story, picture and principles are the "Über uns" block of the home page in
 * Payload, the team is the Team collection.
 */
/** The tools on the workbench at the window, close: a detail of photo 2. */
const WORKBENCH_CLOSE: Crop = { zoom: 2.2, focus: [42, 68] };

export default async function AboutPage({ params }: PageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const [home, team, t, trail] = await Promise.all([
    getHomePage(locale),
    getTeam(locale),
    getTranslations({ locale, namespace: "HomePage" }),
    breadcrumbs(locale, "/ueber-uns"),
  ]);

  return (
    <>
      <JsonLd data={trail} />
      <AboutIntro title={home.about.title} story={home.about.paragraphs} />
      <AboutPrinciples principles={home.about.principles} />
      <DetailStrip
        items={[
          { photo: blockPhoto("aboutDetail") },
          { photo: blockPhoto("aboutIntro"), crop: WORKBENCH_CLOSE },
        ]}
      />
      <TeamList team={team} />
      <RequestCta link={{ href: "/karriere", label: t("openJobsCta") }} />
    </>
  );
}
