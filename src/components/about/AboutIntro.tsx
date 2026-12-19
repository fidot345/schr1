import { useTranslations } from "next-intl";
import { Mass } from "@/components/ui/Mass";
import { PageIntro } from "@/components/ui/PageIntro";
import { blockPhoto } from "@/lib/photos";

type AboutIntroProps = {
  /** The h1: the title of the "Über uns" block of the home page in Payload. */
  title: string;
  /** The story, in paragraphs, from the same block. */
  story: string[];
};

/**
 * The top of /ueber-uns, BRIEF.md section 2, in «Werkstatt im Licht»
 * (session 77): the story from 1989 to today and under it the mark
 * "Meisterbetrieb" on a dimension line; the workbench at the window beside
 * it from lg (photo 2, by block: docs/photos.md), above it below lg.
 */
export function AboutIntro({ title, story }: AboutIntroProps) {
  const t = useTranslations("AboutPage");

  return (
    <PageIntro
      id="ueber-uns-titel"
      title={title}
      lead={story}
      photo={blockPhoto("aboutIntro")}
      photoClassName="aspect-4/3 lg:aspect-4/5"
    >
      <p className="flex items-center gap-4 text-label text-graphit">
        {t("master")}
        <Mass className="max-w-24 flex-1 text-tannengruen" />
      </p>
    </PageIntro>
  );
}
