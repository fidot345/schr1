"use client";

/*
 * Client component, loaded on its own (next/dynamic, ssr: false) once the
 * visitor heads for the section: WebGL and the scroll exist only in the
 * browser, and three, fiber, drei and GSAP stay out of the first load.
 */

import { ContactShadows, Lightformer } from "@react-three/drei";
import {
  Canvas,
  createPortal,
  type GLProps,
  type RootState,
  useFrame,
  useThree,
} from "@react-three/fiber";
import {
  type RefObject,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Color,
  type CubeCamera,
  type DirectionalLight,
  HalfFloatType,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  setConsoleFunction,
  type Texture,
  Vector3,
  WebGLCubeRenderTarget,
  WebGLRenderer,
} from "three";
import { Board } from "./Board";
import { grainOffset } from "./grain";
import { preloadWood, useWardrobeMaterials } from "./materials";
import { CAMERA, cameraAt, PARTS } from "./parts";
import {
  atRest,
  decodedAside,
  filteredLight,
  frameDrawn,
  graphicsDone,
  shadersBuilt,
} from "./prepare";
import {
  type Adaptation,
  adapt,
  createFrameMeter,
  DENSITY_CEILING,
  FIRST_ADAPTATION,
  isWeakDevice,
  ladderFor,
  qualityFor,
  qualityNote,
  REBUILDS,
  TEXTURE_CEILING,
} from "./quality";
import { Room } from "./Room";
import {
  reportQuality,
  reportRebuild,
  SceneBoundary,
  type SceneFailure,
  type SceneSetback,
} from "./scene-failure";
import type { WardrobeMotion } from "./storyboard";
import type { WardrobeTimeline } from "./useWardrobeTimeline";

type WardrobeSceneProps = {
  /** The pin and the timeline the scroll drives, there before the scene (ScenePin). */
  timeline: WardrobeTimeline;
  /** Called once the wardrobe with its textures is ready to draw, and again after each new build. */
  onReady: () => void;
  /** Called when the browser takes the WebGL context away: the scene waits to be built anew. */
  onLost: () => void;
  /** Called when the scene gives up: the still picture takes its place for good. */
  onFailure: (reason: SceneFailure, cause?: unknown) => void;
};

/*
 * Settings of the canvas, BRIEF.md section 4 "Как это устроено технически"
 * and "Скорость"; how sharp and how detailed it is comes from quality.ts.
 * Constants, so a new render of the section does not hand the canvas new
 * objects (fiber would set the camera back to its start).
 */
const CAMERA_SETTINGS = {
  fov: CAMERA.fov,
  near: 0.1,
  far: 60,
  position: [...CAMERA.start.position] as [number, number, number],
};
/** Wheel and touch go to the page: the scene follows only the scroll. */
const STYLE = { pointerEvents: "none" } as const;
/**
 * How fiber measures the canvas. Its own settings wait until the page has
 * not scrolled for 50 ms before they take the first size, and without a
 * size there is no scene: while the visitor scrolled towards it without a
 * pause (the page scrolls on every frame), nothing was built at all. The
 * scene needs the size of the canvas only, not its place in the window (no
 * pointer events), so it does not follow the scroll and takes a new size
 * at once.
 */
const MEASURE = { scroll: false, debounce: 0 } as const;
/**
 * Real shadows from the light, on and off as the scene steps down: PCF
 * with a soft radius. The type is given when off too, or fiber would set
 * three's soft PCF, which is gone and warns once the shadows come back.
 */
const SHADOW_MAP = {
  on: { enabled: true, type: PCFShadowMap },
  off: { enabled: false, type: PCFShadowMap },
};

/**
 * WebGL 2 is there (the section asked), but the renderer of the scene got
 * no context: too many contexts on the page, or none with these settings.
 * The scene is built anew, lighter.
 */
class NoContextError extends Error {}

/**
 * The renderer of one build: a clear canvas (the page's Papier shows
 * through), smooth edges only if `antialias`. Its failure to get a context
 * is told apart from every other error of the scene.
 */
const rendererFor =
  (antialias: boolean): GLProps =>
  (defaults) => {
    const { canvas } = defaults;
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new NoContextError("The scene draws on a canvas of the page.");
    }
    try {
      return new WebGLRenderer({ ...defaults, canvas, alpha: true, antialias });
    } catch (cause) {
      throw new NoContextError("No WebGL 2 context for the scene.", { cause });
    }
  };
const RENDERERS = { smooth: rendererFor(true), plain: rendererFor(false) };

/**
 * Neutral tone mapping keeps the colours of wood and tokens as they are,
 * where ACES (fiber's default for a renderer it did not configure itself)
 * would darken and grey them.
 */
