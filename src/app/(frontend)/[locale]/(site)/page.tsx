import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AboutTeaser } from "@/components/home/AboutTeaser";
import { Contact } from "@/components/home/Contact";
import { Hero } from "@/components/home/Hero";
import { Jobs } from "@/components/home/Jobs";
import { Process } from "@/components/home/Process";
import { Projects } from "@/components/home/Projects";
import { Services } from "@/components/home/Services";
import { Statement } from "@/components/home/Statement";
import { Testimonials } from "@/components/home/Testimonials";
import { JsonLd } from "@/components/ui/JsonLd";
import { WardrobePicture } from "@/components/wardrobe/WardrobePicture";
import { WardrobeSection } from "@/components/wardrobe/WardrobeSection";
import { localBusiness } from "@/i18n/json-ld";
import { pageMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";
import {
  getContactDetails,
  getHomePage,
  getOpenJobs,
  getServices,
  getTestimonials,
} from "@/lib/content";
import { homePreview } from "@/lib/preview";

type PageProps = {
  params: Promise<{ locale: string }>;
};

/** Built ahead for both languages: / and /en. */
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
  const { hero, meta } = await getHomePage(locale);

  return {
    // The SEO title from the admin panel already names the company, so it
    // skips the "| Schreinerei Tannrieder" template; without it, the hero
    // title goes through the template.
    title: meta.title ? { absolute: meta.title } : hero.title,
    description: meta.description ?? hero.text,
    ...(await pageMetadata(locale, () => "/", await homePreview(locale))),
  };
}

/** "Was Kunden sagen" shows three, BRIEF.md section 2. */
const TESTIMONIALS = 3;

/**
 * The home page in the look «Werkstatt im Licht» (docs/upgrade-brief.md,
 * B2). Texts come from Payload (the HomePage global, services, open jobs,
 * testimonials and SiteSettings); headings, buttons and the intro statement
 * from messages; the photographs from the registry (src/lib/photos.ts), by
 * the `visual` key of a service or a project and by place for the blocks.
 * No photo stands twice on the page.
 */
export default async function HomePage({ params }: PageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const [home, services, jobs, testimonials, contact, t] = await Promise.all([
    getHomePage(locale),
    getServices(locale),
    getOpenJobs(locale),
    getTestimonials(locale, TESTIMONIALS),
    getContactDetails(locale),
    getTranslations({ locale, namespace: "HomePage" }),
  ]);
  const { about, careers } = home;
  const business = localBusiness(locale, contact);

  return (
    <>
      {business ? <JsonLd data={business} /> : null}
      <Hero
        title={home.hero.title}
        text={home.hero.text}
        facts={home.hero.facts}
      />
      <Statement />
      <Services services={services} />
      <WardrobeSection
        picture={<WardrobePicture />}
        still={<WardrobePicture frame="last" />}
        steps={home.sceneSteps}
        buttonLabel={home.sceneButton}
        labels={{
          title: t("sceneTitle"),
          intro: t("sceneIntro"),
          skip: t("skipAnimation"),
          position: home.sceneSteps.map((_, index) =>
            t("sceneStep", {
              current: index + 1,
              total: home.sceneSteps.length,
            }),
          ),
        }}
      />
      <Projects projects={home.featuredProjects} />
      <Process steps={home.processSteps} note={t("processNote")} />
      <Jobs title={careers.title} paragraphs={careers.paragraphs} jobs={jobs} />
      <AboutTeaser title={about.title} paragraphs={about.paragraphs} />
      <Testimonials testimonials={testimonials} />
      <Contact
        company={contact.company}
        openingHours={contact.openingHours}
        serviceArea={contact.serviceArea}
      />
    </>
  );
}
