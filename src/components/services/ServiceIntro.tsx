import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/Button";
import { PageIntro } from "@/components/ui/PageIntro";
import { photoFor } from "@/lib/photos";
import type { ProjectType } from "@/lib/request-schema";
import type { VisualMotif } from "@/lib/visuals";

type ServiceIntroProps = {
  title: string;
  /** The paragraphs of the introduction. */
  intro: string[];
  /** The key of the service's photo (src/lib/photos.ts); null for none. */
  visual: VisualMotif | null;
  /** The kind of work the request form starts with (?typ=); null for none. */
  requestType: ProjectType | null;
};

/**
 * The top of a service page, BRIEF.md section 2, in «Werkstatt im Licht»
 * (session 77): the title and the introduction, and under them the
 * service's photograph across the window (its `visual` key,
 * src/lib/photos.ts; decision 15). The request button opens the form with this
 * service's kind of work chosen.
 */
export function ServiceIntro({
  title,
  intro,
  visual,
  requestType,
}: ServiceIntroProps) {
  const t = useTranslations("ServicePage");
  const photo = photoFor("service", visual);

  return (
    <PageIntro id="leistung-titel" title={title} lead={intro} photo={photo}>
      <ButtonLink
        href={
          requestType
            ? { pathname: "/anfrage", query: { typ: requestType } }
            : "/anfrage"
        }
        arrow
        className="w-full md:w-auto"
      >
        {t("requestCta")}
      </ButtonLink>
    </PageIntro>
  );
}
