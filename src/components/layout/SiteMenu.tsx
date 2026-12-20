"use client";

/*
 * Client component for what the browser does not do by itself: closing the
 * menu after one of its links and on a change of page, keeping the focus
 * inside and the page still while it is open, and saying on "Menü" whether
 * it is open. Opening and closing are the browser's own: the menu is a
 * native popover, so "Menü" opens it and Esc closes it without a line of
 * JavaScript.
 */

import { useTranslations } from "next-intl";
import {
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { CloseIcon, MenuIcon } from "@/components/ui/icons";
import { usePathname } from "@/i18n/navigation";

/** The one menu of a page: "Menü" names it (popovertarget). */
export const MENU_ID = "menu";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const focusablesIn = (root: HTMLElement): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) => element.getClientRects().length > 0,
  );

const isOpen = (menu: HTMLElement) => menu.matches(":popover-open");

type SiteMenuProps = {
  /** The logo as a link to the home page: the left side of its top row. */
  home: ReactNode;
  /** The menu itself: the pages, the request, the language, the contact. */
  children: ReactNode;
};

/**
 * The menu of the site at every width (decision 15, session 79; until then
 * a dialog on a phone and a row of links in the header of a computer): the
 * "Menü" button of the header opens it over the whole window, on
 * Tannengrün with text in the colour of paper (bar-green). Its top row is
 * the header's row: the logo, and "Schließen" in the place of "Menü".
 *
 * A native popover (popover="auto"): the browser opens it from the button
 * (popovertarget), lays it over everything (the top layer) and closes it
 * with Esc; without JavaScript all of that works and the links lead to
 * their pages. With JavaScript, while it is open: Tab and Shift+Tab stay
 * inside it, the page behind it does not scroll, the focus starts on
 * "Schließen" and goes back to "Menü" when it closes (the browser's own),
 * and "Menü" says aria-expanded (without JavaScript the browser says it
 * for the popover by itself). A link of the menu closes it, and so does a
 * change of page (the back button). It comes and goes in 200 ms of
 * opacity (globals.css, .site-menu), at once with reduced motion.
 */
export function SiteMenu({ home, children }: SiteMenuProps) {
  const t = useTranslations("Header");
  const menuRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Unknown on the server: the browser tells it for the popover by itself.
  const [open, setOpen] = useState<boolean | undefined>(undefined);

  // A new page closes the menu: a link of the menu, the back button.
  const pathname = usePathname();
  useEffect(() => {
    const menu = menuRef.current;
    if (pathname && menu && isOpen(menu)) menu.hidePopover();
  }, [pathname]);

  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const root = document.documentElement;
    let kept: { overflow: string; gutter: string } | null = null;

    const release = () => {
      if (!kept) return;
      root.style.overflow = kept.overflow;
      root.style.scrollbarGutter = kept.gutter;
      delete root.dataset.menuOpen;
      kept = null;
    };

    const onToggle = (event: Event) => {
      const opened = (event as ToggleEvent).newState === "open";
      setOpen(opened);
      if (!opened) {
        release();
        return;
      }
      kept ??= {
        overflow: root.style.overflow,
        gutter: root.style.scrollbarGutter,
      };
      // The page stands behind the menu; the scrollbar keeps its place, so
      // nothing moves sideways, and that place takes the menu's green
      // (globals.css, html[data-menu-open]).
      root.style.overflow = "hidden";
      root.style.scrollbarGutter = "stable";
      root.dataset.menuOpen = "";
      closeRef.current?.focus();
    };

    setOpen(isOpen(menu));
    menu.addEventListener("toggle", onToggle);
    return () => {
      menu.removeEventListener("toggle", onToggle);
      release();
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const items = focusablesIn(event.currentTarget);
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  const closeOnLink = (event: MouseEvent<HTMLDivElement>) => {
    const menu = event.currentTarget;
    if (
      event.target instanceof Element &&
      event.target.closest("a[href]") &&
      isOpen(menu)
    ) {
      menu.hidePopover();
    }
  };

  return (
    <>
      <Button
        variant="menu"
        icon={<MenuIcon />}
        popoverTarget={MENU_ID}
        aria-controls={MENU_ID}
        aria-expanded={open}
      >
        {t("menuButton")}
      </Button>
      <div
        ref={menuRef}
        id={MENU_ID}
        popover="auto"
        role="dialog"
        aria-modal="true"
        aria-label={t("menuButton")}
        data-sticky-bar=""
        onKeyDown={onKeyDown}
        onClick={closeOnLink}
        className="site-menu bar-green focus-ring-light"
      >
        <div className="flex min-h-(--header-height) items-center border-b border-linie-gruen">
          <Container className="flex w-full items-center justify-between gap-8 max-md:pr-4">
            {home}
            <Button
              ref={closeRef}
              variant="menu"
              icon={<CloseIcon />}
              popoverTarget={MENU_ID}
              popoverTargetAction="hide"
            >
              {t("menuClose")}
            </Button>
          </Container>
        </div>
        {children}
      </div>
    </>
  );
}
