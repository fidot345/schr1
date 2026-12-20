"use client";

/*
 * Client component because only the browser side knows the current route:
 * a layout gets no pathname, and usePathname is a client hook.
 */

import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { useRoutePathname } from "@/i18n/route-pathname";
import { cn } from "@/lib/cn";
import { type MainPage, menuCurrent } from "./navigation";

type NavLinkProps = {
  href: MainPage;
  className?: string;
  children: ReactNode;
};

/**
 * An item of the main menu, in the colour of the bar it stands in. A line
 * draws under its name on hover (globals.css, .link-line). The page the
 * visitor is on keeps that line and has aria-current="page"; on a page
 * below it (a service, a project, a job) the item keeps the line too, with
 * aria-current="true".
 */
export function NavLink({ href, className, children }: NavLinkProps) {
  const pathname = useRoutePathname();

  return (
    <Link
      href={href}
      aria-current={menuCurrent(href, pathname)}
      className={cn(
        "text-(--bar-ink) no-underline hover:text-(--bar-ink)",
        className,
      )}
    >
      <span className="link-line [--link-rest:transparent]">{children}</span>
    </Link>
  );
}