const toneMapNeutral = ({ gl }: RootState) => {
  gl.toneMapping = NeutralToneMapping;
};

/**
 * How long a lost context may take to come back while the page is in view,
 * in milliseconds. After that the scene is built anew on a new context.
 */
const RESTORE_WAIT = 3000;

/**
 * The one soft light, BRIEF.md "Материалы и свет": high in front, to the
 * right, as from a window. Its shadow covers the stack and the wardrobe.
 */
const SUN = {
  position: [3, 5, 4] as const,
  shadow: {
    // left, right, top, bottom, near, far of its shadow camera: the stack
    // far behind on the left and the 2 m parts standing up above it.
    camera: [-3, 3, 3, -3, 1, 14] as const,
    bias: -0.0002,
    normalBias: 0.004,
    radius: 4,
  },
};
/** Step 5: the light warms from white to this, BRIEF.md "Материалы и свет". */
const WARM_LIGHT = "#ffe8cc";
/**
 * The light all round, from soft panels: brighter above, a window on the
 * right, a dimmer one on the left, over a soft grey (a share of Papier)
 * that keeps the shade sides and the metal from going black.
 */
const ENVIRONMENT = { ground: 0.3 };
/**
 * How strong the one light and the light all round are. With real shadows
 * the light leads and the inside of the carcass falls into its shade;
 * without them (a light scene, or a device short of frames) the soft light
 * all round leads, or the light would shine through the boards.
 */
const BRIGHTNESS = {
  shadows: { sun: 2.6, surroundings: 0.7 },
  plain: { sun: 1.8, surroundings: 1.05 },
};
/**
 * Soft shadows on the floor under the wardrobe, the stack and every part
 * in flight, BRIEF.md "Материалы и свет". drei blurs them on a plane at the
 * origin, seen by a camera at `position`: so the plane stays centred at
 * x = z = 0, just under the floor. 5 m cover the stack behind on the
 * left (its far corner and the handles beside it reach 2.4 m from the
 * centre), the wardrobe and the ways round it.
 */
const CONTACT_SHADOWS = {
  position: [0, -0.001, 0] as const,
  scale: 5,
  opacity: 0.35,
  blur: 2.5,
  far: 2.6,
  renderOrder: 2,
};

