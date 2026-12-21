import type { CSSProperties } from "react";
import { titleWords } from "@/lib/title-words";

type WordsProps = {
  /** The text of a heading. */
  text: string;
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
 *
 * Client code uses it too (the heading beside the 3D scene), so it knows
 * nothing of the display font's widths: the title of a first screen,
 * whose words keep the widths the font gives them, is SizedWords.
 */
export function Words({ text }: WordsProps) {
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
