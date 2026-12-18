import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { CallBox } from "@/components/form/CallBox";
import { ConceptNote } from "@/components/form/ConceptNote";
import { ErrorSummary } from "@/components/form/ErrorSummary";
import { Field } from "@/components/form/Field";
import { FormCard } from "@/components/form/FormCard";
import { NextSteps } from "@/components/form/NextSteps";
import { RadioCards } from "@/components/form/RadioCards";
import { Stepper } from "@/components/form/Stepper";
import { Textarea } from "@/components/form/Textarea";
import { TextInput } from "@/components/form/TextInput";
import { Button, ButtonLink } from "@/components/ui/Button";
import { CodeVisual } from "@/components/ui/CodeVisual";
import { Container } from "@/components/ui/Container";
import {
  ArrowRightIcon,
  CloseIcon,
  ErrorIcon,
  MenuIcon,
  PhoneIcon,
} from "@/components/ui/icons";
import { Logo } from "@/components/ui/Logo";
import { Mass } from "@/components/ui/Mass";
import { Photo } from "@/components/ui/Photo";
import { Section } from "@/components/ui/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StepNumber } from "@/components/ui/StepNumber";
import { TextLink } from "@/components/ui/TextLink";
import { TiltVisual } from "@/components/ui/TiltVisual";
import type { SiteContent } from "@/lib/content";
import { photoOf } from "@/lib/photos";
import { VISUAL_MOTIFS } from "@/lib/visuals";

type ColorSwatch = {
  name: string;
  hex: string;
  /** The whole class, so Tailwind finds it in the source. */
  swatchClass: string;
};

/**
 * The palette of the look «Werkstatt im Licht» (docs/upgrade-brief.md,
 * Fedor's decision 11). tests/unit/tokens.test.ts keeps the hex in step
 * with globals.css.
 */
const COLORS: readonly ColorSwatch[] = [
  { name: "Papier", hex: "#F6F4EF", swatchClass: "bg-papier" },
  { name: "Weiß", hex: "#FFFFFF", swatchClass: "bg-weiss" },
  { name: "Graphit", hex: "#1C1A17", swatchClass: "bg-graphit" },
  { name: "Schiefer", hex: "#5E574F", swatchClass: "bg-schiefer" },
  { name: "Linie", hex: "#E2DDD4", swatchClass: "bg-linie" },
  { name: "Feldrand", hex: "#8F877C", swatchClass: "bg-feldrand" },
  { name: "Nacht", hex: "#171411", swatchClass: "bg-nacht" },
  { name: "Stein", hex: "#A89F94", swatchClass: "bg-stein" },
  { name: "Linie Nacht", hex: "#3A342E", swatchClass: "bg-linie-nacht" },
  {
    name: "Feldrand Nacht",
    hex: "#6E655B",
    swatchClass: "bg-feldrand-nacht",
  },
  { name: "Tannengrün", hex: "#1F4537", swatchClass: "bg-tannengruen" },
  {
    name: "Tannengrün dunkel",
    hex: "#15332A",
    swatchClass: "bg-tannengruen-dunkel",
  },
  { name: "Moos", hex: "#ECE8DF", swatchClass: "bg-moos" },
  { name: "Fehler", hex: "#B42318", swatchClass: "bg-fehler" },
  { name: "Holz hell", hex: "#D2BB92", swatchClass: "bg-holz-hell" },
  { name: "Holz", hex: "#B98D60", swatchClass: "bg-holz" },
  { name: "Holz dunkel", hex: "#7C5A40", swatchClass: "bg-holz-dunkel" },
  { name: "Werkstatt", hex: "#8E8378", swatchClass: "bg-werkstatt" },
];

/** A third of the page from the tablet up, the whole width on a phone. */
const PHOTO_SIZES = "(min-width: 48rem) 33vw, 100vw";

/** The frames the pages give their pictures drawn in code (CodeVisual). */
const VISUAL_FRAMES = [
  { key: "card", className: "aspect-4/3" },
  { key: "intro", className: "aspect-3/2" },
  { key: "small", className: "h-52.5" },
] as const;

type TextStep = {
  token: string;
  font: string;
  /** Size, line height and weight as in the @theme of globals.css. */
  spec: string;
  className: string;
};

const ALBERT = "Albert Sans";

/**
 * The scale of text, all 14 steps: the size on a phone and on a large
 * monitor (it grows with the window between them), line height, weight.
 */
