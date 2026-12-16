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
 * An item of the main menu. The page the visitor is on has a 2px
 * Tannengrün line under its name and aria-current="page"; on a page below
 * it (a service, a project, a job) the item has the same line and
 * aria-current="true". The line is the link's underline, so the item keeps
 * its size and the line stays in forced colors.
 */
export function NavLink({ href, className, children }: NavLinkProps) {
  const pathname = useRoutePathname();

  return (
    <Link
      href={href}
      aria-current={menuCurrent(href, pathname)}
      className={cn(
        "text-graphit no-underline hover:text-tannengruen-dunkel hover:underline aria-[current]:underline aria-[current]:decoration-tannengruen aria-[current]:decoration-2 aria-[current]:underline-offset-8",
        className,
      )}
    >
      {children}
    </Link>
  );
}
