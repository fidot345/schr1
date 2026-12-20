"use client";

/*
 * Client component for what the browser does not do by itself: closing the
 * menu after one of its links and on a change of page, keeping the focus
 * inside and the page still while it is open, saying on "Menü" whether it
 * is open, and a menu for a browser without the Popover API. Opening and
 * closing are otherwise the browser's own: the menu is a native popover,
 * so "Menü" opens it and Esc closes it without a line of JavaScript.
 */

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { CloseIcon, MenuIcon } from "@/components/ui/icons";

/** The one menu of a page: "Menü" names it (popovertarget). */
export const MENU_ID = "menu";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const focusablesIn = (root: HTMLElement): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) => element.getClientRects().length > 0,
  );

/**
 * Whether the browser has the Popover API (Safari 17, Firefox 125 and
 * later). Without it ":popover-open" is not even a valid selector.
 */
export const hasPopover = (): boolean =>
  typeof HTMLElement !== "undefined" && "showPopover" in HTMLElement.prototype;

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
 * inside it, wherever the focus was, the page behind it does not scroll,
 * the focus starts on "Schließen" and goes back to "Menü" when it closes,
 * and the menu says aria-modal and "Menü" aria-expanded (without
 * JavaScript the browser says the popover's state by itself, and the menu
 * is not modal). A link of the menu closes it (not one opened in a new
 * tab), and so does a change of page: a link, the back and forward
 * buttons. A menu opened before the script came stays open. In a browser
 * without the Popover API the script opens and closes it (data-open,
 * globals.css). It comes and goes in 200 ms of opacity (.site-menu), at
 * once with reduced motion.
 */
export function SiteMenu({ home, children }: SiteMenuProps) {
  const t = useTranslations("Header");
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Unknown on the server: the browser tells it for the popover by itself.
  const [open, setOpen] = useState<boolean | undefined>(undefined);
  const [native, setNative] = useState(true);
  const [ready, setReady] = useState(false);

  const close = () => {
    const menu = menuRef.current;
    if (!menu) return;
    if (hasPopover()) {
      if (menu.matches(":popover-open")) menu.hidePopover();
    } else {
      setOpen(false);
    }
  };

  // The popover's state as the browser has it, from the first moment: a
  // menu opened before the script came stays open. A link of the menu
  // closes it (not one opened in a new tab or window, which leaves the
  // page as it is).
  // biome-ignore lint/correctness/useExhaustiveDependencies: close reads the refs of this render
  useEffect(() => {
    const menu = menuRef.current;
    setReady(true);
    if (!menu) return;
    const onLink = (event: MouseEvent) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      if (event.target instanceof Element && event.target.closest("a[href]")) {
        close();
      }
    };
    menu.addEventListener("click", onLink);
    if (!hasPopover()) {
      setNative(false);
      setOpen(false);
      return () => menu.removeEventListener("click", onLink);
    }
    setOpen(menu.matches(":popover-open"));
    const onToggle = (event: Event) => {
      setOpen((event as ToggleEvent).newState === "open");
    };
    menu.addEventListener("toggle", onToggle);
    return () => {
      menu.removeEventListener("click", onLink);
      menu.removeEventListener("toggle", onToggle);
    };
  }, []);

  // A new page closes the menu: a link (also one to the same route, as
  // from one project to the next), the back and forward buttons.
  const pathname = usePathname();
  const shown = useRef(pathname);
  // biome-ignore lint/correctness/useExhaustiveDependencies: close reads the refs of this render
  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    close();
  }, [pathname]);

  // While the menu is open the page stands, the focus stays inside it, and
  // a step back in the history closes it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: close reads the refs of this render
  useEffect(() => {
    const menu = menuRef.current;
    if (!open || !menu) return;
    const root = document.documentElement;
    const kept = {
      overflow: root.style.overflow,
      gutter: root.style.scrollbarGutter,
    };
    // The scrollbar keeps its place, so nothing moves sideways, and that
    // place takes the menu's green (globals.css, html[data-menu-open]).
    root.style.overflow = "hidden";
    root.style.scrollbarGutter = "stable";
    root.dataset.menuOpen = "";
    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !hasPopover()) {
        close();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusablesIn(menu);
      const first = items[0];
      const last = items[items.length - 1];
      const inside = menu.contains(document.activeElement);
      if (event.shiftKey && (!inside || document.activeElement === first)) {
        event.preventDefault();
        last?.focus();
      } else if (
        !event.shiftKey &&
        (!inside || document.activeElement === last)
      ) {
        event.preventDefault();
        first?.focus();
      }
    };
    const onHistory = () => close();
    document.addEventListener("keydown", onKey);
    window.addEventListener("popstate", onHistory);

    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onHistory);
      root.style.overflow = kept.overflow;
      root.style.scrollbarGutter = kept.gutter;
      delete root.dataset.menuOpen;
      // Back to "Menü" when the focus was in the menu or nowhere (Safari
      // does not focus a button that is clicked).
      const active = document.activeElement;
      if (!active || active === document.body || menu.contains(active)) {
        buttonRef.current?.focus();
      }
    };
  }, [open]);

  return (
    <>
      <Button
        ref={buttonRef}
        variant="menu"
        icon={<MenuIcon />}
        popoverTarget={MENU_ID}
        aria-controls={MENU_ID}
        aria-expanded={open}
        onClick={native ? undefined : () => setOpen(true)}
      >
        {t("menuButton")}
      </Button>
      <div
        ref={menuRef}
        id={MENU_ID}
        popover="auto"
        role="dialog"
        aria-modal={ready ? true : undefined}
        aria-label={t("menuButton")}
        data-open={!native && open ? "" : undefined}
        data-sticky-bar=""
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
              onClick={native ? undefined : () => setOpen(false)}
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
