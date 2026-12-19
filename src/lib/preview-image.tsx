import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { PREVIEW_SIZE, type PreviewContent } from "./preview";
import { THEME_COLORS } from "./theme-colors";

/*
 * The preview image for messengers and social networks, 1200 x 630, as in
 * BRIEF.md section 5, in «Werkstatt im Licht» (session 77, decision 12):
 * drawn by code (next/og) in the site's colors, with Albert Sans from local
 * files (src/assets/fonts, SIL Open Font License; next/og reads TrueType,
 * not the woff2 of next/font). The logo row on Papier, the page's title
 * large and light (300), a line under it, and along the bottom the look's
 * signature detail, the dimension line: a thin line with a tick at each
 * end, in Tannengrün.
 */

/**
 * The colors of the design tokens the image uses, from src/lib/theme-colors.ts:
 * the image is drawn outside the page, where the CSS variables do not exist.
 */
export const PREVIEW_COLORS = {
  papier: THEME_COLORS.papier,
  graphit: THEME_COLORS.graphit,
  schiefer: THEME_COLORS.schiefer,
  tannengruen: THEME_COLORS.tannengruen,
  linie: THEME_COLORS.linie,
} as const;

/** The dimension line along the bottom: its line, and the ticks at its ends. */
const LINE_BOTTOM = 72;
const TICK = 18;

const FONT_FAMILY = "Albert Sans";

const LIGHT_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "fonts",
  "AlbertSans-Light.ttf",
);
const MEDIUM_PATH = path.join(
  process.cwd(),
  "src",
  "assets",
  "fonts",
  "AlbertSans-Medium.ttf",
);
/** The mark of the logo, the same file as the favicon's (src/app/favicon.ico/route.ts). */
const MARK_PATH = path.join(process.cwd(), "public", "images", "logo-mark.svg");

/** The mark is 30 x 34; here it is as high as the two lines next to it. */
const MARK_HEIGHT = 68;
const MARK_WIDTH = Math.round((MARK_HEIGHT * 30) / 34);

type Assets = {
  light: Buffer;
  medium: Buffer;
  /** The mark as a data URL. */
  mark: string;
};

let assets: Promise<Assets> | undefined;

/** Fonts and mark, read once per server; a failed read is tried again next time. */
const loadAssets = (): Promise<Assets> => {
  assets ??= Promise.all([
    readFile(LIGHT_PATH),
    readFile(MEDIUM_PATH),
    readFile(MARK_PATH, "base64"),
  ]).then(
    ([light, medium, mark]) => ({
      light,
      medium,
      mark: `data:image/svg+xml;base64,${mark}`,
    }),
    (error: unknown) => {
      assets = undefined;
      throw error;
    },
  );
  return assets;
};

type PreviewProps = PreviewContent & { mark: string };

function Preview({
  descriptor,
  logoWord,
  eyebrow,
  title,
  subtitle,
  mark,
}: PreviewProps) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: 32,
        width: "100%",
        height: "100%",
        padding: `56px 80px ${LINE_BOTTOM + 56}px`,
        backgroundColor: PREVIEW_COLORS.papier,
        fontFamily: FONT_FAMILY,
        fontWeight: 500,
        position: "relative",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        {/* biome-ignore lint/performance/noImgElement: next/og draws the image; next/image does not exist there. */}
        <img src={mark} width={MARK_WIDTH} height={MARK_HEIGHT} alt="" />
        {logoWord ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                fontSize: 26,
                lineHeight: 1.05,
                color: PREVIEW_COLORS.schiefer,
              }}
            >
              {descriptor}
            </div>
            <div
              style={{
                fontSize: 48,
                lineHeight: 1.05,
                color: PREVIEW_COLORS.tannengruen,
              }}
            >
              {logoWord}
            </div>
          </div>
        ) : null}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {eyebrow ? (
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              color: PREVIEW_COLORS.tannengruen,
              fontSize: 28,
              letterSpacing: 0.5,
            }}
          >
            {eyebrow}
          </div>
        ) : null}
        <div
          style={{
            display: "block",
            lineClamp: 3,
            textWrap: "pretty",
            fontSize: 72,
            fontWeight: 300,
            lineHeight: 1.05,
            letterSpacing: -2,
            color: PREVIEW_COLORS.graphit,
          }}
        >
          {title}
        </div>
        {subtitle ? (
          <div
            style={{
              display: "block",
              lineClamp: 2,
              textWrap: "pretty",
              fontSize: 30,
              fontWeight: 300,
              lineHeight: 1.3,
              color: PREVIEW_COLORS.schiefer,
            }}
          >
            {subtitle}
          </div>
        ) : null}
      </div>

      {/* The dimension line: the line, and a tick at each end. */}
      <div
        style={{
          position: "absolute",
          left: 80,
          right: 80,
          bottom: LINE_BOTTOM,
          height: 2,
          backgroundColor: PREVIEW_COLORS.tannengruen,
        }}
      />
      {[80, null].map((left) => (
        <div
          key={left ?? "right"}
          style={{
            position: "absolute",
            ...(left === null ? { right: 80 } : { left }),
            bottom: LINE_BOTTOM - TICK / 2 + 1,
            width: 2,
            height: TICK,
            backgroundColor: PREVIEW_COLORS.tannengruen,
          }}
        />
      ))}
    </div>
  );
}

/** The PNG of one preview image. */
export async function previewImageResponse(
  content: PreviewContent,
): Promise<ImageResponse> {
  const { light, medium, mark } = await loadAssets();

  return new ImageResponse(<Preview {...content} mark={mark} />, {
    ...PREVIEW_SIZE,
    fonts: [
      { name: FONT_FAMILY, data: light, weight: 300, style: "normal" },
      { name: FONT_FAMILY, data: medium, weight: 500, style: "normal" },
    ],
  });
}
