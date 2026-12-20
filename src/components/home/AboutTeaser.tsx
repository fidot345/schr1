import { useTranslations } from "next-intl";
import { Container } from "@/components/ui/Container";
import { Photo } from "@/components/ui/Photo";
import { Section } from "@/components/ui/Section";
import { TextLink } from "@/components/ui/TextLink";
import { Words, wordsLabel } from "@/components/ui/Words";
import type { AboutBlock } from "@/lib/content";
import { blockPhoto } from "@/lib/photos";

type AboutTeaserProps = Pick<AboutBlock, "title" | "paragraphs">;

/**
 * "Familienbetrieb seit 1989": the "Über uns" block of the admin panel
 * with the link to the about page on the left, the workbench at the window
 * on the right (photo 2, by its place, src/lib/photos.ts), centered on
 * each other. Below lg the photo goes under the text.
 */
export function AboutTeaser({ title, paragraphs }: AboutTeaserProps) {
  const t = useTranslations("HomePage");

  return (
    <Section labelledBy="familie-titel">
      <Container className="grid items-center gap-x-gap gap-y-12 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <h2
            id="familie-titel"
            data-motion="lines"
            className="text-h2"
            {...wordsLabel(title)}
          >
            <Words text={title} />
          </h2>
          <div data-motion="reveal">
            {paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="mt-5 max-w-[34em] text-pretty text-schiefer"
              >
                {paragraph}
              </p>
            ))}
            <TextLink href="/ueber-uns" className="mt-6" arrow>
              {t("aboutMore")}
            </TextLink>
          </div>
        </div>
        <Photo
          photo={blockPhoto("homeAbout")}
          sizes="(min-width: 64rem) 50vw, 100vw"
          className="aspect-4/3 lg:col-span-6 lg:col-start-7"
          opens
        />
      </Container>
    </Section>
  );
}
