import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import de from "../../../messages/de.json";
import en from "../../../messages/en.json";

const MESSAGES = { de, en } as const;

/** Static markup of a component, with next-intl set up like on the site. */
export const render = (node: ReactNode, locale: "de" | "en" = "de"): string =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale={locale}
      messages={MESSAGES[locale]}
      timeZone="Europe/Berlin"
    >
      {node}
    </NextIntlClientProvider>,
  );

/** Every class name in the markup, in order. */
export const classesOf = (html: string): string[] =>
  [...html.matchAll(/class="([^"]*)"/g)].flatMap((match) =>
    match[1].split(/\s+/).filter(Boolean),
  );

/** The opening tag of the element with this id. */
export const tagWithId = (html: string, id: string): string =>
  html.match(new RegExp(`<[a-z][a-z0-9]* [^>]*id="${id}"[^>]*>`))?.[0] ?? "";

/** The markup's text, without its tags. */
export const textOf = (html: string): string => html.replace(/<[^>]*>/g, "");

/**
 * The text of the heading with this id: a section's heading is written
 * word by word, each in its mask (Words), so its text is not one run.
 */
export const headingOf = (html: string, id: string): string =>
  textOf(
    html.match(new RegExp(`<(h[1-6]) [^>]*id="${id}"[^>]*>(.*?)</\\1>`))?.[2] ??
      "",
  );

/**
 * The img tags that are no file of the build served through next/image:
 * a picture drawn in code (until session 78 the files of /visuals/), a
 * file of another domain, anything else. The pages have none.
 */
export const foreignImagesOf = (html: string): string[] =>
  (html.match(/<img [^>]*>/g) ?? []).filter(
    (tag) =>
      !/ src="\/_next\/image\?url=%2F_next%2Fstatic%2Fmedia%2F/.test(tag),
  );

/** The numbers of the photographs (Photo) in the markup, crops left out, in order. */
export const photosOf = (html: string): number[] =>
  [...html.matchAll(/<span [^>]*data-photo="(\d+)"[^>]*>/g)]
    .filter(([tag]) => !tag.includes("data-crop"))
    .map((match) => Number(match[1]));

/** The numbers of the photos shown as crops (a strip of details). */
export const cropsOf = (html: string): number[] =>
  [...html.matchAll(/<span [^>]*data-photo="(\d+)"[^>]*>/g)]
    .filter(([tag]) => tag.includes("data-crop"))
    .map((match) => Number(match[1]));

/** The alt texts of the images, in order. */
export const altsOf = (html: string): string[] =>
  [...html.matchAll(/<img [^>]*alt="([^"]*)"/g)].map((match) => match[1]);
