import type { CSSProperties } from "react";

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
 */
export function Words({ text }: WordsProps) {
  const words = text.split(/[ \t\n\r]+/).filter(Boolean);

  return words.map((word, index) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the words of one fixed text, in order
    <span key={index}>
      <span className="word">
        <span style={{ "--word": index } as CSSProperties}>{word}</span>
      </span>
      {index < words.length - 1 ? " " : null}
    </span>
  ));
}
