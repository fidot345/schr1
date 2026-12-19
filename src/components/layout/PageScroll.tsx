"use client";

/*
 * Client component: the address and the scroll position exist only in the
 * browser. It renders no element of its own, so <body> keeps the order
 * VacationBanner, Header, main, Footer, bar.
 */

import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";
import {
  fragmentTarget,
  jumpWhenShown,
  watchLinkClicks,
} from "@/lib/anchor-links";

type PageScrollProps = {
  children: ReactNode;
};

/**
 * Where a page stands as it opens, and where a link to a part of it lands.
 * The browser itself scrolls the page (decision 12, session 77: no Lenis).
 *
 * A new page starts at the very top, without animation, or at the part of
 * the page its #fragment names. Back and forward are left alone: there the
 * browser brings back the old position.
 *
 * A link with a #fragment through the router jumps once the router shows
 * its address, also when that address is open already, as a plain anchor
 * does (jumpWhenShown). A plain anchor ("#id") is the browser's own jump.
 *
 * Nothing holds hover back while the wheel moves the page: the clear sheet
 * that did so until session 78 brought nothing measurable and could eat a
 * click (decision 13); the browser hovers as it does on any page.
 */
export function PageScroll({ children }: PageScrollProps) {
  useEffect(() => {
    let cancelJump = () => {};
    const stopWatching = watchLinkClicks((href, to) => {
      cancelJump();
      if (to.hash && !href.startsWith("#")) {
        cancelJump = jumpWhenShown(to);
      }
    });

    return () => {
      stopWatching();
      cancelJump();
    };
  }, []);

  const traversal = useRef(false);
  useEffect(() => {
    const onPopState = () => {
      traversal.current = true;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const pathname = usePathname();
  const shownPathname = useRef(pathname);
  useEffect(() => {
    if (pathname === shownPathname.current) return;
    shownPathname.current = pathname;

    if (traversal.current) {
      traversal.current = false;
      return;
    }
    // A link to a part of the new page (/karriere?stelle=schnuppertag#bewerben
    // from the home page): its jump takes the page there, not to the top.
    if (fragmentTarget(window.location.hash)) {
      return;
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return children;
}
