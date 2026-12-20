"use client";

/*
 * Client component: the morph is shaped in the browser, from where the
 * photo was to where it lands, in the moment of the change of page.
 */

import { type ReactNode, ViewTransition } from "react";
import { morphByTransform } from "@/lib/view-transitions";

type SharedPhotoProps = {
  /**
   * The same name on the card and on the page it leads to; without one the
   * photo stands as it is.
   */
  name?: string;
  /** The photo (ui/Photo, a server component). */
  children: ReactNode;
};

/**
 * A photo that flows from its card into the first screen of the page the
 * card leads to, and back (decision 15, session 79): a project's card on
 * /referenzen and the photo across the first screen of the project, a
 * service's card on /leistungen and the photo of the service; back by the
 * link above a project's title (ProjectIntro, decision 16), when the card
 * is in the first window of the list. React finds
 * the two by their name when a link of the site changes the page, and the
 * browser carries the one into the other (View Transitions), by a
 * transform alone in 400 ms (morphByTransform). On any other change of
 * page the photo takes no part of its own (default "none"); the back
 * button of the browser, reduced motion and a browser without View
 * Transitions just show the page.
 */
export function SharedPhoto({ name, children }: SharedPhotoProps) {
  if (!name) return children;
  return (
    <ViewTransition
      name={name}
      share="photo-morph"
      default="none"
      onShare={(instance) => morphByTransform(instance)}
    >
      {children}
    </ViewTransition>
  );
}
