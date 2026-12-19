import Image from "next/image";
import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { photoFile } from "@/lib/photo-files";
import type { Photo as PhotoEntry } from "@/lib/photos";
import type de from "../../../messages/de.json";

type PhotoAltKey = keyof (typeof de)["Photos"];

/** The key of a photo's alt text in the messages: "01" to "22". */
export const photoAltKey = (photo: PhotoEntry) =>
  String(photo.number).padStart(2, "0") as PhotoAltKey;

/** The ground of a frame on a dark band, until the file is there. */
const DARK_GROUND = {
  "--photo-ground": "var(--color-linie-nacht)",
} as CSSProperties;

type PhotoProps = {
  /** A photograph of the registry (src/lib/photos.ts). */
  photo: PhotoEntry;
  /** The widths the frame takes, for the browser's choice of file. */
  sizes: string;
  /** The frame: its shape (an aspect ratio or a height) and its place. */
  className?: string;
  /**
   * The photo of the first screen, the page's largest picture: fetched at
   * once and before the others, never lazily.
   */
  first?: boolean;
  /**
   * The photo opens once as it comes into the window (src/lib/motion.ts,
   * "open"). Not for a photo in a card: there the card opens.
   */
  opens?: boolean;
  /** On a dark band: the ground of the frame is dark, too. */
  dark?: boolean;
  /**
   * The photo lags a little behind the page while its frame crosses the
   * window (decision 13, session 78): only the photo of a first screen,
   * of a dark band of the workshop and the large photo of a project. The
   * frame stands, the text does not move; CSS ties it to the scroll
   * ("Motion on a page" in globals.css), no script runs for it.
   */
  drift?: boolean;
  /**
   * A crop that only repeats what its neighbour shows: an empty alt.
   * Every other photo says what it shows, from the messages (Photos).
   */
  decorative?: boolean;
  /**
   * A detail of the photo, for a strip of details (a project page): the
   * photo enlarged `zoom` times around `focus` (percent from the left and
   * the top). A crop repeats a photo of the page, so it says nothing to a
   * screen reader (an empty alt) and is marked data-crop: the rule "no
   * photo twice on one page" counts the photos, not their details.
   */
  crop?: { zoom: number; focus: readonly [number, number] };
};

/**
 * A photograph in a frame that cuts it around its focus, AGENTS.md rule 5.
 * next/image serves AVIF or WebP at the width the window needs, from our
 * own domain and decodes it off the main thread; the frame keeps the
 * photo's place and shows its ground (Linie, or the dark of a band) until
 * the file is there. No blurred stand-in: it would put a data URL of some
 * hundred bytes per photo into the HTML, so next/image gets the address
 * and the size of the import and not its blurDataURL (next/image is a
 * client component: all it is given travels in the page). Below the first screen the file
 * is fetched lazily. The alt text comes from the messages by the photo's
 * number.
 *
 * A server component: the files are static imports (src/lib/photo-files.ts)
 * and must not travel in a client component's JavaScript.
 */
export function Photo({
  photo,
  sizes,
  className,
  first = false,
  opens = false,
  dark = false,
  drift = false,
  decorative = false,
  crop,
}: PhotoProps) {
  const t = useTranslations("Photos");
  const { src, width, height } = photoFile(photo);
  const focus = crop?.focus ?? photo.focus;
  const place = `${focus[0]}% ${focus[1]}%`;
  const image = (
    <Image
      src={{ src, width, height }}
      alt={decorative || crop ? "" : t(photoAltKey(photo))}
      fill
      sizes={sizes}
      preload={first}
      loading={first ? "eager" : "lazy"}
      fetchPriority={first ? "high" : undefined}
      decoding="async"
      style={
        crop
          ? {
              objectPosition: place,
              scale: String(crop.zoom),
              transformOrigin: place,
            }
          : { objectPosition: place }
      }
    />
  );

  return (
    <span
      data-motion={opens ? "open" : undefined}
      data-photo={photo.number}
      data-crop={crop ? "" : undefined}
      data-drift={drift ? "" : undefined}
      className={cn("photo", className)}
      style={dark ? DARK_GROUND : undefined}
    >
      <span className="photo-clip">
        <span className="photo-inner">
          {drift ? <span className="photo-drift">{image}</span> : image}
        </span>
      </span>
    </span>
  );
}
