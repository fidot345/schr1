import { useFormatter, useTranslations } from "next-intl";
import type { CSSProperties, ReactNode } from "react";
import { WardrobePicture } from "@/components/wardrobe/WardrobePicture";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { CompanyData, HomeContent, ServiceCard } from "@/lib/content";
import { blockPhoto, type Photo, photoFor } from "@/lib/photos";
import type de from "../../../messages/de.json";
import { fontVariables } from "./fonts";
import { PairSwitch, Reveal } from "./StilClient";
import { Arrow, Mass, StilPhoto, Words } from "./StilParts";
import styles from "./stil.module.css";
import {
  CONTRAST_PAIRS,
  colorVariables,
  contrast,
  FONT_PAIRS,
  type PairId,
  STIL_COLORS,
  type StilColor,
  TYPE_SCALE,
} from "./tokens";

/** The id of the page's root: the switch of the font pairs sets `data-pair` on it. */
const ROOT_ID = "stil";

/** Glyphs a German site needs, and the figures: no words, so not a message. */
const GLYPHS = "Ää Öö Üü ß · 0123456789";

type PhotoAltKey = keyof (typeof de)["Photos"];

const altKeyOf = (photo: Photo) =>
  String(photo.number).padStart(2, "0") as PhotoAltKey;

const NAV = [
  ["/leistungen", "services"],
  ["/referenzen", "projects"],
  ["/ueber-uns", "about"],
  ["/karriere", "careers"],
  ["/kontakt", "contact"],
] as const;

type StilShowcaseProps = {
  /** The font pair of the address; the switch changes it in the browser. */
  pair: PairId;
  home: HomeContent;
  services: ServiceCard[];
  company: CompanyData;
};

/**
 * The style page /dev/stil, docs/upgrade-brief.md B1 step 3: the look
 * «Werkstatt im Licht» built once, with the site's real texts (Payload and
 * messages) and the real photographs, before any page of the site changes.
 * From the top: the home page's first screen with the header over the hero
 * photo, the large statement, "Was wir bauen", the dark band of the
 * workshop, the projects, the frame of the 3D scene with its still
 * picture; then the specimen: both font pairs, the type scale, the palette
 * with its contrast, buttons and links, the dimension line, one reveal.
 *
 * A server component; only the switch of the pairs and the reveal run in
 * the browser. Its styles are a CSS module and its fonts load here only,
 * so the pages of the site stay as they are until B2.
 */
