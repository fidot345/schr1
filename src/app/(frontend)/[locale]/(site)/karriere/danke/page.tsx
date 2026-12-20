import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ThanksPage } from "@/components/sections/ThanksPage";
import { TextLink } from "@/components/ui/TextLink";
import { pageMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";
import { getSiteSettings } from "@/lib/content";
import { telHref } from "@/lib/phone";
import { photoOf } from "@/lib/photos";
import { robotsMetadata } from "@/lib/seo";

type PageProps = {
  params: Promise<{ locale: string }>;
};

/** Built ahead for both languages: /karriere/danke and /en/careers/thank-you. */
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
  const t = await getTranslations({ locale, namespace: "CareersThanksPage" });

  return {
    title: t("metaTitle"),
    // Only reached by sending the form: nothing for a search engine.
    // The demo makes it nofollow too, as every page (src/lib/seo.ts).
    robots: robotsMetadata({ index: false, follow: true }),
    ...(await pageMetadata(locale, () => "/karriere/danke")),
  };
}

/**
 * After an application, BRIEF.md section 5 "Formen", in the shape of the
 * request's thank-you page and with "du" as on all careers pages: that it
 * arrived, what happens next, the phone number for what was forgotten, and
 * the way on.
 */
export default async function CareersThanksPage({ params }: PageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const [t, steps, { company }] = await Promise.all([
    getTranslations({ locale, namespace: "CareersThanksPage" }),
    getTranslations({ locale, namespace: "ApplicationForm.nextSteps" }),
    getSiteSettings(locale),
  ]);
  const tel = telHref(company.phone);

  return (
    <ThanksPage
      title={t("title")}
      text={t("text")}
      call={
        tel && company.phone
          ? t.rich("call", {
              phone: company.phone,
              link: (chunks) => <TextLink href={tel}>{chunks}</TextLink>,
            })
          : null
      }
      home={t("home")}
      link={<TextLink href="/ueber-uns">{t("team")}</TextLink>}
      steps={[steps("first"), steps("second"), steps("third")]}
      photo={photoOf(16)}
    />
  );
}