/** A media query as a value of React that follows it. */
function mediaQuery(query: string) {
  return {
    subscribe: (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    matches: () => window.matchMedia(query).matches,
  };
}
/**
 * A computer: the brief's pixel density at most, and it never starts
 * lighter for its cores. Phones and tablets get more pixels (quality.ts).
 */
const COMPUTER = mediaQuery("(width >= 48rem) and (pointer: fine)");
/** The phone layout of the section: the scene above one caption. */
const PHONE = mediaQuery("(width < 48rem)");

/** Each part takes its own piece of the wood texture. */
const GRAIN_OFFSETS = PARTS.map((_, index) => grainOffset(index));

/** The largest wood textures for this device, from the start of the scene. */
const textureCeiling = () =>
  TEXTURE_CEILING[COMPUTER.matches() ? "computer" : "handheld"];

// The wood starts loading as soon as the code of the scene is there.
preloadWood(textureCeiling());

/*
 * Two warnings of three are dropped; everything else three reports goes to
 * the console as before.
 * - fiber 9.8 still makes a THREE.Clock, and three r183 warns that Clock is
 *   deprecated, once per canvas. Remove this when fiber moves to
 *   THREE.Timer.
 * - When the context is lost for good, the section takes the scene down,
 *   and fiber asks the lost context to be lost once more: a lost context
 *   lends no extension, so three reports WEBGL_lose_context as missing.
 *   That would only muddle the warning that names the loss.
 */
const DROPPED_WARNINGS = [
  "THREE.Clock: This module has been deprecated.",
  "THREE.WebGLRenderer: WEBGL_lose_context extension not supported.",
];
setConsoleFunction((type, message, ...params) => {
  if (
    type === "warn" &&
    DROPPED_WARNINGS.some((warning) => message.startsWith(warning))
  ) {
    return;
  }
  console[type](message, ...params);
});

/** A colour token of globals.css, as the page has it. */
const token = (name: string): string =>
  getComputedStyle(document.documentElement)
    .getPropertyValue(`--color-${name}`)
    .trim();

/** The colours of the scene, from the tokens of the design. */
function readColors() {
  return {
    metal: token("linie"),
    light: token("weiss"),
    shadow: token("graphit"),
    ground: token("papier"),
    room: { wall: token("moos"), floor: token("linie") },
  };
}

/**
 * Step 5: the camera goes from above to three quarters at eye level, on a
 * phone nearer the wardrobe than on a computer. On a narrow canvas it
 * widens its field of view at the start, so the scene fits across.
 */
function CameraPath({
  motion,
  phone,
}: {
  motion: WardrobeMotion;
  phone: boolean;
}) {
  const [target] = useState(() => new Vector3());

  useFrame(({ camera, size }) => {
    const canvas = { aspect: size.width / size.height, phone };
    const fov = cameraAt(motion.camera, canvas, camera.position, target);
    if (camera instanceof PerspectiveCamera && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(target);
  });
  return null;
}

/**
 * The one light; it warms in step 5 and casts real shadows into a map of
 * `shadows` pixels a side, none at 0.
 */
function Sun({
  motion,
  color,
  shadows,
}: {
  motion: WardrobeMotion;
  color: string;
  shadows: number;
}) {
  const light = useRef<DirectionalLight>(null);
  const [colors] = useState(() => ({
    white: new Color(color),
    warm: new Color(WARM_LIGHT),
  }));

  useFrame(() => {
    light.current?.color.lerpColors(colors.white, colors.warm, motion.warmth);
  });

  // three makes the map of the shadows only when there is none: one of a
  // new size, or none at all, frees the one there is.
  useLayoutEffect(() => {
    const shadow = light.current?.shadow;
    if (!shadow) return;
    if (shadows > 0) shadow.mapSize.set(shadows, shadows);
    return () => {
      const { map } = shadow;
      if (!map) return;
      map.depthTexture?.dispose();
      map.depthTexture = null;
      map.dispose();
      shadow.map = null;
    };
  }, [shadows]);

  return (
    <directionalLight
      ref={light}
      position={SUN.position}
      intensity={BRIGHTNESS[shadows > 0 ? "shadows" : "plain"].sun}
      castShadow={shadows > 0}
      shadow-bias={SUN.shadow.bias}
      shadow-normalBias={SUN.shadow.normalBias}
      shadow-radius={SUN.shadow.radius}
    >
      <orthographicCamera attach="shadow-camera" args={SUN.shadow.camera} />
    </directionalLight>
  );
}

/**
 * Light from all round without an HDR file, BRIEF.md "Материалы и свет":
 * soft panels (drei's Lightformer) in a scene of their own, drawn once
 * into a cube of `resolution` pixels a side that lights the wardrobe. It
 * does what drei's <Environment> does with children, without the HDR, EXR
 * and gain map loaders that <Environment> brings along: those alone would
 * take the 3D code over its 300 KB budget.
 *
 * The cube is drawn at once. Filtering it for the materials (three's
 * PMREM) is a step of getting the wardrobe ready: `light` gets the
 * function that does it, and the wardrobe calls it when the graphics
 * process has time (prepare.ts).
 */
function Surroundings({
  ground,
  intensity,
  resolution,
  light,
}: {
  ground: string;
  intensity: number;
  resolution: number;
  light: RefObject<Light | null>;
}) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useRef<CubeCamera>(null);
  const [panels] = useState(() => {
    const room = new Scene();
    room.background = new Color(ground).multiplyScalar(ENVIRONMENT.ground);
    return room;
  });
  const [cube] = useState(() => {
    const target = new WebGLCubeRenderTarget(resolution);
    target.texture.type = HalfFloatType;
    return target;
  });

  // After the panels (children) have taken their place and brightness.
  useLayoutEffect(() => {
    camera.current?.update(gl, panels);
    const filter = new PMREMGenerator(gl);
    let filtered: Promise<void> | null = null;
    let gone = false;
    let target: WebGLCubeRenderTarget | null = null;
    const filterOnce: Light = () => {
      filtered ??= filteredLight(gl, filter, cube.texture).then((result) => {
        target = result;
        if (gone) result.dispose();
        else scene.environment = result.texture;
      });
      return filtered;
    };
    light.current = filterOnce;
    return () => {
      gone = true;
      // Only its own: a scene built anew may have put its light there.
      if (light.current === filterOnce) light.current = null;
      scene.environment = null;
      target?.dispose();
      filter.dispose();
    };
  }, [gl, scene, panels, cube, light]);

  useLayoutEffect(() => {
    scene.environmentIntensity = intensity;
  }, [scene, intensity]);

  useEffect(() => () => cube.dispose(), [cube]);

  return createPortal(
    <>
      <Lightformer position={[0, 6, 0]} scale={[10, 10, 1]} intensity={1.2} />
      <Lightformer position={[5, 2.5, 5]} scale={[4, 3, 1]} intensity={2} />
      <Lightformer position={[-6, 2, 1]} scale={[5, 4, 1]} intensity={0.7} />
      <cubeCamera ref={camera} args={[0.1, 100, cube]} />
    </>,
    panels,
  );
}

/** Filters the light all round for the materials, once; see Surroundings. */
type Light = () => Promise<void>;

/**
 * Hears the browser take the WebGL context away and give it back. The
 * listeners go before fiber drops the context itself when the scene is
 * taken down.
 *
 * The scene is then built anew on a new canvas, so the context this one
 * gets back is given up again at once: what the old scene leaves behind is
 * freed while its context is lost, where that does nothing. On the restored
 * context three would delete the textures, buffers and render targets of
 * the lost one, and WebGL warns of each ("object does not belong to this
 * context").
 */
function ContextWatch({
  onLost,
  onRestored,
}: {
  onLost: () => void;
  onRestored: () => void;
}) {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const canvas = gl.domElement;
    const stop = () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", restored);
    };
    function restored() {
      stop();
      // Not three's forceContextLoss: it would keep the extension, and
      // fiber's own call when the scene goes would lose the context twice.
      gl.getContext().getExtension("WEBGL_lose_context")?.loseContext();
      onRestored();
    }
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", restored);
    return stop;
  }, [gl, onLost, onRestored]);
  return null;
}

