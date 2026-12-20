import { useTranslations } from "next-intl";
import { AppLink } from "@/components/ui/AppLink";
import { Container } from "@/components/ui/Container";
import { Photo } from "@/components/ui/Photo";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { ServiceCard } from "@/lib/content";
import { photoFor } from "@/lib/photos";

type ServicesProps = {
  /** The services from the admin panel, in its order. */
  services: ServiceCard[];
};

/**
 * "Was wir bauen": a row of tall photographs (4:5), every second one a
 * step lower from lg, each with the service's name and its one line; the
 * whole card is the link to the service. The photo of a service comes from
 * its `visual` key (src/lib/photos.ts). Each card opens once as it comes
 * into the window: the photo from the bottom, the text after it.
 */
export function Services({ services }: ServicesProps) {
  const t = useTranslations("HomePage");

  return (
    <Section
      labelledBy="leistungen-titel"
      className="pt-[calc(var(--spacing-section)/2)]"
    >
      <Container>
        <SectionHeading
          id="leistungen-titel"
          title={t("servicesTitle")}
          reveal
        />
        <ul className="mt-10 grid gap-x-gap gap-y-12 sm:grid-cols-2 md:mt-16 lg:grid-cols-4 xl:mt-20">
          {services.map((service) => {
            const photo = photoFor("service", service.visual);

            return (
              <li key={service.id} data-motion="open" className="lg:even:mt-24">
                <AppLink
                  href={{
                    pathname: "/leistungen/[slug]",
                    params: { slug: service.slug },
                  }}
                  className="grid content-start gap-5 text-graphit no-underline hover:text-graphit"
                >
                  {photo ? (
                    <Photo
                      photo={photo}
                      sizes="(min-width: 64rem) 25vw, (min-width: 40rem) 50vw, 100vw"
                      className="aspect-4/5"
                    />
                  ) : null}
                  <div data-follows="">
                    <h3 className="text-h3">
                      <span className="link-line [--link-rest:transparent]">
                        {service.title}
                      </span>
                    </h3>
                    <p className="mt-2 max-w-[34ch] text-small text-schiefer">
                      {service.summary}
                    </p>
                  </div>
                </AppLink>
              </li>
            );
          })}
        </ul>
      </Container>
    </Section>
  );
}
