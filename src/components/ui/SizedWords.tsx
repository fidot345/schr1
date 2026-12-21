import type { CSSProperties } from "react";
import { measureTitle, WORD_SPACE } from "@/lib/display-type";
import { Words } from "./Words";

type SizedWordsProps = {
  /** The title of a first screen, set in the display font. */
  text: string;
};

/**
 * Words for the title of a first screen (decision 16): each word, behind
 * its mask as in Words, gets the width the display font gives it, known on
 * the server, so the title breaks into the same lines and no word moves
 * when the font arrives after the first paint (.words-sized in
 * globals.css). A word a line may break at its hyphens is set part by
 * part. With a letter the table does not know the title is plain Words.
 *
 * A server component, and only server components use it: it brings the
 * table of the font's widths (src/lib/display-type.ts), which stays out
 * of the browser's code. The heading takes `{...wordsLabel(text)}` as
 * with Words.
 */
export function SizedWords({ text }: SizedWordsProps) {
  const measure = measureTitle(text);
  if (!measure) return <Words text={text} />;

  return (
    <span
      aria-hidden="true"
      className="words-sized"
      style={{ "--space": WORD_SPACE } as CSSProperties}
    >
      {measure.words.map((parts, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the words of one fixed text, in order
        <span key={index}>
          {parts.map((part, at) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: the parts of one fixed word, in order
              key={at}
              className={at === parts.length - 1 ? "word word-end" : "word"}
              style={{ "--em": part.em } as CSSProperties}
            >
              <span style={{ "--word": index } as CSSProperties}>
                {part.text}
              </span>
            </span>
          ))}
          {index < measure.words.length - 1 ? (
            <span className="word-space"> </span>
          ) : null}
        </span>
      ))}
    </span>
  );
}
