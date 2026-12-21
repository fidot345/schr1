import { cn } from "@/lib/cn";
import type { Photo as PhotoEntry } from "@/lib/photos";
import { Container } from "./Container";
import { Photo } from "./Photo";

export type StripItem = {
  photo: PhotoEntry;
  /** A detail of a photo already on the page (Photo, crop). */
  crop?: { zoom: number; focus: readonly [number, number] };
};

/** Three places: tall on the left, small and a step lower, wide and lower still. */
const PLACES = [
  {
    place: "md:col-span-4",
    shape: "aspect-4/5",
    sizes: "(min-width: 48rem) 33vw, 50vw",
  },
  {
    place: "md:col-span-3 md:mt-24",
    shape: "aspect-square",
    sizes: "(min-width: 48rem) 25vw, 50vw",
  },
  {
    place: "md:col-span-5 md:mt-48",
    shape: "aspect-3/2",
    sizes: "(min-width: 48rem) 42vw, 100vw",
  },
] as const;

/** Two places: wide on the left, upright on the right and a step lower. */
const PAIR = [
  {
    place: "md:col-span-7",
    shape: "aspect-3/2",
    sizes: "(min-width: 48rem) 58vw, 100vw",
  },
  {
    place: "md:col-span-4 md:col-start-9 md:mt-32",
    shape: "aspect-4/5",
    sizes: "(min-width: 48rem) 33vw, 100vw",
  },
] as const;

/**
 * A strip of details (`<concept>`, docs/photos.md, session 77): close
 * crops and detail photographs side by side, a step apart, as a magazine
 * closes a story. Each stands as it comes into the window (decision 17;
 * the lab panel can fade it in). Not a
 * section: it has nothing to name; a crop says nothing to a screen reader,
 * a detail photo says what it shows. Marked data-detail-strip: the crops
 * of a project's own photo in it are the one exception to "one photo, one
 * place on a page" (decision 13, tests/e2e/photos.spec.ts).
 */
export function DetailStrip({
  items,
  className,
}: {
  items: StripItem[];
  className?: string;
}) {
  return (
    <Container className={cn("mt-section", className)}>
      <div
        data-detail-strip=""
        className="grid grid-cols-2 gap-gap md:grid-cols-12"
      >
        {items.slice(0, PLACES.length).map(({ photo, crop }, index) => {
          const { place, shape, sizes } =
            items.length === 2 ? PAIR[index] : PLACES[index];
          return (
            <Photo
              key={`${photo.number}-${crop ? crop.focus.join("-") : "whole"}`}
              photo={photo}
              crop={crop}
              // A crop is enlarged: the file has to be as many times wider.
              sizes={crop ? "(min-width: 48rem) 75vw, 100vw" : sizes}
              opens
              className={cn(
                shape,
                place,
                (items.length === 2 || index === 2) && "col-span-2",
                "min-w-0",
              )}
            />
          );
        })}
      </div>
    </Container>
  );
}
