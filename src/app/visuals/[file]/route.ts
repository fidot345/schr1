import { VISUAL_CACHE, visualFiles } from "@/lib/visual-files";

/*
 * The pictures drawn in code as files, /visuals/<motif>.<hash>.svg
 * (src/lib/visual-files.ts): made when the site is built, from the same
 * code as the pages that show them. A name that is not one of them is a
 * 404. The hash changes with the drawing, so the browser keeps a file for
 * good.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return visualFiles().map(({ name }) => ({ file: name }));
}

type RouteProps = {
  params: Promise<{ file: string }>;
};

export async function GET(
  _request: Request,
  { params }: RouteProps,
): Promise<Response> {
  const { file } = await params;
  const visual = visualFiles().find(({ name }) => name === file);
  if (!visual) {
    return new Response(null, { status: 404 });
  }

  return new Response(visual.svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": VISUAL_CACHE,
    },
  });
}
