import { useTranslations } from "next-intl";
import { photoAltKey } from "@/components/ui/Photo";
import { TextLink } from "@/components/ui/TextLink";
import { PHOTOS, SPARE_PHOTOS, unsplashPage } from "@/lib/photos";

/** The photos the site shows: all of the registry but the spares. */
export const CREDITED_PHOTOS = PHOTOS.filter(
  (entry) => !SPARE_PHOTOS.includes(entry.number),
);

/**
 * "Bildnachweis" of the Impressum (docs/upgrade-brief.md, `<integration>`;
 * session 77): every photograph the site shows, what it shows (its alt
 * text), who took it, with a link to its page on Unsplash, and the licence
 * they are used under. The names and the pages come from the registry
 * (src/lib/photos.ts), like docs/credits.md; the words from the messages.
 * The links lead away and load nothing from Unsplash on our pages.
 */
export function PhotoCredits() {
  const t = useTranslations("ImprintPage");
  const tPhotos = useTranslations("Photos");

  return (
    <section aria-labelledby="bildnachweis-titel" className="mt-section">
      <h2 id="bildnachweis-titel" className="text-h2">
        {t("creditsTitle")}
      </h2>
      <p className="mt-6 max-w-[34em] text-lead">
        {t.rich("creditsIntro", {
          license: (chunks) => (
            <TextLink href="https://unsplash.com/license">{chunks}</TextLink>
          ),
        })}
      </p>
      <ol className="mt-10 grid gap-x-gap border-b border-linie md:grid-cols-2">
        {CREDITED_PHOTOS.map((entry) => (
          <li
            key={entry.number}
            className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-t border-linie py-4 text-small"
          >
            <span className="text-schiefer tabular-nums">
              {String(entry.number).padStart(2, "0")}
            </span>
            <span>
              {tPhotos(photoAltKey(entry))}.{" "}
              <span className="text-schiefer">
                {t("creditsBy", { name: entry.photographer })},{" "}
              </span>
              <TextLink href={unsplashPage(entry)}>{t("creditsLink")}</TextLink>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
