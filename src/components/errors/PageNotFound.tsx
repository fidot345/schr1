import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/Button";
import { PageIntro } from "@/components/ui/PageIntro";
import { TextLink } from "@/components/ui/TextLink";

/**
 * The 404 page, BRIEF.md section 2: a short text and the ways on, to the
 * home page, the services and the contact page, in the page's language.
 */
export function PageNotFound() {
  const t = useTranslations("NotFoundPage");

  return (
    <PageIntro
      id="nicht-gefunden-titel"
      title={t("title")}
      lead={t("text")}
      bottom="none"
    >
      <div className="flex flex-col items-start gap-4 pb-16 md:flex-row md:items-center md:gap-6 md:pb-24">
        <ButtonLink href="/" arrow className="w-full md:w-auto">
          {t("home")}
        </ButtonLink>
        <ButtonLink
          href="/leistungen"
          variant="secondary"
          className="w-full md:w-auto"
        >
          {t("services")}
        </ButtonLink>
        <TextLink href="/kontakt">{t("contact")}</TextLink>
      </div>
    </PageIntro>
  );
}