const TEXT_SCALE: readonly TextStep[] = [
  {
    token: "display",
    font: ALBERT,
    spec: "46–120px · 1 · 300",
    className: "text-display",
  },
  {
    token: "h1",
    font: ALBERT,
    spec: "40–80px · 1.05 · 300",
    className: "text-h1",
  },
  {
    token: "h2",
    font: ALBERT,
    spec: "32–56px · 1.1 · 300",
    className: "text-h2",
  },
  {
    token: "h3",
    font: ALBERT,
    spec: "22–28px · 1.25 · 400",
    className: "text-h3",
  },
  {
    token: "h4",
    font: ALBERT,
    spec: "20px · 1.3 · 400",
    className: "text-h4",
  },
  {
    token: "statement",
    font: ALBERT,
    spec: "28–60px · 1.2 · 300",
    className: "text-statement",
  },
  {
    token: "tel-lg",
    font: ALBERT,
    spec: "34–48px · 1.1 · 300",
    className: "text-tel-lg",
  },
  {
    token: "tel",
    font: ALBERT,
    spec: "32px · 1.15 · 300",
    className: "text-tel",
  },
  {
    token: "lead",
    font: ALBERT,
    spec: "19–22px · 1.5 · 400",
    className: "text-lead",
  },
  {
    token: "body",
    font: ALBERT,
    spec: "17–18px · 1.6 · 400",
    className: "text-body",
  },
  {
    token: "ui",
    font: ALBERT,
    spec: "16px · 1.5 · 400",
    className: "text-ui",
  },
  {
    token: "small",
    font: ALBERT,
    spec: "15px · 1.5 · 400",
    className: "text-small",
  },
  {
    token: "xs",
    font: ALBERT,
    spec: "14px · 1.5 · 400",
    className: "text-xs",
  },
  {
    token: "label",
    font: ALBERT,
    spec: "15px · 1.3 · 500",
    className: "text-label",
  },
];

type Pin = "hover" | "focus";

/** normal, hover, focus: the three states every interactive component shows. */
const STATES: readonly (Pin | undefined)[] = [undefined, "hover", "focus"];

/**
 * data-pin pins a state on an element (globals.css), so the page shows hover
 * and focus without a mouse or the keyboard.
 */
const pinned = (pin: Pin | undefined) => (pin ? { "data-pin": pin } : {});

type StatesRowProps = {
  label: string;
  children: (pin: Pin | undefined) => ReactNode;
};

