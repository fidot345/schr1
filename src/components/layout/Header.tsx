import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/ui/Logo";
import type { Href, SlugTranslations } from "@/i18n/locale-switch-href";
import { Link } from "@/i18n/navigation";
import type { OpeningHoursRow } from "@/lib/content";
import { telHref } from "@/lib/phone";
import { HeaderBar } from "./HeaderBar";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { MobileMenu } from "./MobileMenu";
import { NavLink } from "./NavLink";
import { MAIN_NAVIGATION } from "./navigation";

type HeaderProps = {
  /** The company's name for the logo link's label: "Schreinerei Tannrieder". */
  companyName: string;
  /** The logo word from SiteSettings: "Tannrieder". */
  brandName: string;
  /** The phone number from SiteSettings, for the open phone menu. */
  phone?: string | null;
  /** The opening hours from SiteSettings, for the open phone menu. */
  openingHours?: OpeningHoursRow[];
  /** Passed on to the language switcher, see LocaleSwitcher. */
  alternateHref?: Href;
  /** Passed on to the language switcher, see LocaleSwitcher. */
  translatedSlugs?: SlugTranslations;
};

/**
 * The site header.
 *
 * From xl: the full logo, the menu of five items, DE | EN and the request
 * button in one row, 77px with the line. Below xl: the compact logo and the
 * "Menü" button, 64px; the menu opens over the whole screen (MobileMenu).
 * Both menus mark the page the visitor is on (NavLink). Under the request
 * button the open phone menu has the phone number and the opening hours:
 * the bar with "Anrufen" lies under it, and the screen had room to spare
 * (docs/design-audit.md, G10).
 *
 * Sticky, on paper with a Linie line underneath; over the dark first
 * screen of the home page it is clear with paper text until the visitor
 * scrolls (HeaderBar, which also gives everything inside its colours
 * through --bar-*). Sticky works only inside the parent, so the header must
 * be a direct child of <body>; the vacation banner goes before it as a
 * sibling. Its height comes from --header-height in globals.css, which the
 * scroll margins use as well.
 */
export function Header({
  companyName,
  brandName,
  phone,
  openingHours = [],
  alternateHref,
  translatedSlugs,
}: HeaderProps) {
  const t = useTranslations("Header");
  const tFooter = useTranslations("Footer");
  const tel = phone ? telHref(phone) : null;
  const tNavigation = useTranslations("Navigation");
  const tLocaleSwitcher = useTranslations("LocaleSwitcher");

  // May get narrower than its word: a long logo word (or the company name,
  // while SiteSettings has no logo word) wraps instead of pushing "Menü"
  // past the edge of a phone.
  const homeLink = (
    <Link
      href="/"
      aria-label={t("homeLabel", { name: companyName })}
      className="flex min-w-0 items-center text-(--bar-ink) no-underline hover:text-(--bar-ink)"
    >
      <Logo
        variant="full"
        name={brandName}
        descriptor={t("logoDescriptor")}
        className="max-xl:hidden"
      />
      <Logo variant="compact" name={brandName} className="xl:hidden" />
    </Link>
  );

  return (
    <HeaderBar>
      <Container className="flex w-full items-center justify-between gap-8 max-md:pr-4">
        {homeLink}

        <nav aria-label={t("menuLabel")} className="ml-auto hidden xl:block">
          <ul className="flex gap-9 text-label">
            {MAIN_NAVIGATION.map((item) => (
              <li key={item.href}>
                <NavLink
                  href={item.href}
                  className="inline-flex min-h-11 items-center"
                >
                  {tNavigation(item.label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-6 xl:flex">
          <LocaleSwitcher
            alternateHref={alternateHref}
            translatedSlugs={translatedSlugs}
          />
          <ButtonLink href="/anfrage" size="header" variant="bar">
            {t("cta")}
          </ButtonLink>
        </div>

        <MobileMenu home={homeLink}>
          <nav aria-label={t("menuLabel")}>
            <ul className="divide-y divide-linie border-b border-linie">
              {MAIN_NAVIGATION.map((item) => (
                <li key={item.href}>
                  <NavLink href={item.href} className="block py-5 text-h2">
                    {tNavigation(item.label)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <LocaleSwitcher
            alternateHref={alternateHref}
            translatedSlugs={translatedSlugs}
            label={tLocaleSwitcher("menuLabel")}
            className="mt-8"
          />
          <ButtonLink href="/anfrage" fullWidth arrow className="mt-6">
            {t("cta")}
          </ButtonLink>
          {tel || openingHours.length > 0 ? (
            <div className="mt-10 text-small text-schiefer">
              {tel ? (
                <a
                  href={tel}
                  className="inline-block font-display text-tel text-graphit no-underline"
                >
                  {phone}
                </a>
              ) : null}
              {openingHours.length > 0 ? (
                <ul
                  aria-label={tFooter("hoursHeading")}
                  className="mt-2 leading-[1.8]"
                >
                  {openingHours.map((row) => (
                    <li key={row.id}>
                      {tFooter("hours", { days: row.days, hours: row.hours })}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </MobileMenu>
      </Container>
    </HeaderBar>
  );
}
