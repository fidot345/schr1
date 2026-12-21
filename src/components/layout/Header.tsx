import { useTranslations } from "next-intl";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Logo } from "@/components/ui/Logo";
import type { Href, SlugTranslations } from "@/i18n/locale-switch-href";
import { Link } from "@/i18n/navigation";
import type { CompanyData } from "@/lib/content";
import { telHref } from "@/lib/phone";
import { addressLines } from "@/lib/text";
import { HeaderBar } from "./HeaderBar";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { NavLink } from "./NavLink";
import { MAIN_NAVIGATION } from "./navigation";
import { SiteMenu } from "./SiteMenu";

type HeaderProps = {
  /** The company from SiteSettings: the logo, and the phone and the address of the menu. */
  company: CompanyData;
  /** Passed on to the language switcher, see LocaleSwitcher. */
  alternateHref?: Href;
  /** Passed on to the language switcher, see LocaleSwitcher. */
  translatedSlugs?: SlugTranslations;
};

/**
 * The site header (decision 15, session 79): at every width the logo, the
 * request button and "Menü", which opens the menu over the whole window
 * (SiteMenu). The menu has the pages in the large type, the language, the
 * request button and a line with the phone and the address; the page the
 * visitor is on keeps its line (NavLink).
 *
 * Sticky, on paper with a Linie line underneath; over the dark first
 * screen of the home page it is clear with paper text until the visitor
 * scrolls (HeaderBar, which also gives everything inside its colours
 * through --bar-*). Sticky works only inside the parent, so the header must
 * be a direct child of <body>; the vacation banner goes before it as a
 * sibling. Its height comes from --header-height in globals.css, which the
 * scroll margins use as well. On a phone the request button says it
 * shorter ("Anfrage", as the phone bar does): the logo, the button and
 * "Menü" share 360 px. There the gaps are 12 px and the button's sides 16
 * px (session 81): with 16 and 22 px the logo kept 86 px and «Tannrieder»
 * broke into «Tannried / er» on a phone of 360 px; now the word has 106 px
 * and stands in one line, the company name in two.
 */
export function Header({
  company,
  alternateHref,
  translatedSlugs,
}: HeaderProps) {
  const t = useTranslations("Header");
  const tNavigation = useTranslations("Navigation");
  const tLocaleSwitcher = useTranslations("LocaleSwitcher");
  const tel = company.phone ? telHref(company.phone) : null;
  const address = addressLines(company);

  // May get narrower than its word: a long logo word (or the company name,
  // while SiteSettings has no logo word) wraps instead of pushing "Menü"
  // past the edge of a phone.
  const homeLink = (
    <Link
      href="/"
      aria-label={t("homeLabel", { name: company.name })}
      className="flex min-w-0 items-center text-(--bar-ink) no-underline hover:text-(--bar-ink)"
    >
      <Logo
        variant="full"
        name={company.logoWord}
        descriptor={t("logoDescriptor")}
        className="max-xl:hidden"
      />
      <Logo variant="compact" name={company.logoWord} className="xl:hidden" />
    </Link>
  );

  return (
    <HeaderBar>
      <Container className="flex w-full items-center justify-between gap-3 max-md:pr-4 sm:gap-8">
        {homeLink}

        <div className="ml-auto flex items-center gap-3 sm:gap-8">
          <ButtonLink
            href="/anfrage"
            size="header"
            variant="bar"
            className="max-sm:px-4"
          >
            <span className="sm:hidden">{t("ctaShort")}</span>
            <span className="max-sm:hidden">{t("cta")}</span>
          </ButtonLink>

          <SiteMenu home={homeLink}>
            <Container className="grid gap-x-gap gap-y-12 pt-8 pb-10 md:pt-12 lg:grid-cols-12 lg:pt-14">
              <nav aria-label={t("menuLabel")} className="lg:col-span-8">
                <ul className="grid gap-1 md:gap-2">
                  {MAIN_NAVIGATION.map((item) => (
                    <li key={item.href}>
                      <NavLink
                        href={item.href}
                        className="inline-block py-1 text-h1"
                      >
                        {tNavigation(item.label)}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className="grid content-start justify-items-start gap-8 lg:col-span-4 lg:pt-4">
                <ButtonLink href="/anfrage" variant="bar" arrow>
                  {t("cta")}
                </ButtonLink>
                <LocaleSwitcher
                  alternateHref={alternateHref}
                  translatedSlugs={translatedSlugs}
                  label={tLocaleSwitcher("menuLabel")}
                />
              </div>
            </Container>
            {tel || address.length > 0 ? (
              <Container className="border-t border-linie-gruen py-6">
                <p className="flex flex-wrap gap-x-8 gap-y-2 text-small text-salbei">
                  {tel ? (
                    <a
                      href={tel}
                      className="text-papier underline decoration-salbei hover:decoration-current"
                    >
                      {company.phone}
                    </a>
                  ) : null}
                  {address.length > 0 ? (
                    <span>{address.join(", ")}</span>
                  ) : null}
                </p>
              </Container>
            ) : null}
          </SiteMenu>
        </div>
      </Container>
    </HeaderBar>
  );
}
