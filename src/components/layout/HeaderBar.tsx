"use client";

/*
 * Client component: only the browser knows which page is open (a layout
 * gets no pathname) and whether the page stands at its top.
 */

import { type ReactNode, useEffect, useRef, useState } from "react";
import { useRoutePathname } from "@/i18n/route-pathname";
import { cn } from "@/lib/cn";

/** The pages whose first screen is dark and lies under the header. */
const DARK_FIRST_SCREEN: readonly string[] = ["/"];

type HeaderBarProps = {
  children: ReactNode;
};

/**
 * The bar of the site header. On paper everywhere: sticky, with a Linie
 * line underneath. Over the dark first screen of the home page it is
 * clear, with paper text, for as long as the page stands at its top; once
 * the visitor scrolls, it is the paper bar again. The colours of what is
 * inside come from --bar-* (globals.css, bar-solid and bar-over), so the
 * logo, the menu and the buttons follow without knowing where they are.
 *
 * Whether the page stands at its top says a mark at the top of the
 * document through an IntersectionObserver: nothing runs in a frame of the
 * scroll. Without JavaScript nobody could tell the bar that the page has
 * moved on, and paper text over a light section cannot be read: there the
 * bar is the paper bar from the start (the `noscript:` classes).
 */
export function HeaderBar({ children }: HeaderBarProps) {
  const pathname = useRoutePathname();
  const overDark = DARK_FIRST_SCREEN.includes(pathname);
  const mark = useRef<HTMLSpanElement>(null);
  const [atTop, setAtTop] = useState(true);

  useEffect(() => {
    const target = mark.current;
    if (!overDark || !target) return;
    const seen = new IntersectionObserver((entries) => {
      setAtTop(entries[entries.length - 1]?.isIntersecting ?? true);
    });
    seen.observe(target);
    return () => {
      seen.disconnect();
      setAtTop(true);
    };
  }, [overDark]);

  const over = overDark && atTop;

  return (
    <>
      {overDark ? (
        <span
          ref={mark}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 h-6 w-px"
        />
      ) : null}
      <header
        data-sticky-bar
        data-over={over ? "" : undefined}
        className={cn(
          // Its own name in a change of page: it stands above it, in its
          // new state at once (globals.css, "Changes of page").
          "soft-colors sticky top-0 z-40 flex min-h-(--header-height) items-center border-b [view-transition-name:site-header]",
          over
            ? "bar-over focus-ring-light border-transparent noscript:bar-solid noscript:border-linie noscript:bg-papier noscript:[--focus-ring-color:var(--color-tannengruen)]"
            : "bar-solid border-linie bg-papier",
        )}
      >
        {children}
      </header>
    </>
  );
}
