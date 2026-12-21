import type { ReactNode } from "react";
import { PageChange } from "@/components/layout/PageChange";

/**
 * Mounted anew by the router for every page of this part of the site, so
 * a change of page is an exit and an enter (PageChange, decision 15).
 */
export default function Template({ children }: { children: ReactNode }) {
  return <PageChange>{children}</PageChange>;
}
