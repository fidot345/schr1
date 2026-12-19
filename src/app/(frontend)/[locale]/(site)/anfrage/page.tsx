import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CallBox } from "@/components/form/CallBox";
import { ConceptNote } from "@/components/form/ConceptNote";
import { NextSteps } from "@/components/form/NextSteps";
import { RequestForm } from "@/components/request/RequestForm";
import { Container } from "@/components/ui/Container";
import { JsonLd } from "@/components/ui/JsonLd";
import { PageIntro } from "@/components/ui/PageIntro";
import { Photo } from "@/components/ui/Photo";
import { TextLink } from "@/components/ui/TextLink";
import { ClientMessages, FORM_MESSAGES } from "@/i18n/ClientMessages";
import { breadcrumbs } from "@/i18n/json-ld";
import { pageMetadata } from "@/i18n/metadata";
import { routing } from "@/i18n/routing";
import { getSiteSettings } from "@/lib/content";
import { telHref } from "@/lib/phone";
import { blockPhoto } from "@/lib/photos";

type PageProps = {
  params: Promise<{ locale: string }>;
};

/** Built ahead for both languages: /anfrage and /en/request. */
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
  const t = await getTranslations({ locale, namespace: "RequestPage" });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    ...(await pageMetadata(locale, () => "/anfrage")),
  };
}

/**
 * The request, BRIEF.md section 2 and mockup 03: the form in three steps,
 * beside it (below it on the phone) what happens next and the phone number.
 * The page stays static: ?typ= is read in the browser. Without JavaScript
 * the form cannot go through its steps, so a note gives the phone number.
 */
export default async function RequestPage({ params }: PageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const [t, { company, openingHours }, trail] = await Promise.all([
    getTranslations({ locale, namespace: "RequestPage" }),
    getSiteSettings(locale),
    breadcrumbs(locale, "/anfrage"),
  ]);
  const tel = telHref(company.phone);

  return (
    <>
      <JsonLd data={trail} />
      <PageIntro id="anfrage-titel" title={t("title")} lead={t("lead")} />
      <Container className="pb-16 md:pb-24">
        <noscript>
          <p className="mt-6 max-w-[34em] bg-moos px-6 py-5 font-medium">
            {tel && company.phone
              ? t.rich("noscript", {
                  phone: company.phone,
                  link: (chunks) => <TextLink href={tel}>{chunks}</TextLink>,
                })
              : t.rich("noscriptNoPhone", {
                  link: (chunks) => (
                    <TextLink href="/kontakt">{chunks}</TextLink>
                  ),
                })}
          </p>
        </noscript>

        <div className="mt-10 grid items-start gap-x-gap gap-y-14 md:mt-14 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <ClientMessages namespaces={["RequestForm", ...FORM_MESSAGES]}>
              <RequestForm phone={company.phone} />
            </ClientMessages>
            <ConceptNote className="mt-4" />
          </div>
          <aside
            aria-labelledby="anfrage-danach"
            className="min-w-0 lg:col-span-4 lg:col-start-9"
          >
            {/* Beside the form on a computer only (docs/photos.md): oiling oak. */}
            <Photo
              photo={blockPhoto("request")}
              sizes="30vw"
              className="mb-12 hidden aspect-4/5 lg:block"
            />
            {/* On the phone the column is below the form: it appears there. */}
            <div data-motion="reveal">
              <NextSteps
                headingId="anfrage-danach"
                steps={[
                  t("nextSteps.first"),
                  t("nextSteps.second"),
                  t("nextSteps.third"),
                ]}
              />
              <CallBox
                className="mt-9"
                phone={company.phone}
                openingHours={openingHours}
              />
            </div>
          </aside>
        </div>
      </Container>
    </>
  );
}
