import { CatmullRomCurve3, Euler, Quaternion, Vector3 } from "three";
import type { PartMotion, Vec3, WardrobePart } from "./parts";

/*
 * How a part goes from the stack into the wardrobe, in three's vectors:
 * the scene asks this for every part in every frame. The parts themselves,
 * and when each one moves, are in parts.ts and storyboard.ts, which need
 * no three.
 */

/** Step 1: each layer of the stack rises this much more than the one below. */
const LIFT_GAP = 0.03;
/** How high a part goes up before it flies, unless it has a `rise` of its own. */
const RISE = 0.4;

const UP = new Vector3(0, 1, 0);

type Track = {
  /** Up from the stack, through its points, to rest over its place. */
  path: CatmullRomCurve3;
  /** Where it rests, at the start of the last stretch. */
  rest: Vector3;
  /** Where the last stretch ends: its place, a door open on its hinge. */
  arrival: Vector3;
  from: Quaternion;
  to: Quaternion;
};

const tracks = new WeakMap<WardrobePart, Track>();

const vector = ([x, y, z]: Vec3): Vector3 => new Vector3(x, y, z);

/** Where a door's centre is when it stands open by `angle` on its hinge. */
function onHinge(part: WardrobePart, angle: number, out: Vector3): Vector3 {
  const hinge = part.hinge;
  out.set(...part.assembled);
  if (!hinge) return out;
  out.x -= hinge.x;
  out.z -= hinge.z;
  out.applyAxisAngle(UP, angle);
  out.x += hinge.x;
  out.z += hinge.z;
  return out;
}

/** The lifted stack place of a part: where its flight starts. */
function liftedFrom(part: WardrobePart, lift: number, out: Vector3): Vector3 {
  out.set(...part.stack.position);
  const layersUp = part.stack.layer === null ? 0 : part.stack.layer + 1;
  out.y += lift * layersUp * LIFT_GAP;
  return out;
}

/**
 * The flight of a part, worked out once: straight up from the stack,
 * through its points, to rest over its place. Centripetal Catmull-Rom keeps
 * the curve free of loops. From rest the part sets down along a straight
 * line, so it cannot swing out sideways into the parts it goes between.
 */
function trackOf(part: WardrobePart): Track {
  const known = tracks.get(part);
  if (known) return known;

  const start = liftedFrom(part, 1, new Vector3());
  const open = part.hinge?.open ?? 0;
  const arrival = onHinge(part, open, new Vector3());
  const rest = arrival.clone().add(vector(part.approach));
  const points = [
    start,
    start.clone().add(new Vector3(0, part.rise ?? RISE, 0)),
    ...part.via.map(vector),
    rest,
  ];
  const track = {
    path: new CatmullRomCurve3(points, false, "centripetal"),
    rest,
    arrival,
    from: new Quaternion().setFromEuler(
      new Euler(...part.stack.rotation, "YXZ"),
    ),
    to: new Quaternion().setFromAxisAngle(UP, open),
  };
  tracks.set(part, track);
  return track;
}

/**
 * Puts the centre and the turn of a part for its motion into `position`
 * and `quaternion`. It flies along its curve to rest over its place,
 * turning on the way (`turn`, timed by the storyboard), and sets down from
 * there along a straight line. A door then closes on its hinge.
 */
export function placePart(
  part: WardrobePart,
  motion: PartMotion,
  position: Vector3,
  quaternion: Quaternion,
): void {
  const track = trackOf(part);

  if (part.hinge && motion.swing > 0) {
    const angle = part.hinge.open * (1 - motion.swing);
    onHinge(part, angle, position);
    quaternion.setFromAxisAngle(UP, angle);
    return;
  }
  if (motion.settle > 0) {
    position.lerpVectors(track.rest, track.arrival, Math.min(motion.settle, 1));
  } else if (motion.fly > 0) {
    track.path.getPointAt(Math.min(motion.fly, 1), position);
  } else {
    liftedFrom(part, motion.lift, position);
  }
  quaternion.slerpQuaternions(
    track.from,
    track.to,
    Math.min(Math.max(motion.turn, 0), 1),
  );
}
