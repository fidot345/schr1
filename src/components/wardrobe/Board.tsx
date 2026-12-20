import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import type { Group, Mesh, MeshStandardMaterial } from "three";
import { placePart } from "./flight";
import { isWood, layGrain, TILE } from "./grain";
import { barHandle, type HandlePiece } from "./handle";
import { EDGE, type PartMotion, type WardrobePart } from "./parts";

/** Segments round the hanging rail and the bar of a handle. */
const ROD_SEGMENTS = 24;
/** Segments round a post of a handle, and over the rounded end of its bar. */
const POST_SEGMENTS = 16;
const CAP_SEGMENTS = 6;
/** A cylinder lies along y; a post stands off the door along z. */
const ALONG_Z = [Math.PI / 2, 0, 0] as const;

/** The parts in polished steel are the bar handles of the doors. */
const isHandle = (part: WardrobePart) => part.material === "polished-metal";

/** One round piece of a bar handle: the bar with its rounded ends, or a post. */
function HandlePieceMesh({
  piece,
  material,
  shadows,
}: {
  piece: HandlePiece;
  material: MeshStandardMaterial;
  shadows: boolean;
}) {
  const { axis, radius, length, centre } = piece;
  return (
    <mesh
      position={centre}
      rotation={axis === "z" ? ALONG_Z : undefined}
      material={material}
      castShadow={shadows}
      receiveShadow={shadows}
    >
      {axis === "y" ? (
        <capsuleGeometry
          args={[radius, length - 2 * radius, CAP_SEGMENTS, ROD_SEGMENTS]}
        />
      ) : (
        <cylinderGeometry args={[radius, radius, length, POST_SEGMENTS]} />
      )}
    </mesh>
  );
}

type BoardProps = {
  part: WardrobePart;
  /** Read on every frame: GSAP changes it, React does not. */
  motion: PartMotion;
  /** Its own copy for a wooden part, else shared by all parts of the same material. */
  material: MeshStandardMaterial;
  /** Where on the wood texture this part takes its piece from, in tiles. */
  grainOffset: readonly [number, number];
  /** Casts and takes real shadows from the light, while the scene has them. */
  shadows: boolean;
};

/**
 * One part of the wardrobe: a board with soft edges, the round rail or a
 * bar handle (handle.ts). Each frame puts it where its motion says,
 * between stack and wardrobe.
 */
export function Board({
  part,
  motion,
  material,
  grainOffset,
  shadows,
}: BoardProps) {
  const group = useRef<Group>(null);
  const board = useRef<Mesh>(null);

  useFrame(() => {
    const object = group.current;
    if (object) placePart(part, motion, object.position, object.quaternion);
  });

  // RoundedBox centres its geometry in an effect of its own, which runs
  // before this one (children first): the grain goes on the centred board.
  useLayoutEffect(() => {
    const mesh = board.current;
    if (!mesh || !isWood(part.material)) return;
    layGrain(mesh.geometry, part.size, TILE[part.material], grainOffset);
  }, [part, grainOffset]);

  const [width, height, depth] = part.size;

  if (isHandle(part)) {
    const { bar, posts } = barHandle(part.size);
    return (
      <group ref={group}>
        {[bar, ...posts].map((piece) => (
          <HandlePieceMesh
            key={piece.centre.join(" ")}
            piece={piece}
            material={material}
            shadows={shadows}
          />
        ))}
      </group>
    );
  }

  return (
    <group ref={group}>
      {part.shape === "rod" ? (
        <mesh
          rotation={[0, 0, Math.PI / 2]}
          material={material}
          castShadow={shadows}
          receiveShadow={shadows}
        >
          <cylinderGeometry
            args={[height / 2, height / 2, width, ROD_SEGMENTS]}
          />
        </mesh>
      ) : (
        <RoundedBox
          ref={board}
          args={[width, height, depth]}
          radius={part.edge ?? EDGE}
          material={material}
          castShadow={shadows}
          receiveShadow={shadows}
        />
      )}
    </group>
  );
}