/**
 * How long at most, in milliseconds, the scene draws on its own to measure
 * its frame rate once its wood is there and it comes into view: a few
 * measures, so it has stepped down where it must before the scroll builds
 * the wardrobe. Nothing moves meanwhile; the same picture is drawn again.
 */
const PROBE_TIME = 3000;

/**
 * A plain frame that takes the graphics process longer than this, in
 * milliseconds, is the first measure of the frame rate itself: fewer than
 * ten frames a second, so the scene steps down at once, on the canvas that
 * is not shown yet, and does not draw on its own to measure itself
 * (PROBE_TIME). That is a device without a graphics card or with a very
 * slow one. Without one the browser waits on the main thread for every
 * frame it shows, and the probe would hold up the scroll towards the scene
 * for seconds.
 */
const SLOW_FRAME = 100;

/**
 * Measures the frame rate of the canvas (quality.ts) and tells it to
 * `onFrameRate`: while the scroll moves the scene, and at first while
 * `probe`, drawing frame after frame on its own until it is in view for
 * PROBE_TIME. Each new `step` of detail is measured afresh. It counts the
 * frames of the page meanwhile, to tell a pause in the scroll from a slow
 * frame — only while the canvas is in the window: elsewhere the scene draws
 * nothing, and a loop of frames would wake the page 60 times a second for
 * nothing (docs/review-s76.md, П6; session 77). Coming back into view
 * starts the measure afresh: the gap is no frame of the scene.
 */
function FrameWatch({
  step,
  probe,
  onFrameRate,
}: {
  step: number;
  probe: boolean;
  onFrameRate: (fps: number) => void;
}) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const [meter] = useState(createFrameMeter);
  const measured = useRef(step);
  const pageFrames = useRef(0);
  const lastFrame = useRef(0);
  const [inView, setInView] = useState(false);
  const probeEnds = useRef<number | null>(null);

  useEffect(() => {
    // A hidden page has no frames: the gap over it is no frame of the scene.
    const restart = () => meter.reset();
    document.addEventListener("visibilitychange", restart);
    return () => document.removeEventListener("visibilitychange", restart);
  }, [meter]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      setInView(entries.some((entry) => entry.isIntersecting));
    });
    observer.observe(gl.domElement);
    return () => observer.disconnect();
  }, [gl]);

  useEffect(() => {
    if (!inView) return;
    meter.reset();
    let frame = requestAnimationFrame(function count() {
      pageFrames.current += 1;
      frame = requestAnimationFrame(count);
    });
    return () => cancelAnimationFrame(frame);
  }, [inView, meter]);

  const probing = probe && inView;
  useEffect(() => {
    if (!probing) return;
    probeEnds.current ??= performance.now() + PROBE_TIME;
    invalidate();
  }, [probing, invalidate]);

  useFrame(() => {
    if (measured.current !== step) {
      measured.current = step;
      meter.reset();
    }
    const now = performance.now();
    const fps = meter.frame(now, pageFrames.current - lastFrame.current);
    lastFrame.current = pageFrames.current;
    if (probing && probeEnds.current !== null && now < probeEnds.current) {
      invalidate();
    }
    if (fps !== null) onFrameRate(fps);
  });
  return null;
}

