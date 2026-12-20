import { useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  TextureSource,
  Vector2,
} from "three";
import { isWood, woodTone } from "./grain";
import { PARTS, type PartMaterial } from "./parts";
import { closeBitmap } from "./prepare";
import { woodFiles } from "./quality";

/*
 * The materials of the wardrobe, BRIEF.md section 4 "Материалы и свет":
 * oak with colour, roughness and normals, the light back panel, the metal
 * of the rail and the dark metal of the handles. The wood is drawn in code
 * (scripts/generate-wood.ts) and comes from our own domain, public/textures,
 * in two sets: 2K for a computer, 1K for a phone (quality.ts). Its grain
 * runs up the picture.
 */

/**
 * Starts loading the wood for textures of `size` pixels, as soon as the
 * code of the scene is there (BRIEF.md "Загрузка"); the same list as
 * useWardrobeMaterials asks for, so one entry in the cache.
 *
 * fiber's own loader, not drei's useTexture: that one sends every texture
 * to the graphics card in one go as soon as it has them, one task of
 * several hundred milliseconds with the 2K wood. The scene sends them one
 * by one (WardrobeScene).
 */
export function preloadWood(size: number) {
  useLoader.preload(TextureLoader, woodFiles(size));
}

/** The relief of the oak, lightly brushed: the light runs along the rings. */
const OAK_RELIEF = new Vector2(1, 1);
/** The back panel: plain, matt plywood. */
const BIRCH_ROUGHNESS = 0.7;
/**
 * Steel in Linie: the rail brushed, the handles polished a little more.
 * Not the brief's dark Graphit for the handles: metal that dark mirrors
 * next to no light and showed as black bars without a highlight (Maxon,
 * session 35).
 */
const METAL = { metalness: 0.9, roughness: 0.3 };
const POLISHED_METAL = { metalness: 0.9, roughness: 0.22 };

/**
 * `texture` at most `size` pixels on its longest side: itself when it is
 * not larger, else a smaller copy drawn on a canvas. The copy has a source
 * of its own, so the loaded texture in drei's cache stays as it is.
 */
function atMost(texture: Texture, size: number): Texture {
  const image = texture.image;
  if (!(image instanceof HTMLImageElement)) return texture;
  const scale = size / Math.max(image.naturalWidth, image.naturalHeight);
  if (scale >= 1) return texture;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  const smaller = texture.clone();
  smaller.source = new TextureSource(canvas);
  smaller.needsUpdate = true;
  return smaller;
}

/**
 * The material of each part of PARTS, in its order. Four materials, made
 * once; every wooden part has its own copy of its wood, a little lighter
 * or darker (woodTone), with the same textures and the same shader.
 * `metal` is the colour of rail and handles, a token of globals.css. The
 * wood textures are at most `textureSize` pixels on a side, and stay sharp
 * on boards seen at a slant up to `anisotropy` (as far as the graphics
 * card goes): less of both for a light scene (quality.ts). Suspends until
 * the textures are loaded; gives everything back to the graphics card
 * when the scene goes.
 *
 * The textures come back too, set up but not yet on the graphics card: the
 * scene has each decoded off the main thread and sends them there one by
 * one before it draws the parts (BRIEF.md "Загрузка"), so the page is
 * never held up for all four at once.
 */
export function useWardrobeMaterials(
  metal: string,
  textureSize: number,
  anisotropy: number,
): {
  materials: readonly MeshStandardMaterial[];
  textures: readonly Texture[];
} {
  const gl = useThree((state) => state.gl);
  const files = useMemo(() => woodFiles(textureSize), [textureSize]);
  const loaded = useLoader(TextureLoader, files);
  // Always a copy of the loaded texture: the scene swaps the picture of
  // its copy for one decoded off the main thread (decodedAside), and the
  // texture in fiber's cache stays the <img> the next scene starts from.
  const textures = useMemo(
    () =>
      loaded.map((texture) => {
        const sized = atMost(texture, textureSize);
        return sized === texture ? texture.clone() : sized;
      }),
    [loaded, textureSize],
  );

  const { materials, all } = useMemo(() => {
    const [oakColor, oakRoughness, oakNormal, birchColor] = textures;
    const slant = Math.min(gl.capabilities.getMaxAnisotropy(), anisotropy);
    for (const texture of textures) {
      texture.wrapS = RepeatWrapping;
      texture.wrapT = RepeatWrapping;
      texture.anisotropy = slant;
    }
    // Colours are sRGB pictures; roughness and normals stay plain data.
    oakColor.colorSpace = SRGBColorSpace;
    birchColor.colorSpace = SRGBColorSpace;

    const shared: Record<PartMaterial, MeshStandardMaterial> = {
      oak: new MeshStandardMaterial({
        map: oakColor,
        roughnessMap: oakRoughness,
        normalMap: oakNormal,
        normalScale: OAK_RELIEF,
      }),
      birch: new MeshStandardMaterial({
        map: birchColor,
        roughness: BIRCH_ROUGHNESS,
      }),
      metal: new MeshStandardMaterial({ color: metal, ...METAL }),
      "polished-metal": new MeshStandardMaterial({
        color: metal,
        ...POLISHED_METAL,
      }),
    };
    const materials = PARTS.map((part, index) => {
      const material = shared[part.material];
      if (!isWood(part.material)) return material;
      const toned = material.clone();
      toned.color.setRGB(...woodTone(index));
      return toned;
    });
    return {
      materials,
      all: new Set([...Object.values(shared), ...materials]),
    };
  }, [gl, textures, metal, anisotropy]);

  useEffect(
    () => () => {
      for (const material of all) material.dispose();
      for (const texture of textures) {
        texture.dispose();
        closeBitmap(texture);
      }
    },
    [all, textures],
  );

  return { materials, textures };
}
