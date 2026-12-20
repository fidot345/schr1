import { useTranslations } from "next-intl";
import { PageIntro } from "@/components/ui/PageIntro";
import { blockPhoto } from "@/lib/photos";

type CareersIntroProps = {
  /** The paragraphs of the careers text of the home page in Payload. */
  intro: string[];
};

/**
 * The top of /karriere, BRIEF.md section 2, in «Werkstatt im Licht»
 * (session 77): the page title and a short text about working here, and
 * under them a joiner planing a board across the window (photo 17, by
 * block: docs/photos.md; decision 15).
 */
export function CareersIntro({ intro }: CareersIntroProps) {
  const t = useTranslations("CareersPage");

  return (
    <PageIntro
      id="karriere-titel"
      title={t("title")}
      lead={intro}
      photo={blockPhoto("careersIntro")}
    />
  );
}