/**
 * Keeps the scene in step with the page while the scroll moves it: as long
 * as the timeline is catching up with the scroll (`moving`), each frame of
 * the scene asks for the next one.
 *
 * The timeline asks for a frame on every update, from GSAP's own frame of
 * the page. But fiber's loop stops after a frame nobody asked beyond, and a
 * loop that is asked while stopped starts only with the next frame of the
 * page: so the scene drew in every other frame, 30 a second on a screen of
 * 60, and the frame meter, which wants frames one after the other, measured
 * nothing during the scroll (session 71). Asked from inside a frame, fiber
 * keeps its loop going, and the next frame draws what GSAP has moved just
 * before it. Once the timeline has arrived, nothing asks any more: no frame
 * is drawn twice.
 *
 * Only for the scene that is shown, and so is listening to the timeline.
 * While its wood is still loading, the canvas is not seen, and frames one
 * after the other would be measured (FrameWatch) with the hitches of the
 * loading in them: a graphics card would lose detail to a slow network.
 * And a visitor who scrolls on while the scene gets ready would have a
 * canvas nobody sees drawn in full with every frame of the glide (session
 * 76: the last steps wait until the page stands, however long that takes).
 */
function ScrollPace({ timeline }: { timeline: WardrobeTimeline }) {
  const invalidate = useThree((state) => state.invalidate);
  const { moving, onChange } = timeline;

  // Every move of the timeline asks for a frame, and so does coming here:
  // the timeline may have moved since the frame the scene is shown with.
  useEffect(() => {
    invalidate();
    return onChange(invalidate);
  }, [onChange, invalidate]);

  useFrame(() => {
    if (moving()) invalidate();
  });
  return null;
}

/**
 * The scene comes into its canvas in steps, each a task of its own and
 * each while the page stands (atRest): the
 * canvas with its renderer first (making a WebGL context is one call the
 * page waits for), then the light with the light all round, the soft
 * shadows on the floor, the room, and the wardrobe last. All of it in one
 * task held up the page for 85 ms, and the frame the canvas drew of the
 * empty room right after for 70 ms more, its shaders built while the page
 * waited (session 75). No frame is drawn before the wardrobe's first one:
 * by then the graphics process has built the shaders in the background
 * (step 3 of Wardrobe).
 */
const STAGES = { light: 1, shadows: 2, room: 3, wardrobe: 4 } as const;

/**
 * How many parts come into the scene in one task: each board builds its
 * rounded edges and smooth normals as it comes, about 15 ms of work in
 * JavaScript. All 16 at once held up the page for a third of a second,
 * four at a time for 60 to 130 ms (session 75); one at a time no task is
 * longer than a board takes.
 */
const PARTS_PER_TASK = 1;

/**
 * The 16 parts in their materials. It suspends until the textures are
 * loaded, and then gets the wardrobe ready in steps that never hold up the
 * page for long (prepare.ts, BRIEF.md "Загрузка"), all of it on a canvas
 * the section does not show yet:
 * 0. the room without the wardrobe: its shaders are built in the
 *    background, and one frame of it is drawn by hand;
 * 1. the wood goes to the graphics card, one texture per task: each 2K
 *    picture is decoded off the main thread first (decodedAside) and then
 *    copied in; the graphics process builds their smaller copies on its
 *    own;
 * 2. the parts come into the scene, one per task, and no frame is drawn
 *    meanwhile;
 * 3. once the graphics process is done with the wood, the light all
 *    round is filtered for the materials (`light`), and the graphics
 *    process builds the shaders of the parts in the background;
 * 4. the first frame of the wardrobe is drawn, by far the longest of the
 *    scene (shadows and the light all round for the first time), then one
 *    plain frame, which is timed;
 * 5. `onMeasured` hears how long that plain frame took the graphics
 *    process, in milliseconds; after a slow one the scene steps down
 *    (SLOW_FRAME). With the detail it is then shown with (`show`), one
 *    more frame is drawn.
 * Every step waits until the page stands (atRest in prepare.ts): none of
 * them runs while the visitor scrolls.
 * Then `onReady`, and the section shows the canvas. Its frame is drawn by
 * then, so a browser without a graphics card has nothing to wait for when
 * it copies the canvas to the page.
 *
 * Each step runs once for a scene, whatever is rendered meanwhile. A
 * context lost on the way ends the steps without a failure: ContextWatch
 * has the scene built anew.
 */
