import { useTranslations } from "next-intl";
import { AppLink } from "@/components/ui/AppLink";
import { Container } from "@/components/ui/Container";
import { Mass } from "@/components/ui/Mass";
import { PageIntro } from "@/components/ui/PageIntro";
import { Photo } from "@/components/ui/Photo";
import { SharedPhoto } from "@/components/ui/SharedPhoto";
import type { ServiceCard } from "@/lib/content";
import { photoFor } from "@/lib/photos";
import { servicePhotoName } from "@/lib/view-transitions";

type ServiceListProps = {
  services: ServiceCard[];
};

/**
 * The top of /leistungen, BRIEF.md section 2, in «Werkstatt im Licht»
 * (session 77): the page title and a short introduction, then the
 * services larger than on the home page — two columns from md, every
 * second card a step lower, each a tall photograph (its `visual` key,
 * src/lib/photos.ts), its number on a dimension line, the title and one
 * line; the whole card is the link. Each card opens once as it comes into
 * the window: the photo from the bottom, the text after it. The photo
 * says what it shows; the card's heading names the service.
 */
export function ServiceList({ services }: ServiceListProps) {
  const t = useTranslations("ServicesPage");

  return (
    <PageIntro
      id="leistungen-titel"
      title={t("title")}
      lead={t("intro")}
      after={
        <Container>
          <ul className="mt-12 grid gap-x-gap gap-y-16 md:mt-20 md:grid-cols-2 md:gap-y-24">
            {services.map((service, index) => {
              const photo = photoFor("service", service.visual);

              return (
                <li
                  key={service.id}
                  data-motion="open"
                  className="md:even:mt-40"
                >
                  <AppLink
                    href={{
                      pathname: "/leistungen/[slug]",
                      params: { slug: service.slug },
                    }}
                    className="grid content-start gap-6 text-graphit no-underline hover:text-graphit"
                  >
                    {photo ? (
                      // It flows into the first screen of the service when
                      // the card is followed (decision 15).
                      <SharedPhoto name={servicePhotoName(service.slug)}>
                        <Photo
                          photo={photo}
                          sizes="(min-width: 48rem) 45vw, 100vw"
                          className="aspect-4/5"
                          // No photo in the first screen above it: the first
                          // card's is the page's largest picture (rule 5).
                          first={index === 0}
                        />
                      </SharedPhoto>
                    ) : null}
                    <div data-follows="">
                      <p className="mb-4 flex items-center gap-4 text-label text-schiefer tabular-nums">
                        {String(index + 1).padStart(2, "0")}
                        <Mass className="max-w-24 flex-1" />
                      </p>
                      <h2 className="text-h3">
                        <span className="link-line [--link-rest:transparent]">
                          {service.title}
                        </span>
                      </h2>
                      <p className="mt-3 max-w-[34ch] text-schiefer">
                        {service.summary}
                      </p>
                    </div>
                  </AppLink>
                </li>
              );
            })}
          </ul>
        </Container>
      }
    />
  );
}
