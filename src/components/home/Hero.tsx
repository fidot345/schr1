import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Photo } from "@/components/ui/Photo";
import { SizedWords } from "@/components/ui/SizedWords";
import { TextLink } from "@/components/ui/TextLink";
import { wordsLabel } from "@/components/ui/Words";
import { cn } from "@/lib/cn";
import type { HomeContent } from "@/lib/content";
import { hasLateUmlaut } from "@/lib/display-type";
import { blockPhoto } from "@/lib/photos";

type HeroProps = Pick<HomeContent["hero"], "title" | "text" | "facts">;

/**
 * The first screen (Fedor's decision 11): a dark field under the header,
 * which lies clear over it (HeaderBar). From lg the title stands on the
 * left, on the dark, and photo 1 fills the right; on a phone and a tablet
 * the photo is on top and the text under it. The geometry and the shade
 * are hero-field, hero-photo and hero-shade in globals.css. The photo is
 * the page's largest picture: fetched first, never lazily. The title is
 * Big Shoulders in capitals (decision 16), its lines close; its words keep
 * their widths, so it breaks into the same lines and nothing moves when
 * the font arrives late (SizedWords).
 *
 * Under the field, on paper again, the line of facts; the first words of
 * each fact are one of the two places of the serif italic. Without facts
 * in the admin panel the line falls away.
 */
export function Hero({ title, text, facts }: HeroProps) {
  const t = useTranslations("HomePage");

  return (
    <section aria-labelledby="hero-titel" className="-mt-(--header-height)">
      <div className="hero-field focus-ring-light bg-nacht text-papier [--link-rest:var(--color-stein)] [--photo-ground:var(--color-nacht)]">
        <Photo
          photo={blockPhoto("homeHero")}
          sizes="(min-width: 64rem) 66vw, 100vw"
          className="hero-photo"
          first
        />
        <div aria-hidden="true" className="hero-shade" />
        <Container className="row-start-2 grid w-full gap-6 pt-7 pb-11 lg:row-start-1 lg:gap-9 lg:self-end lg:pt-[calc(var(--header-height)+2rem)] lg:pb-16">
          <h1
            id="hero-titel"
            data-motion="enter-words"
            className={cn(
              "text-display lg:max-w-[7.5em]",
              hasLateUmlaut(title) && "lines-open",
            )}
            {...wordsLabel(title)}
          >
            <SizedWords text={title} />
          </h1>
          <div
            data-motion="enter"
            className="grid max-w-124 gap-6 [--motion-index:2] lg:gap-9"
          >
            <p className="text-lead">{text}</p>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
              <ButtonLink href="/anfrage" variant="light" arrow>
                {t("requestCta")}
              </ButtonLink>
              <TextLink href="/karriere">{t("jobsCta")}</TextLink>
            </div>
          </div>
        </Container>
      </div>

      {facts.length > 0 ? (
        <Container data-motion="enter" className="[--motion-index:3]">
          <ul className="grid gap-x-12 gap-y-1.5 border-b border-linie py-7 text-small text-schiefer md:min-h-24 md:grid-cols-[repeat(3,auto)] md:items-center md:justify-between md:py-6 md:text-ui">
            {facts.map((fact) => (
              <li key={fact.id}>
                <strong className="serif-italic serif-italic-lead text-graphit">
                  {fact.highlight}
                </strong>{" "}
                {fact.text}
              </li>
            ))}
          </ul>
        </Container>
      ) : null}
    </section>
  );
}