function Wardrobe({
  motion,
  metal,
  shadows,
  textureSize,
  anisotropy,
  light,
  show,
  onFrames,
  onMeasured,
  onReady,
}: {
  motion: WardrobeMotion;
  metal: string;
  shadows: boolean;
  textureSize: number;
  anisotropy: number;
  light: RefObject<Light | null>;
  show: boolean;
  /** The canvas draws frames from now on: the first one of the wardrobe comes. */
  onFrames: () => void;
  onMeasured: (frameTime: number) => void;
  onReady: () => void;
}) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const advance = useThree((state) => state.advance);
  const setFrameloop = useThree((state) => state.setFrameloop);
  const { materials, textures } = useWardrobeMaterials(
    metal,
    textureSize,
    anisotropy,
  );
  // The textures that are on the graphics card: the parts wait for theirs.
  const [sent, setSent] = useState<readonly Texture[] | null>(null);
  const woodSent = sent === textures;
  // How many of the parts are in the scene.
  const [inScene, setInScene] = useState(0);
  const allInScene = woodSent && inScene >= PARTS.length;
  // What went wrong in a step is thrown while rendering, for the boundary.
  const [failure, setFailure] = useState<{ cause: unknown } | null>(null);
  if (failure) throw failure.cause;
  // Not what a lost context breaks (three builds no shader without one):
  // that is no failure of the scene, it is built anew.
  const fail = useCallback(
    (cause: unknown) => {
      if (!gl.getContext().isContextLost()) setFailure({ cause });
    },
    [gl],
  );
  // The callbacks as they are now: a new one does not start a step again.
  const heard = useRef({ onFrames, onMeasured, onReady });
  useEffect(() => {
    heard.current = { onFrames, onMeasured, onReady };
  });

  useEffect(() => {
    let stopped = false;
    const send = async () => {
      const context = gl.getContext();
      // The room without the wardrobe first, on the canvas nobody sees:
      // its shaders are built in the background and one frame is drawn by
      // hand (the canvas draws none by itself yet). That frame builds what
      // only a frame can, the shaders of the soft shadows on the floor,
      // and the page waits for those while they are built: so not in the
      // first frame of the wardrobe, which has its own to wait for.
      await atRest();
      if (stopped) return;
      await shadersBuilt(gl, scene, camera);
      await graphicsDone(context);
      await atRest();
      if (stopped || context.isContextLost()) return;
      advance(performance.now());
      await graphicsDone(context);
      if (stopped) return;
      for (const texture of textures) {
        // First too: the task that made the canvas has done enough.
        await atRest();
        // A lost context builds the scene anew: nothing more for this one.
        if (stopped || context.isContextLost()) return;
        await decodedAside(texture, () => !stopped);
        if (stopped) return;
        await atRest();
        if (stopped || context.isContextLost()) return;
        gl.initTexture(texture);
      }
      // No frame while the parts come in: each would be drawn in full.
      setFrameloop("never");
      setSent(textures);
    };
    send().catch(fail);
    return () => {
      stopped = true;
    };
  }, [gl, scene, camera, advance, textures, setFrameloop, fail]);

  useEffect(() => {
    if (!woodSent || inScene >= PARTS.length) return;
    let stopped = false;
    atRest().then(() => {
      if (!stopped) setInScene(inScene + PARTS_PER_TASK);
    });
    return () => {
      stopped = true;
    };
  }, [woodSent, inScene]);

  useEffect(() => {
    if (!allInScene) return;
    let stopped = false;
    const draw = async () => {
      const context = gl.getContext();
      // The wood and its smaller copies first: filtering the light asks
      // the graphics process things at once, and with work still waiting
      // there the page would wait for all of it (0.4 s measured).
      await graphicsDone(context);
      await atRest();
      if (stopped || context.isContextLost()) return;
      await light.current?.();
      await atRest();
      if (stopped || context.isContextLost()) return;
      // With the light in place: the shaders of the parts read it.
      await shadersBuilt(gl, scene, camera);
      // What the first frame asks the graphics process is answered at once.
      await graphicsDone(context);
      await atRest();
      if (stopped) return;
      // Here at once, for the frame asked for now, and in the canvas's own
      // setting, which it puts back whenever it renders.
      setFrameloop("demand");
      heard.current.onFrames();
      await frameDrawn(invalidate);
      await graphicsDone(context);
      await atRest();
      if (stopped) return;
      await frameDrawn(invalidate);
      const frameTime = await graphicsDone(context);
      // A context lost meanwhile: the scene is built anew and says so then.
      if (stopped || context.isContextLost()) return;
      heard.current.onMeasured(frameTime);
    };
    draw().catch(fail);
    return () => {
      stopped = true;
      setFrameloop("demand");
    };
  }, [gl, scene, camera, invalidate, setFrameloop, allInScene, light, fail]);

  useEffect(() => {
    if (!show) return;
    let stopped = false;
    const drawShown = async () => {
      const context = gl.getContext();
      // With the detail the scene is shown with: a lighter one changes
      // the canvas, and it comes with `show`, in one rendering.
      await atRest();
      if (stopped) return;
      await frameDrawn(invalidate);
      await graphicsDone(context);
      if (stopped || context.isContextLost()) return;
      heard.current.onReady();
    };
    drawShown().catch(fail);
    return () => {
      stopped = true;
    };
  }, [gl, invalidate, show, fail]);

  if (!woodSent) return null;

  return PARTS.slice(0, inScene).map((part, index) => (
    <Board
      key={part.id}
      part={part}
      motion={motion.parts[index]}
      material={materials[index]}
      grainOffset={GRAIN_OFFSETS[index]}
      shadows={shadows}
    />
  ));
}

