import Image from "next/image";
import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { photoFile } from "@/lib/photo-files";
import type { Photo } from "@/lib/photos";
import styles from "./stil.module.css";

/** A thin arrow to the right, or down for a jump further down the page. */
export function Arrow({ down = false }: { down?: boolean }) {
  return (
    <svg
      viewBox="0 0 18 12"
      aria-hidden="true"
      className={styles.arrow}
      style={down ? { rotate: "90deg" } : undefined}
    >
      <path d="M0 6h17M12 1l5 5-5 5" />
    </svg>
  );
}

/**
 * The dimension line (Maßlinie), the look's one signature detail: a thin
 * line with a tick at each end. Decoration: it says nothing a reader needs.
 */
export function Mass({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn(styles.mass, className)} />;
}

type WordsProps = {
  text: string;
  /** Rises as the page opens, by the clock; otherwise a Reveal starts it. */
  atLoad?: boolean;
};

/**
 * A heading's text word by word, each behind a mask of its own, so the
 * words can rise in (stil.module.css, "Reveals"). The spaces stay between
 * them: the text reads, wraps and is copied as before.
 */
export function Words({ text, atLoad = false }: WordsProps) {
  const words = text.split(/\s+/).filter(Boolean);

  return (
    <span className={cn(styles.words, atLoad && styles.wordsAtLoad)}>
      {words.map((word, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the words of one fixed text, in order
        <span key={index}>
          <span className={styles.word} data-word="">
            <span
              className={styles.wordInner}
              style={{ "--i": index } as CSSProperties}
            >
              {word}
            </span>
          </span>
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}

type StilPhotoProps = {
  photo: Photo;
  alt: string;
  /** The widths the frame takes, for the browser's choice of file. */
  sizes: string;
  /** The frame: its shape and, for the reveal, its opening. */
  className?: string;
  /** The photo of the first screen: fetched at once, never lazily. */
  first?: boolean;
};

/**
 * A photograph of the registry in a frame that cuts it around its focus.
 * next/image serves AVIF or WebP at the width the window needs, from our
 * own domain, and keeps the frame's place while the file loads. The photo
 * lies in a part of its own inside the frame, for the opening of a photo
 * (stil.module.css, .opens).
 */
export function StilPhoto({
  photo,
  alt,
  sizes,
  className,
  first = false,
}: StilPhotoProps) {
  return (
    <span className={cn(styles.frame, className)}>
      <span className={styles.frameInner}>
        <Image
          src={photoFile(photo)}
          alt={alt}
          fill
          sizes={sizes}
          placeholder="blur"
          preload={first}
          loading={first ? "eager" : "lazy"}
          style={{ objectPosition: `${photo.focus[0]}% ${photo.focus[1]}%` }}
        />
      </span>
    </span>
  );
}
