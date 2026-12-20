import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { RequestCta } from "@/components/sections/RequestCta";
import { ServiceIntro } from "@/components/services/ServiceIntro";
import { ServiceOverview } from "@/components/services/ServiceOverview";
import { ServiceProjects } from "@/components/services/ServiceProjects";
import { DetailStrip } from "@/components/ui/DetailStrip";
import { JsonLd } from "@/components/ui/JsonLd";
import { breadcrumbs } from "@/i18n/json-ld";
import { pageMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";
import { getService, getServices } from "@/lib/content";
import { photoOf } from "@/lib/photos";
import { projectTypeOfService } from "@/lib/request-schema";

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

/**
 * Every service in both languages, with the slug of that language:
 * /leistungen/kuechen and /en/services/kitchens. A service added later is
 * built on its first visit; an unknown slug gives 404.
 */
export async function generateStaticParams({
  params,
}: {
  params: { locale: string };
}) {
  const { locale } = params;
  if (!hasLocale(routing.locales, locale)) {
    return [];
  }
  const services = await getServices(locale);
  return services.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }
  const service = await getService(locale, slug);
  if (!service) {
    // The 404 title of not-found.tsx, also once the browser has the page.
    notFound();
  }

  return {
    // An SEO title from the admin panel names the company itself, as on the
    // home page; otherwise the service title goes through the template.
    title: service.meta.title
      ? { absolute: service.meta.title }
      : service.title,
    description: service.meta.description ?? service.summary,
    ...(await pageMetadata(locale, (code) => ({
      pathname: "/leistungen/[slug]",
      params: { slug: service.slugs[code] },
    }))),
  };
}

/**
 * A service, BRIEF.md section 2: title and introduction with the picture,
 * what is included, the materials and how long it takes, projects of this
 * type and the request button, which opens the form with the kind of work
 * of this service chosen. Its photos (docs/photos.md, session 77): its
 * own at the top, two details of the trade (15 and 16) in a strip, and
 * the photos of its projects in their cards.
 */
export default async function ServicePage({ params }: PageProps) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const [service, t] = await Promise.all([
    getService(locale, slug),
    getTranslations({ locale, namespace: "ServicePage" }),
  ]);
  if (!service) {
    notFound();
  }
  const trail = await breadcrumbs(locale, "/leistungen", {
    name: service.title,
    href: { pathname: "/leistungen/[slug]", params: { slug } },
  });

  return (
    <>
      <JsonLd data={trail} />
      <ServiceIntro
        title={service.title}
        intro={service.intro}
        visual={service.visual}
        requestType={projectTypeOfService(service.slugs.de)}
      />
      <ServiceOverview
        included={service.included}
        materials={service.materials}
        duration={service.duration}
      />
      <DetailStrip items={[{ photo: photoOf(15) }, { photo: photoOf(16) }]} />
      <ServiceProjects projects={service.projects} />
      <RequestCta link={{ href: "/leistungen", label: t("allServices") }} />
    </>
  );
}
