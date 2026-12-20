import type { CSSProperties } from "react";
import { measureTitle, titleWords, WORD_SPACE } from "@/lib/display-type";

type WordsProps = {
  /** The text of a heading. */
  text: string;
  /**
   * For the title of a first screen, set in the display font: each word
   * gets the width the font gives it, known on the server, so the title
   * breaks into the same lines and no word moves when the font arrives
   * after the first paint (.words-sized in globals.css, decision 16).
   */
  sized?: boolean;
};

/**
 * A heading's text word by word, each behind a mask of its own
 * (globals.css, .word), so its lines can rise in from behind it: the
 * heading takes data-motion "lines", or "enter-words" on the first screen
 * (src/lib/motion.ts). The spaces stay between the words, so the text
 * reads, wraps and is copied as before; without a data-motion around it
 * the heading simply stands. Only a plain space, a tab or a line break
 * parts two words: a no-break space an editor typed keeps its two words
 * in one mask and on one line.
 *
 * A screen reader gets the heading as one phrase (decision 12, session
 * 77): the masks, each its own box, made some read it word by word. So
 * the words are hidden from it, and the heading around them carries the
 * whole text as its name — give it `{...wordsLabel(text)}`. The text on
 * the page, its copy and its search stay as they were.
 */
export function Words({ text, sized = false }: WordsProps) {
  const measure = sized ? measureTitle(text) : null;
  if (measure) {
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

  const words = titleWords(text);

  return (
    <span aria-hidden="true">
      {words.map((word, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the words of one fixed text, in order
        <span key={index}>
          <span className="word">
            <span style={{ "--word": index } as CSSProperties}>{word}</span>
          </span>
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}

/** The name of a heading whose text is <Words>: the whole phrase, for a screen reader. */
export const wordsLabel = (text: string) => ({ "aria-label": text });
