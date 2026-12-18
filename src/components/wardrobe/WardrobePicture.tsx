import Image, { type StaticImageData } from "next/image";
import { useTranslations } from "next-intl";
import { SCENE_FRAMES } from "./scene-frames";

/**
 * The first frame of the 3D scene as a picture, BRIEF.md section 4
 * "Загрузка" and "Запасной вариант": the cut parts of the wardrobe lying
 * in a stack. It stands in the frame of the scene until the scene has
 * drawn that frame itself, so nothing jumps when the scene takes over, and
 * it is what a browser without a graphics card, with reduced motion or
 * without JavaScript sees in place of the scene.
 *
 * Two files, by the two ways the camera fits the scene into its canvas
 * (fovFor in parts.ts): `wide` for a frame of at least 3:4, shown as high
 * as the frame with its sides cut, and `tall` for a narrower one, shown as
 * wide as the frame with top and bottom cut (globals.css, .scene-picture,
 * chooses by the shape of the frame). So the picture lies on the scene's
 * own first frame at every size. The file that is not shown is not
 * fetched: both load lazily.
 *
 * A server component: the page hands it to WardrobeSection, so the files
 * add no JavaScript to the client section. It fills the box it is put in.
 */
export function WardrobePicture() {
  const t = useTranslations("HomePage");
  const alt = t("sceneImageAlt");
  // Without the blurred stand-in of the import: it would travel in the HTML.
  const file = ({ src, width, height }: StaticImageData) => ({
    src,
    width,
    height,
  });

  return (
    <span className="scene-picture">
      <Image
        src={file(SCENE_FRAMES.wide)}
        alt={alt}
        fill
        sizes="(min-width: 48rem) 100vw, 150vw"
        decoding="async"
        className="scene-picture-wide"
      />
      <Image
        src={file(SCENE_FRAMES.tall)}
        alt={alt}
        fill
        sizes="(min-width: 48rem) 60vw, 100vw"
        decoding="async"
        className="scene-picture-tall"
      />
    </span>
  );
}