export function StilShowcase({
  pair,
  home,
  services,
  company,
}: StilShowcaseProps) {
  const t = useTranslations("DevStil");
  const tHome = useTranslations("HomePage");
  const tNav = useTranslations("Navigation");
  const tHeader = useTranslations("Header");
  const tProcess = useTranslations("Process");
  const tPhotos = useTranslations("Photos");
  const tDemo = useTranslations("Demo");
  const format = useFormatter();
  /** A number as the language writes it: "0,035" in German. */
  const numeral = (value: number, digits = 0) =>
    format.number(value, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits || 3,
    });

  const alt = (photo: Photo) => tPhotos(altKeyOf(photo));
  const em = (chunks: ReactNode) => <em>{chunks}</em>;
  const colorName = (color: StilColor) => t(`colors.${color}`);

  const hero = blockPhoto("homeHero");
  const workshop = blockPhoto("homeProcess");
  const about = blockPhoto("homeAbout");

  const serviceCards = services.flatMap((service) => {
    const photo = photoFor("service", service.visual);
    return photo ? [{ service, photo }] : [];
  });

  /*
   * The projects keep the shape of their photos: the first wide one is the
   * large card, an upright one stands beside it, the next wide one below.
   */
  const projectCards = home.featuredProjects.flatMap((project) => {
    const photo = photoFor("project", project.visual);
    return photo ? [{ project, photo }] : [];
  });
  const uprightAt = projectCards.findIndex(
    ({ photo }) => photo.height > photo.width,
  );
  const beside = projectCards[uprightAt >= 0 ? uprightAt : 1];
  const others = projectCards.filter((card) => card !== beside);
  const placed = [
    { card: others[0], slot: styles.projectA, ratio: styles.ratio32 },
    { card: beside, slot: styles.projectB, ratio: styles.ratio45 },
    { card: others[1], slot: styles.projectC, ratio: styles.ratio32 },
  ].flatMap((entry) => (entry.card ? [{ ...entry, card: entry.card }] : []));

  const lastStep = home.sceneSteps.length;
  const firstProject = projectCards[0]?.project;
  const requestLabel = tHome("requestCta");

  const pairs = FONT_PAIRS.map(({ id, sans, serif }) => ({
    id,
    name: t("pair.name", { id }),
    fonts: t("pair.fonts", { sans, serif }),
  }));

  return (
    <div
      id={ROOT_ID}
      data-pair={pair}
      className={cn(styles.root, fontVariables)}
      style={colorVariables() as CSSProperties}
    >
      {/* ---------- The first screen ---------- */}
      <div className={styles.hero}>
        <StilPhoto
          photo={hero}
          alt={alt(hero)}
          sizes="(min-width: 64rem) 66vw, 100vw"
          className={styles.heroPhoto}
          first
        />
        <div aria-hidden="true" className={styles.heroScrim} />

        <header className={cn(styles.wrap, styles.header)}>
          <Link
            href="/"
            className={styles.brand}
            aria-label={tHeader("homeLabel", { name: company.name })}
          >
            <svg
              viewBox="0 0 30 34"
              aria-hidden="true"
              className={styles.brandMark}
            >
              <rect x="10" y="2" width="10" height="5" rx="1" />
              <rect x="5" y="10" width="20" height="5" rx="1" />
              <rect x="0" y="18" width="30" height="5" rx="1" />
              <rect x="12.5" y="25" width="5" height="9" rx="1" />
            </svg>
            <span>
              <span className={styles.brandNote}>
                {tHeader("logoDescriptor")}
              </span>
              <span className={styles.brandWord}>{company.logoWord}</span>
            </span>
          </Link>
          <nav aria-label={tHeader("menuLabel")} className={styles.nav}>
            {NAV.map(([href, key]) => (
              <Link key={href} href={href} className={styles.navLink}>
                <span>{tNav(key)}</span>
              </Link>
            ))}
          </nav>
          {/* The phone menu itself is B2's; here only its button's look. */}
          <button
            type="button"
            aria-disabled="true"
            className={styles.menuButton}
          >
            {tHeader("menuButton")}
            <span aria-hidden="true" className={styles.menuLines} />
          </button>
        </header>

        <div className={cn(styles.wrap, styles.heroBody)}>
          <h1 className={cn(styles.display, styles.heroTitle)}>
            <Words text={home.hero.title} atLoad />
          </h1>
          <div className={styles.heroAside}>
            <p className={styles.lead}>{home.hero.text}</p>
            <div className={styles.heroActions}>
              <Link
                href="/anfrage"
                className={cn(styles.button, styles.buttonLight)}
              >
                {requestLabel}
                <Arrow />
              </Link>
              <Link href="/karriere" className={styles.textLink}>
                <span>{tHome("jobsCta")}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {home.hero.facts.length > 0 ? (
        <>
          <ul className={cn(styles.wrap, styles.facts)}>
            {home.hero.facts.map((fact) => (
              <li key={fact.id} className={styles.fact}>
                <strong>
                  <em>{fact.highlight}</em>
                </strong>{" "}
                {fact.text}
              </li>
            ))}
          </ul>
          <div className={styles.wrap}>
            <hr className={styles.rule} />
          </div>
        </>
      ) : null}

      <main>
        {/* ---------- The large statement ---------- */}
        <section className={styles.section}>
          <div className={cn(styles.wrap, styles.statementBlock)}>
            <p className={cn(styles.statement, styles.statementText)}>
              {t.rich("statement", { em })}
            </p>
            <div>
              <Link href="/ueber-uns" className={styles.textLink}>
                <span>{tHome("aboutMore")}</span>
                <Arrow />
              </Link>
            </div>
          </div>
        </section>

        {/* ---------- "Was wir bauen" ---------- */}
        <section
          className={styles.sectionTight}
          aria-labelledby="stil-leistungen"
        >
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <h2 id="stil-leistungen" className={styles.h2}>
                {tHome("servicesTitle")}
              </h2>
            </div>
            <ul className={styles.services}>
              {serviceCards.map(({ service, photo }) => (
                <li key={service.id}>
                  <Link
                    href={{
                      pathname: "/leistungen/[slug]",
                      params: { slug: service.slug },
                    }}
                    className={styles.card}
                  >
                    <StilPhoto
                      photo={photo}
                      alt={alt(photo)}
                      sizes="(min-width: 64rem) 25vw, (min-width: 40rem) 50vw, 100vw"
                      className={styles.ratio45}
                    />
                    <div>
                      <h3 className={styles.h3}>
                        <span className={styles.cardTitle}>
                          {service.title}
                        </span>
                      </h3>
                      <p
                        className={cn(
                          styles.small,
                          styles.muted,
                          styles.cardText,
                        )}
                      >
                        {service.summary}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---------- The frame of the 3D scene ---------- */}
        <section className={styles.section} aria-labelledby="stil-szene">
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <div>
                <h2 id="stil-szene" className={styles.h2}>
                  {tHome("sceneTitle")}
                </h2>
                <p
                  className={cn(styles.lead, styles.muted)}
                  style={{ marginTop: "1rem" }}
                >
                  {tHome("sceneIntro")}
                </p>
              </div>
              <div className={styles.sectionHeadEnd}>
                <a href="#stil-projekte" className={styles.textLink}>
                  <span>{tHome("skipAnimation")}</span>
                  <Arrow down />
                </a>
              </div>
            </div>

            <div className={styles.sceneGrid}>
              <div className={styles.sceneStage}>
                <div className={styles.sceneFrame}>
                  <div className={styles.scenePicture}>
                    <WardrobePicture />
                  </div>
                  <Link
                    href="/anfrage"
                    className={cn(styles.button, styles.sceneCta)}
                  >
                    {home.sceneButton}
                    <Arrow />
                  </Link>
                </div>
                <div className={styles.sceneBar}>
                  <span className={styles.label}>
                    {String(lastStep).padStart(2, "0")}
                  </span>
                  <span aria-hidden="true" className={styles.sceneScale}>
                    {home.sceneSteps.map((step) => (
                      <i key={step.id} />
                    ))}
                  </span>
                  <span className={styles.small}>
                    {t("sceneStep", { current: lastStep, total: lastStep })}
                  </span>
                </div>
              </div>

              <ol className={styles.sceneSteps}>
                {home.sceneSteps.map((step, index) => (
                  <li
                    key={step.id}
                    className={styles.sceneStep}
                    aria-current={index + 1 === lastStep ? "step" : undefined}
                  >
                    <span className={styles.stepNumber}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {step.title ? (
                      <span className={styles.label}>{step.title}</span>
                    ) : null}
                    <span className={styles.sceneStepText}>{step.text}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ---------- Projects ---------- */}
        <section
          id="stil-projekte"
          className={styles.sectionTight}
          aria-labelledby="stil-projekte-titel"
        >
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <h2 id="stil-projekte-titel" className={styles.h2}>
                {tHome("projectsTitle")}
              </h2>
              <div className={styles.sectionHeadEnd}>
                <Link href="/referenzen" className={styles.textLink}>
                  <span>{tHome("allProjects")}</span>
                  <Arrow />
                </Link>
              </div>
            </div>
            <div className={styles.projects}>
              {placed.map(({ card, slot, ratio }) => (
                <Link
                  key={card.project.id}
                  href={{
                    pathname: "/referenzen/[slug]",
                    params: { slug: card.project.slug },
                  }}
                  className={cn(styles.card, slot)}
                >
                  <StilPhoto
                    photo={card.photo}
                    alt={alt(card.photo)}
                    sizes="(min-width: 48rem) 58vw, 100vw"
                    className={ratio}
                  />
                  <div>
                    <h3 className={styles.h3}>
                      <span className={styles.cardTitle}>
                        {card.project.title}
                      </span>
                    </h3>
                    <p className={cn(styles.small, styles.projectFacts)}>
                      {tHome("projectMeta", {
                        objectType: card.project.objectType,
                        year: String(card.project.year),
                        duration: card.project.duration,
                      })}
                      <Mass />
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- The dark band of the workshop ---------- */}
        <section
          className={cn(styles.dark, styles.band)}
          aria-labelledby="stil-ablauf"
        >
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <h2 id="stil-ablauf" className={styles.h2}>
                {tProcess("title")}
              </h2>
              <p className={cn(styles.lead, styles.muted)}>
                {tHome("processNote")}
              </p>
            </div>
          </div>
          <StilPhoto
            photo={workshop}
            alt={alt(workshop)}
            sizes="100vw"
            className={styles.bandPhoto}
          />
          <div className={styles.wrap}>
            <ol className={styles.steps}>
              {home.processSteps.map((step, index) => (
                <li key={step.id}>
                  <div className={styles.stepHead}>
                    <span className={styles.stepNumber}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <Mass />
                  </div>
                  <h3 className={styles.h3}>{step.title}</h3>
                  <p className={cn(styles.small, styles.stepText)}>
                    {step.text}
                  </p>
                </li>
              ))}
            </ol>
            <div className={styles.bandFoot}>
              <Link
                href="/anfrage"
                className={cn(styles.button, styles.buttonLight)}
              >
                {requestLabel}
                <Arrow />
              </Link>
              <Link href="/ueber-uns" className={styles.textLink}>
                <span>{tHome("aboutMore")}</span>
                <Arrow />
              </Link>
            </div>
          </div>
        </section>

        {/* ---------- The specimen ---------- */}
        <section className={styles.section} aria-labelledby="stil-muster">
          <div className={styles.wrap}>
            <div className={styles.sectionHead}>
              <h2 id="stil-muster" className={styles.h1}>
                {t("specTitle")}
              </h2>
              <p className={cn(styles.lead, styles.muted)}>{t("specIntro")}</p>
            </div>

            <div className={styles.spec}>
              {/* Both pairs, whatever the switch says. */}
              <div className={styles.specGroup}>
                <h3 className={styles.h3}>{t("groups.pairs")}</h3>
                <div className={styles.pairs}>
                  {pairs.map(({ id, name, fonts }) => (
                    <div
                      key={id}
                      className={cn(
                        styles.pairSample,
                        id === "1" ? styles.pairOne : styles.pairTwo,
                      )}
                    >
                      <p className={styles.specMeta}>
                        <strong>{name}</strong>
                        {fonts}
                      </p>
                      <p className={styles.pairDisplay}>
                        {t.rich("statement", { em })}
                      </p>
                      <p className={styles.body}>{home.hero.text}</p>
                      <p className={cn(styles.lead, styles.muted)}>
                        {GLYPHS}
                        {company.phone ? ` · ${company.phone}` : null}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* The type scale, in the pair of the switch. */}
              <div className={styles.specGroup}>
                <h3 className={styles.h3}>{t("groups.type")}</h3>
                <div className={styles.specRows}>
                  {TYPE_SCALE.map((step) => (
                    <div key={step.name} className={styles.specRow}>
                      <p className={styles.specMeta}>
                        <strong>{t(`type.${step.name}`)}</strong>
                        {t("type.spec", {
                          min: step.size[0],
                          max: step.size[1],
                          weight: step.weight,
                          lineHeight: numeral(step.lineHeight),
                          tracking: numeral(step.tracking),
                        })}
                      </p>
                      <p className={cn(styles[step.name], styles.specSample)}>
                        {
                          {
                            display: home.hero.title,
                            h1: home.about.title,
                            h2: tHome("servicesTitle"),
                            h3: firstProject?.title ?? tHome("projectsTitle"),
                            statement: t.rich("statement", { em }),
                            lead: home.hero.text,
                            body: home.about.paragraphs[0] ?? home.hero.text,
                            small: tHome("processNote"),
                            label: requestLabel,
                          }[step.name]
                        }
                      </p>
                    </div>
                  ))}
                  <div className={styles.specRow}>
                    <p className={styles.specMeta}>
                      <strong>{t("type.italic")}</strong>
                      {t("type.italicSpec")}
                    </p>
                    <p className={cn(styles.h2, styles.specSample)}>
                      {home.hero.facts.map((fact, index) => (
                        <span key={fact.id}>
                          {index > 0 ? " · " : null}
                          <em>{fact.highlight}</em>
                        </span>
                      ))}
                    </p>
                  </div>
                </div>
              </div>

              {/* The palette. */}
              <div className={styles.specGroup}>
                <h3 className={styles.h3}>{t("groups.palette")}</h3>
                <ul className={styles.swatches}>
                  {(Object.keys(STIL_COLORS) as StilColor[]).map((color) => (
                    <li key={color}>
                      <span
                        className={styles.swatchColor}
                        style={{ background: STIL_COLORS[color] }}
                      />
                      <span className={styles.swatchName}>
                        {colorName(color)}
                      </span>
                      <span className={styles.specMeta}>
                        {STIL_COLORS[color]}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Contrast, computed from the same values. */}
              <div className={styles.specGroup}>
                <h3 className={styles.h3}>{t("groups.contrast")}</h3>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">{t("contrast.sample")}</th>
                      <th scope="col">{t("groups.palette")}</th>
                      <th scope="col">{t("contrast.needs")}</th>
                      <th scope="col">{t("contrast.ratio")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CONTRAST_PAIRS.map(({ front, back, needs }) => (
                      <tr key={`${front}-${back}`}>
                        <td>
                          <span
                            className={styles.chip}
                            style={{
                              background: STIL_COLORS[back],
                              color: STIL_COLORS[front],
                              borderColor:
                                needs === 3
                                  ? STIL_COLORS[front]
                                  : STIL_COLORS[back],
                            }}
                          >
                            Aa 123
                          </span>
                        </td>
                        <th scope="row">
                          {t("contrast.pair", {
                            front: colorName(front),
                            back: colorName(back),
                          })}
                        </th>
                        <td className={styles.muted}>
                          {needs === 3
                            ? t("contrast.large")
                            : t("contrast.text")}
                        </td>
                        <td>
                          {t("contrast.value", {
                            ratio: numeral(
                              contrast(STIL_COLORS[front], STIL_COLORS[back]),
                              2,
                            ),
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Buttons and links, with their states pinned. */}
              <div className={styles.specGroup}>
                <h3 className={styles.h3}>{t("groups.buttons")}</h3>
                <div className={styles.states}>
                  <div className={styles.stateRow}>
                    <p className={styles.stateNote}>{t("states.onPaper")}</p>
                    <button type="button" className={styles.button}>
                      {requestLabel}
                      <Arrow />
                    </button>
                    <button
                      type="button"
                      data-pin="hover"
                      className={styles.button}
                    >
                      {t("states.hover")}
                      <Arrow />
                    </button>
                    <button
                      type="button"
                      data-pin="focus"
                      className={styles.button}
                    >
                      {t("states.focus")}
                      <Arrow />
                    </button>
                  </div>
                  <div className={styles.stateRow}>
                    <button
                      type="button"
                      className={cn(styles.button, styles.buttonQuiet)}
                    >
                      {tHome("openJobsCta")}
                    </button>
                    <button
                      type="button"
                      data-pin="hover"
                      className={cn(styles.button, styles.buttonQuiet)}
                    >
                      {t("states.hover")}
                    </button>
                    <Link href="/referenzen" className={styles.textLink}>
                      <span>{tHome("allProjects")}</span>
                      <Arrow />
                    </Link>
                    <Link
                      href="/referenzen"
                      data-pin="hover"
                      className={styles.textLink}
                    >
                      <span>{t("states.hover")}</span>
                      <Arrow />
                    </Link>
                  </div>
                  <div className={styles.stateRow}>
                    <p className={styles.stateNote}>{t("states.inline")}</p>
                    <p className={styles.body}>
                      {home.hero.text}{" "}
                      <Link href="/leistungen" className={styles.inlineLink}>
                        {tNav("services")}
                      </Link>
                    </p>
                  </div>
                  <div
                    className={cn(
                      styles.dark,
                      styles.stateRow,
                      styles.statePanel,
                    )}
                  >
                    <p className={styles.stateNote}>{t("states.onDark")}</p>
                    <button
                      type="button"
                      className={cn(styles.button, styles.buttonLight)}
                    >
                      {requestLabel}
                      <Arrow />
                    </button>
                    <button
                      type="button"
                      data-pin="hover"
                      className={cn(styles.button, styles.buttonLight)}
                    >
                      {t("states.hover")}
                      <Arrow />
                    </button>
                    <button
                      type="button"
                      data-pin="focus"
                      className={cn(styles.button, styles.buttonLight)}
                    >
                      {t("states.focus")}
                      <Arrow />
                    </button>
                    <Link href="/karriere" className={styles.textLink}>
                      <span>{tHome("jobsCta")}</span>
                      <Arrow />
                    </Link>
                    <Link
                      href="/karriere"
                      data-pin="hover"
                      className={styles.textLink}
                    >
                      <span>{t("states.hover")}</span>
                      <Arrow />
                    </Link>
                  </div>
                </div>
              </div>

              {/* The dimension line. */}
              <div className={styles.specGroup}>
                <h3 className={styles.h3}>{t("groups.mass")}</h3>
                <div className={styles.massExamples}>
                  <Mass />
                  <div className={styles.massRow}>
                    <span className={cn(styles.stepNumber, styles.muted)}>
                      01
                    </span>
                    <Mass />
                  </div>
                  {firstProject ? (
                    <div>
                      <p className={styles.h3}>{firstProject.title}</p>
                      <p className={cn(styles.small, styles.projectFacts)}>
                        {tHome("projectMeta", {
                          objectType: firstProject.objectType,
                          year: String(firstProject.year),
                          duration: firstProject.duration,
                        })}
                        <Mass />
                      </p>
                    </div>
                  ) : null}
                  <div className={styles.massLabeled}>
                    <Mass />
                    <span className={styles.small}>{tHome("processNote")}</span>
                    <Mass />
                  </div>
                </div>
              </div>

              {/* One reveal: a heading by lines, a photo that opens. */}
              <div className={styles.specGroup}>
                <h3 className={styles.h3}>{t("groups.reveal")}</h3>
                <Reveal
                  className={styles.revealDemo}
                  replayLabel={t("reveal.replay")}
                >
                  <div className={styles.revealText}>
                    <p className={styles.h2}>
                      <Words text={home.about.title} />
                    </p>
                    {home.about.paragraphs.slice(0, 1).map((paragraph) => (
                      <p
                        key={paragraph}
                        className={cn(styles.body, styles.follows)}
                      >
                        {paragraph}
                      </p>
                    ))}
                    <Link
                      href="/ueber-uns"
                      className={cn(styles.textLink, styles.follows)}
                      style={{ "--i": 1 } as CSSProperties}
                    >
                      <span>{tHome("aboutMore")}</span>
                      <Arrow />
                    </Link>
                  </div>
                  <StilPhoto
                    photo={about}
                    alt={alt(about)}
                    sizes="(min-width: 56rem) 50vw, 100vw"
                    className={cn(styles.ratio43, styles.opens)}
                  />
                </Reveal>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className={cn(styles.wrap, styles.foot)}>
        <p className={styles.small}>{tDemo("notice")}</p>
      </footer>

      <PairSwitch
        initial={pair}
        rootId={ROOT_ID}
        label={t("pair.label")}
        pairs={pairs}
      />
    </div>
  );
}
