import { type ReactNode, ViewTransition } from "react";

type PageChangeProps = {
  children: ReactNode;
};

/**
 * A soft change of page (decision 15, session 79): around the content of
 * every page, in the templates of the site, which the router mounts anew
 * for each new page. When a link of the site changes the page, the page
 * that leaves fades out and the new one rises in a little and fades in
 * (globals.css, "Changes of page": opacity and translate, at most 400 ms in
 * all); the header and the footer stay and cross over with the ground. A
 * photo with a name of its own (SharedPhoto) flies on its own. Nothing
 * else on the page animates (default "none"); the back button, reduced
 * motion and a browser without View Transitions just show the page. One
 * element, so the browser takes one picture of the page.
 */
export function PageChange({ children }: PageChangeProps) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <div data-page-change="">{children}</div>
    </ViewTransition>
  );
}
