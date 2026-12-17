import { Fragment } from "react";

/*
 * A word with slashes in it, with no space around them: "(m/w/d)" in the
 * title of a job. Short ones only: a long one (an address) has to be able
 * to break.
 */
const SLASH_WORD = /(\S*[^\s/]\/[^\s/]\S*)/;
const LONGEST = 16;

/**
 * `children` with its slash words kept on one line each. Firefox breaks a
 * line after a slash, Chrome and Safari do not: in a narrow card the title
 * of a job read "Schreiner (m/w/" over "d)" in Firefox only (session 72).
 * The text itself stays as it is, for screen readers and for a search.
 */
export function SlashWords({ children }: { children: string }) {
  const parts = children.split(SLASH_WORD);
  if (parts.length === 1) return children;

  return parts.map((part, index) => {
    // split() puts the words the pattern caught at the odd places.
    const key = `${index}-${part}`;
    return index % 2 === 1 && part.length <= LONGEST ? (
      <span key={key} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      <Fragment key={key}>{part}</Fragment>
    );
  });
}