/** One component in its three states, side by side. */
function StatesRow({ label, children }: StatesRowProps) {
  const t = useTranslations("DevUi.states");

  return (
    <div className="border-t border-linie py-6">
      <p className="text-label">{label}</p>
      <div className="mt-4 grid gap-6 sm:grid-cols-3">
        {STATES.map((pin) => (
          <div key={pin ?? "normal"}>
            <p className="text-xs text-schiefer">{t(pin ?? "normal")}</p>
            <div className="mt-2">{children(pin)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

const STEP_STATES = ["active", "default", "muted"] as const;
const STEP_SIZES = [32, 44] as const;

/**
 * The overview of the design tokens and the components: the palette, the type
 * scale, the logo, buttons, links, step numbers, icons, the photographs in
 * their frames, the pictures drawn in code that the inner pages keep until
 * B3, the sections and the form with its error shown.
 */
type DevUiShowcaseProps = Pick<SiteContent, "company" | "openingHours">;

export function DevUiShowcase({ company, openingHours }: DevUiShowcaseProps) {
  const t = useTranslations("DevUi");
  const common = useTranslations();

  return (
    <main id="main">
      <Container className="py-16">
        <h1>{t("title")}</h1>

        <section aria-labelledby="dev-colors" className="mt-16">
          <h2 id="dev-colors">{t("groups.colors")}</h2>
          <ul className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-5">
            {COLORS.map((color) => (
              <li key={color.name}>
                <div
                  className={`h-20 rounded border border-linie ${color.swatchClass}`}
                />
                <p className="mt-3 text-label">{color.name}</p>
                <p className="text-small text-schiefer">{color.hex}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="dev-type-scale" className="mt-16">
          <h2 id="dev-type-scale">{t("groups.typeScale")}</h2>
          <ul className="mt-8">
            {TEXT_SCALE.map((step) => (
              <li key={step.token} className="border-t border-linie py-6">
                <p className="text-xs text-schiefer">
                  {step.token} · {step.font} · {step.spec}
                </p>
                <p className={`mt-2 ${step.className}`}>{t("sample")}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="dev-logo" className="mt-16">
          <h2 id="dev-logo">{t("groups.logo")}</h2>
          <ul className="mt-8 grid gap-8 md:grid-cols-3">
            <li>
              <p className="text-xs text-schiefer">{t("logo.full")}</p>
              <div className="mt-3 rounded border border-linie p-6">
                <div id="dev-logo-full" className="flex w-fit">
                  <Logo
                    variant="full"
                    name={t("logo.name")}
                    descriptor={t("logo.descriptor")}
                  />
                </div>
              </div>
            </li>
            <li>
              <p className="text-xs text-schiefer">{t("logo.compact")}</p>
              <div className="mt-3 rounded border border-linie p-6">
                <div id="dev-logo-compact" className="flex w-fit">
                  <Logo variant="compact" name={t("logo.name")} />
                </div>
              </div>
            </li>
            <li>
              <p className="text-xs text-schiefer">{t("logo.light")}</p>
              <div className="mt-3 bg-nacht p-6">
                <div id="dev-logo-light" className="flex w-fit">
                  <Logo variant="light" name={t("logo.name")} />
                </div>
              </div>
            </li>
          </ul>
        </section>

        <section aria-labelledby="dev-buttons" className="mt-16">
          <h2 id="dev-buttons">{t("groups.buttons")}</h2>
          <p className="mt-4 max-w-[36em] text-schiefer">{t("statesNote")}</p>
          <div className="mt-8">
            <StatesRow label={t("buttons.primary")}>
              {(pin) => (
                <Button {...pinned(pin)}>{common("Header.cta")}</Button>
              )}
            </StatesRow>
            <StatesRow label={t("buttons.secondary")}>
              {(pin) => (
                <ButtonLink href="#" variant="secondary" {...pinned(pin)}>
                  {common("HomePage.jobsCta")}
                </ButtonLink>
              )}
            </StatesRow>
            <StatesRow label={t("buttons.arrow")}>
              {(pin) => (
                <ButtonLink href="#" arrow {...pinned(pin)}>
                  {common("Header.cta")}
                </ButtonLink>
              )}
            </StatesRow>
            <StatesRow label={t("buttons.light")}>
              {(pin) => (
                <div className="focus-ring-light bg-nacht p-4">
                  <ButtonLink href="#" variant="light" arrow {...pinned(pin)}>
                    {common("HomePage.jobsCta")}
                  </ButtonLink>
                </div>
              )}
            </StatesRow>
            <StatesRow label={t("buttons.text")}>
              {(pin) => (
                <Button variant="text" {...pinned(pin)}>
                  {t("buttons.textLabel")}
                </Button>
              )}
            </StatesRow>
            <StatesRow label={t("buttons.header")}>
              {(pin) => (
                <div className="bar-solid">
                  <ButtonLink
                    href="#"
                    size="header"
                    variant="bar"
                    {...pinned(pin)}
                  >
                    {common("Header.cta")}
                  </ButtonLink>
                </div>
              )}
            </StatesRow>
            <StatesRow label={t("buttons.headerOver")}>
              {(pin) => (
                <div className="bar-over focus-ring-light bg-nacht p-4">
                  <ButtonLink
                    href="#"
                    size="header"
                    variant="bar"
                    {...pinned(pin)}
                  >
                    {common("Header.cta")}
                  </ButtonLink>
                </div>
              )}
            </StatesRow>
            <StatesRow label={t("buttons.menu")}>
              {(pin) => (
                <div className="bar-solid">
                  <Button
                    variant="menu"
                    icon={<MenuIcon />}
                    aria-expanded="false"
                    {...pinned(pin)}
                  >
                    {common("Header.menuButton")}
                  </Button>
                </div>
              )}
            </StatesRow>
            <StatesRow label={t("buttons.withIcon")}>
              {(pin) => (
                <ButtonLink
                  href="tel:+498999998412"
                  variant="secondary"
                  icon={<PhoneIcon />}
                  {...pinned(pin)}
                >
                  {common("MobileActionBar.call")}
                </ButtonLink>
              )}
            </StatesRow>
            <StatesRow label={t("buttons.fullWidth")}>
              {(pin) => (
                <ButtonLink href="#" fullWidth {...pinned(pin)}>
                  {common("Header.cta")}
                </ButtonLink>
              )}
            </StatesRow>
          </div>
        </section>

        <section aria-labelledby="dev-links" className="mt-16">
          <h2 id="dev-links">{t("groups.links")}</h2>
          <div className="mt-8">
            {(["strong", "plain", "muted"] as const).map((tone) => (
              <StatesRow key={tone} label={t(`links.${tone}`)}>
                {(pin) => (
                  <TextLink href="#" tone={tone} {...pinned(pin)}>
                    {common("HomePage.aboutMore")}
                  </TextLink>
                )}
              </StatesRow>
            ))}
            <StatesRow label={t("links.arrow")}>
              {(pin) => (
                <TextLink href="#" arrow {...pinned(pin)}>
                  {common("HomePage.allProjects")}
                </TextLink>
              )}
            </StatesRow>
          </div>
        </section>

        <section aria-labelledby="dev-steps" className="mt-16">
          <h2 id="dev-steps">{t("groups.steps")}</h2>
          <ul className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3">
            {STEP_SIZES.flatMap((size) =>
              STEP_STATES.map((state) => (
                <li
                  key={`${size}-${state}`}
                  className="flex items-center gap-4 border-t border-linie pt-4"
                >
                  <StepNumber value={3} size={size} state={state} />
                  <span className="text-small text-schiefer">
                    {t(`steps.${state}`)}, {t("steps.size", { size })}
                  </span>
                </li>
              )),
            )}
          </ul>
        </section>

        <section aria-labelledby="dev-icons" className="mt-16">
          <h2 id="dev-icons">{t("groups.icons")}</h2>
          <ul className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-5">
            <li className="flex items-center gap-3">
              <PhoneIcon />
              <span className="text-small">{t("icons.phone")}</span>
            </li>
            <li className="flex items-center gap-3">
              <MenuIcon />
              <span className="text-small">{t("icons.menu")}</span>
            </li>
            <li className="flex items-center gap-3">
              <CloseIcon />
              <span className="text-small">{t("icons.close")}</span>
            </li>
            <li className="flex items-center gap-3">
              <ArrowRightIcon size={22} className="text-tannengruen" />
              <span className="text-small">{t("icons.arrowRight")}</span>
            </li>
            <li className="flex items-center gap-3">
              <ErrorIcon className="text-fehler" />
              <span className="text-small">{t("icons.error")}</span>
            </li>
          </ul>
        </section>

        <section aria-labelledby="dev-photos" className="mt-16">
          <h2 id="dev-photos">{t("groups.photos")}</h2>
          <p className="mt-4 max-w-[36em] text-schiefer">{t("photos.note")}</p>
          <ul className="mt-8 grid items-start gap-gap md:grid-cols-3">
            <li>
              <p className="text-xs text-schiefer">{t("photos.wide")}</p>
              <Photo
                photo={photoOf(9)}
                sizes={PHOTO_SIZES}
                className="mt-2 aspect-3/2"
                opens
              />
            </li>
            <li>
              <p className="text-xs text-schiefer">{t("photos.upright")}</p>
              <Photo
                photo={photoOf(11)}
                sizes={PHOTO_SIZES}
                className="mt-2 aspect-4/5"
                opens
              />
            </li>
            <li className="bg-nacht p-4 text-stein">
              <p className="text-xs">{t("photos.dark")}</p>
              <Photo
                photo={photoOf(18)}
                sizes={PHOTO_SIZES}
                className="mt-2 aspect-3/2"
                opens
                dark
              />
            </li>
          </ul>
          <p className="mt-10 text-xs text-schiefer">{t("photos.mass")}</p>
          <p className="mt-2 flex max-w-105 items-center gap-4 text-small text-schiefer">
            {t("photos.massSample")}
            <Mass className="flex-1" />
          </p>
        </section>

        <section aria-labelledby="dev-visuals" className="mt-16">
          <h2 id="dev-visuals">{t("groups.visuals")}</h2>
          <p className="mt-4 max-w-[36em] text-schiefer">{t("visuals.note")}</p>
          <ul className="mt-8">
            {VISUAL_MOTIFS.map((motif) => (
              <li key={motif} className="border-t border-linie py-6">
                <p className="text-label">{motif}</p>
                <p className="text-small text-schiefer">
                  {common(`Visuals.${motif}`)}
                </p>
                <div className="mt-4 grid items-start gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {VISUAL_FRAMES.map((frame, index) => (
                    <div key={frame.key}>
                      <p className="text-xs text-schiefer">
                        {t(`visuals.frames.${frame.key}`)}
                      </p>
                      {index === 0 ? (
                        <TiltVisual
                          motif={motif}
                          frameClassName={`mt-2 ${frame.className}`}
                        />
                      ) : (
                        <CodeVisual
                          motif={motif}
                          frameClassName={`mt-2 ${frame.className}`}
                          decorative
                        />
                      )}
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="dev-sections" className="mt-16">
          <h2 id="dev-sections">{t("groups.sections")}</h2>
        </section>
      </Container>

      <Section labelledBy="dev-section-default">
        <Container>
          <p className="text-xs text-schiefer">{t("sections.default")}</p>
          <SectionHeading
            id="dev-section-default"
            className="mt-4"
            title={common("HomePage.servicesTitle")}
            intro={t("sections.intro")}
            link={{ href: "#", label: common("HomePage.allProjects") }}
          />
        </Container>
      </Section>

      <Section variant="dark" labelledBy="dev-section-dark">
        <Container>
          <p className="text-xs text-stein">{t("sections.dark")}</p>
          <SectionHeading
            id="dev-section-dark"
            className="mt-4"
            title={common("Process.title")}
            intro={t("sections.intro")}
            link={{ href: "#", label: common("HomePage.aboutMore") }}
            dark
            reveal
          />
        </Container>
      </Section>

      <Section variant="moos" labelledBy="dev-section-moos">
        <Container>
          <p className="text-xs text-schiefer">{t("sections.moos")}</p>
          <SectionHeading
            id="dev-section-moos"
            className="mt-4"
            title={common("Process.title")}
          />
        </Container>
      </Section>

      <Section variant="line" labelledBy="dev-section-line">
        <Container>
          <p className="text-xs text-schiefer">{t("sections.line")}</p>
          <SectionHeading
            id="dev-section-line"
            className="mt-4"
            title={common("HomePage.contactTitle")}
          />
        </Container>
      </Section>

      <Container className="py-16">
        <section aria-labelledby="dev-form">
          <h2 id="dev-form">{t("groups.form")}</h2>
          <div
            id="dev-form-sample"
            className="mt-8 flex flex-wrap items-start gap-14"
          >
            <div className="min-w-0 flex-[7_1_560px]">
              <Stepper
                current={1}
                steps={[
                  t("form.steps.what"),
                  t("form.steps.where"),
                  t("form.steps.contact"),
                ]}
              />
              <FormCard className="mt-8" noValidate>
                <ErrorSummary
                  errors={[
                    {
                      fieldId: "beschreibung",
                      message: t("form.description.summary"),
                    },
                  ]}
                />
                <RadioCards
                  className="mt-8"
                  name="typ"
                  legend={t("form.typeLegend")}
                  defaultValue="kueche"
                  options={[
                    { value: "kueche", label: t("form.types.kitchen") },
                    { value: "schrank", label: t("form.types.wardrobe") },
                    { value: "tueren", label: t("form.types.doors") },
                    { value: "ausbau", label: t("form.types.fitout") },
                    { value: "anderes", label: t("form.types.other") },
                  ]}
                />
                <Field
                  id="beschreibung"
                  className="mt-8"
                  label={t("form.description.label")}
                  hint={t("form.description.hint")}
                  error={t("form.description.error")}
                >
                  {(control) => <Textarea name="beschreibung" {...control} />}
                </Field>
                <Field
                  id="masse"
                  className="mt-7"
                  label={t("form.size.label")}
                  optional
                  hint={t("form.size.hint")}
                >
                  {(control) => (
                    <TextInput
                      name="masse"
                      className="max-w-105"
                      {...control}
                    />
                  )}
                </Field>
                <div className="mt-9 flex flex-wrap items-center gap-4">
                  <Button>{t("form.next")}</Button>
                </div>
                <p className="mt-6 text-xs text-schiefer">
                  {t.rich("form.privacy", {
                    link: (chunks) => (
                      <TextLink href="#" tone="plain">
                        {chunks}
                      </TextLink>
                    ),
                  })}
                </p>
              </FormCard>
              <ConceptNote className="mt-4" />
            </div>
            <aside
              aria-labelledby="dev-form-next"
              className="min-w-0 flex-[4_1_300px]"
            >
              <NextSteps
                headingId="dev-form-next"
                steps={[
                  t("form.nextSteps.first"),
                  t("form.nextSteps.second"),
                  t("form.nextSteps.third"),
                ]}
              />
              <CallBox
                className="mt-9"
                phone={company.phone}
                openingHours={openingHours}
              />
            </aside>
          </div>
        </section>
      </Container>
    </main>
  );
}