/**
 * "Vom Brett zum Schrank": the 16 parts in oak, maple and metal, soft light
 * from all round and one light that warms in step 5, soft shadows on the
 * floor, the room in step 6. A frame is drawn only when the timeline moves.
 * Hidden from assistive technology: the captions next to it tell the steps.
 *
 * It starts sharp, with smooth edges and real shadows from the light, on a
 * phone too (Maxon, session 63), and measures its frame rate: at first
 * for a moment on its own, then while the scroll moves it. Short of about
 * 60 frames a second, it steps down while it runs: fewer pixels, softer
 * shadows, none (quality.ts). The console says where it settled.
 *
 * The canvas is built anew when the browser takes its WebGL context away
 * (BRIEF.md "Запасной вариант", Maxon, session 37): once the context comes
 * back, or after RESTORE_WAIT in view, on a new canvas, one build lighter
 * (quality.ts). So it is when the renderer gets no context. The pin and
 * the timeline stay, so the window keeps its place in the story. After
 * REBUILDS new builds the next setback is the end: the still picture.
 */
export default function WardrobeScene({
  timeline,
  onReady,
  onLost,
  onFailure,
}: WardrobeSceneProps) {
  const { motion } = timeline;
  const [colors] = useState(readColors);
  // Only a phone or tablet starts lighter: a computer of 4 cores still
  // draws the brief's scene, real shadows included.
  const [weak] = useState(() => !COMPUTER.matches() && isWeakDevice(navigator));
  // Kept when the window changes: new textures would hide the wardrobe
  // while they load.
  const [ceiling] = useState(textureCeiling);
  const computer = useSyncExternalStore(
    COMPUTER.subscribe,
    COMPUTER.matches,
    COMPUTER.matches,
  );
  const phone = useSyncExternalStore(
    PHONE.subscribe,
    PHONE.matches,
    PHONE.matches,
  );

  // The number of the build: 0 the first one, then one more per setback.
  const [build, setBuild] = useState(0);
  const builds = useRef(0);
  const [lost, setLost] = useState(false);
  const waiting = useRef(false);

  // Where the build stands on its ladder of details; each build starts at
  // the top of its own, with its wood not yet there and a first measure to
  // take.
  const quality = qualityFor(build, weak);
  const ladder = useMemo(
    () =>
      ladderFor(
        quality.detail,
        DENSITY_CEILING[computer ? "computer" : "handheld"],
        window.devicePixelRatio,
      ),
    [quality, computer],
  );
  const adaptation = useRef<Adaptation>(FIRST_ADAPTATION);
  const [step, setStep] = useState(0);
  const [measuring, setMeasuring] = useState(true);
  const [probing, setProbing] = useState(true);
  // The plain frame of the canvas that is not shown yet has been timed.
  const [measured, setMeasured] = useState(false);
  const [woodThere, setWoodThere] = useState(false);
  // How much of the scene is in the canvas (STAGES), and whether the
  // canvas draws frames yet: none before the first frame of the wardrobe.
  const [stage, setStage] = useState(0);
  const [frames, setFrames] = useState(false);
  const onFrames = useCallback(() => setFrames(true), []);

  useEffect(() => {
    if (stage >= STAGES.wardrobe) return;
    let stopped = false;
    atRest().then(() => {
      if (!stopped) setStage(stage + 1);
    });
    return () => {
      stopped = true;
    };
  }, [stage]);
  const measures = useRef(0);
  const light = useRef<Light | null>(null);

  const onFrameRate = useCallback(
    (fps: number) => {
      const before = adaptation.current;
      const after = adapt(before, fps, ladder.length);
      adaptation.current = after;
      const note = qualityNote(
        before,
        after,
        fps,
        ladder,
        measures.current === 0,
      );
      measures.current += 1;
      if (note) reportQuality(note);
      setStep(after.step);
      setMeasuring(!after.settled);
      // Each step down is measured at once; enough frames end the probe.
      if (after.step <= before.step) setProbing(false);
    },
    [ladder],
  );

  // The plain frame of the canvas that is not shown yet, SLOW_FRAME. The
  // lighter step comes to the scene in the same rendering as `measured`.
  const onMeasured = useCallback(
    (frameTime: number) => {
      if (frameTime > SLOW_FRAME) {
        onFrameRate(1000 / frameTime);
        setProbing(false);
      }
      setMeasured(true);
    },
    [onFrameRate],
  );

  const onWoodThere = useCallback(() => {
    setWoodThere(true);
    onReady();
  }, [onReady]);

  const rebuild = useCallback(
    (reason: SceneSetback, cause?: unknown) => {
      waiting.current = false;
      if (builds.current >= REBUILDS) {
        onFailure(reason, cause);
        return;
      }
      builds.current += 1;
      reportRebuild(reason, builds.current, REBUILDS);
      adaptation.current = FIRST_ADAPTATION;
      measures.current = 0;
      setStep(0);
      setMeasuring(true);
      setProbing(true);
      setMeasured(false);
      setWoodThere(false);
      setStage(0);
      setFrames(false);
      setLost(false);
      setBuild(builds.current);
    },
    [onFailure],
  );

  const onContextLost = useCallback(() => {
    if (builds.current >= REBUILDS) {
      onFailure("context-lost");
      return;
    }
    waiting.current = true;
    setLost(true);
    onLost();
  }, [onFailure, onLost]);

  const buildAgain = useCallback(() => {
    if (waiting.current) rebuild("context-lost");
  }, [rebuild]);

  // A context that does not come back: a new one after a while in view.
  useEffect(() => {
    if (!lost) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wait = () => {
      clearTimeout(timer);
      if (document.visibilityState === "visible") {
        timer = setTimeout(buildAgain, RESTORE_WAIT);
      }
    };
    wait();
    document.addEventListener("visibilitychange", wait);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wait);
    };
  }, [lost, buildAgain]);

  const onCanvasError = useCallback(
    (error: unknown) => {
      if (error instanceof NoContextError) rebuild("no-context", error);
      else onFailure("scene-error", error);
    },
    [rebuild, onFailure],
  );

  const detail = ladder[Math.min(step, ladder.length - 1)];
  const shadows = detail.shadows > 0;
  const brightness = BRIGHTNESS[shadows ? "shadows" : "plain"];

  return (
    <SceneBoundary key={build} onError={onCanvasError}>
      <Canvas
        aria-hidden="true"
        frameloop={frames ? "demand" : "never"}
        resize={MEASURE}
        dpr={[1, detail.density]}
        camera={CAMERA_SETTINGS}
        gl={quality.antialias ? RENDERERS.smooth : RENDERERS.plain}
        onCreated={toneMapNeutral}
        shadows={shadows ? SHADOW_MAP.on : SHADOW_MAP.off}
        style={STYLE}
      >
        <ContextWatch onLost={onContextLost} onRestored={buildAgain} />
        {woodThere ? <ScrollPace timeline={timeline} /> : null}
        {measuring ? (
          <FrameWatch
            step={step}
            probe={probing && woodThere}
            onFrameRate={onFrameRate}
          />
        ) : null}
        <CameraPath motion={motion} phone={phone} />
        {stage >= STAGES.light ? (
          <>
            <Sun
              motion={motion}
              color={colors.light}
              shadows={detail.shadows}
            />
            <Surroundings
              ground={colors.ground}
              intensity={brightness.surroundings}
              resolution={quality.environment}
              light={light}
            />
          </>
        ) : null}
        {stage >= STAGES.shadows ? (
          <ContactShadows
            {...CONTACT_SHADOWS}
            resolution={quality.contactShadows}
            color={colors.shadow}
          />
        ) : null}
        {stage >= STAGES.room ? (
          <Room motion={motion} colors={colors.room} />
        ) : null}
        <Suspense fallback={null}>
          {stage >= STAGES.wardrobe ? (
            <Wardrobe
              motion={motion}
              metal={colors.metal}
              shadows={shadows}
              textureSize={Math.min(quality.textureSize, ceiling)}
              anisotropy={quality.anisotropy}
              light={light}
              show={measured && !woodThere}
              onFrames={onFrames}
              onMeasured={onMeasured}
              onReady={onWoodThere}
            />
          ) : null}
        </Suspense>
      </Canvas>
    </SceneBoundary>
  );
}
