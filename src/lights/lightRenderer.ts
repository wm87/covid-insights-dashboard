import type { LonLat } from "../domain/types";
import { SCENE_FORMS, type FormFrames, type SceneForm } from "./forms";
import { NEVER, type Lights } from "./lights";
import { createLandDots } from "./places";
import {
  BLUR_FRAGMENT_SHADER,
  FINAL_FRAGMENT_SHADER,
  LIGHT_FRAGMENT_SHADER,
  LIGHT_VERTEX_SHADER,
  SCREEN_VERTEX_SHADER,
  SHRINK_FRAGMENT_SHADER,
} from "./shaders";

export interface LightScene {
  /** Index of the day, falls between two days while time is passing. */
  readonly day: number;
  /** Seconds of gentle motion. Constant when nothing should move. */
  readonly motion: number;
  readonly from: SceneForm;
  readonly to: SceneForm;
  /** How far the lights are on their way, 0 to 1. */
  readonly morph: number;
  /** The place on the globe that faces the viewer. */
  readonly focus: LonLat;
  /** Index of the highlighted country within `Lights.countries`. */
  readonly selected: number | null;
  readonly pointer: { readonly x: number; readonly y: number; readonly strength: number } | null;
  /** How much of the last picture stays, 0 to 1. Draws tails behind moving lights. */
  readonly trail: number;
}

export interface LightRenderer {
  readonly setLights: (lights: Lights) => void;
  /** `maxPixels` limits the work. The browser enlarges a smaller picture to fill the stage. */
  readonly resize: (frames: FormFrames, maxPixels: number) => void;
  readonly draw: (scene: LightScene) => void;
  /** Milliseconds the graphics card needed for a recent picture, `null` where it does not tell. */
  readonly getCost: () => number | null;
  readonly dispose: () => void;
}

const MAX_PIXEL_RATIO = 2;
const GLOW_SCALE = 4;
const HAZE_SCALE = 14;
/**
 * How much of its light a form shows, for a form of this surface. On a smaller screen the lights lie
 * closer together and would otherwise turn into a single white area.
 */
const EXPOSURES: Record<SceneForm, { readonly gain: number; readonly surface: number }> = {
  globe: { gain: 0.2, surface: 370 ** 2 },
  map: { gain: 0.24, surface: 190 ** 2 },
  wave: { gain: 0.05, surface: 750 * 360 },
  countries: { gain: 0.1, surface: 165 ** 2 },
  sea: { gain: 0.75, surface: 1280 * 430 },
  stars: { gain: 1, surface: 1280 * 760 },
};
/** Looks slightly from above, which shows more of the inhabited north. */
const TILT = 0.7;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const mix = (start: number, end: number, share: number) => start + (end - start) * share;

function createContext(canvas: HTMLCanvasElement): WebGL2RenderingContext | null {
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    powerPreference: "high-performance",
  });
  // Only this kind of buffer can hold a hundred lights on one pixel.
  return gl?.getExtension("EXT_color_buffer_float") ? gl : null;
}

export type LightSupport = "none" | "slow" | "full";

/** Tries it out once on a canvas nobody sees. `slow` means that the processor has to do the work. */
export function detectLightSupport(): LightSupport {
  const gl = createContext(document.createElement("canvas"));
  if (!gl) return "none";
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const name = String(gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return /swiftshader|llvmpipe|software|basic render/i.test(name) ? "slow" : "full";
}

function createProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) continue;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    const logs = gl.getAttachedShaders(program)?.map((shader) => gl.getShaderInfoLog(shader));
    throw new Error(`The lights cannot be drawn: ${logs?.join(" ") ?? ""}`);
  }
  const locations = new Map<string, WebGLUniformLocation | null>();
  return {
    use: () => {
      gl.useProgram(program);
    },
    at: (name: string) => {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
      return locations.get(name) ?? null;
    },
  };
}

interface Target {
  readonly texture: WebGLTexture;
  readonly buffer: WebGLFramebuffer;
  width: number;
  height: number;
}

function createTarget(gl: WebGL2RenderingContext): Target {
  const texture = gl.createTexture();
  const buffer = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  for (const [name, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ] as const) {
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  }
  return { texture, buffer, width: 0, height: 0 };
}

function resizeTarget(gl: WebGL2RenderingContext, target: Target, width: number, height: number) {
  target.width = Math.max(1, Math.round(width));
  target.height = Math.max(1, Math.round(height));
  gl.bindTexture(gl.TEXTURE_2D, target.texture);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA16F,
    target.width,
    target.height,
    0,
    gl.RGBA,
    gl.HALF_FLOAT,
    null,
  );
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
}

/** The parts of `EXT_disjoint_timer_query_webgl2` that are needed here. */
interface TimerExtension {
  readonly TIME_ELAPSED_EXT: number;
  readonly GPU_DISJOINT_EXT: number;
}

/**
 * Measures the work of the graphics card alone. The pace of the pictures would also suffer from
 * other programs, and fewer lights would not help against those.
 */
function createClock(gl: WebGL2RenderingContext) {
  const extension = gl.getExtension("EXT_disjoint_timer_query_webgl2") as TimerExtension | null;
  if (!extension) return null;
  const query = gl.createQuery();
  let state: "idle" | "measuring" | "waiting" = "idle";
  let isMeasuring = false;
  let cost: number | null = null;
  return {
    start() {
      if (state !== "idle") return;
      gl.beginQuery(extension.TIME_ELAPSED_EXT, query);
      state = "measuring";
      isMeasuring = true;
    },
    stop() {
      if (!isMeasuring) return;
      gl.endQuery(extension.TIME_ELAPSED_EXT);
      isMeasuring = false;
      state = "waiting";
    },
    read(): number | null {
      if (state === "waiting" && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
        const isDisjoint = Boolean(gl.getParameter(extension.GPU_DISJOINT_EXT));
        if (!isDisjoint) cost = Number(gl.getQueryParameter(query, gl.QUERY_RESULT)) / 1_000_000;
        state = "idle";
      }
      return cost;
    },
  };
}

interface LightBuffers {
  readonly array: WebGLVertexArrayObject;
  readonly count: number;
}

type LightArrays = Pick<Lights, "places" | "waves" | "discs" | "moments">;

function createBuffers(gl: WebGL2RenderingContext, arrays: LightArrays): LightBuffers {
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  const attributes = [
    { data: arrays.places, size: 2, type: gl.SHORT, isShare: true },
    { data: arrays.waves, size: 2, type: gl.UNSIGNED_SHORT, isShare: true },
    { data: arrays.discs, size: 2, type: gl.SHORT, isShare: true },
    { data: arrays.moments, size: 4, type: gl.UNSIGNED_SHORT, isShare: false },
  ];
  attributes.forEach(({ data, size, type, isShare }, location) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, type, isShare, 0, 0);
  });
  gl.bindVertexArray(null);
  return { array, count: arrays.places.length / 2 };
}

/** The dark continents. Their dots light up a little once the country has had its first case. */
function createLand(gl: WebGL2RenderingContext, lights: Lights | null): LightBuffers {
  const dots = createLandDots();
  const firstCases = new Map(
    lights?.countries.map(({ country, firstCase }) => [country.archiveName, firstCase]),
  );
  const places = new Int16Array(dots.length * 2);
  const moments = new Uint16Array(dots.length * 4);
  dots.forEach(({ place: [longitude, latitude], country }, index) => {
    places[index * 2] = Math.round((longitude / 180) * 32_767);
    places[index * 2 + 1] = Math.round((latitude / 90) * 32_767);
    moments[index * 4] = (country === null ? undefined : firstCases.get(country)) ?? NEVER;
    moments[index * 4 + 1] = NEVER;
    moments[index * 4 + 2] = NEVER;
  });
  const nothing = new Int16Array(dots.length * 2);
  return createBuffers(gl, { places, moments, discs: nothing, waves: new Uint16Array(nothing) });
}

/** Rows of the turned axes: right, up and towards the viewer. */
function getTurn([longitude, latitude]: LonLat): Float32Array {
  const lambda = toRadians(longitude);
  const phi = toRadians(latitude * TILT);
  const [sinLambda, cosLambda] = [Math.sin(lambda), Math.cos(lambda)];
  const [sinPhi, cosPhi] = [Math.sin(phi), Math.cos(phi)];
  // Column by column, as the graphics card expects it.
  return new Float32Array([
    ...[-sinLambda, -sinPhi * cosLambda, cosPhi * cosLambda],
    ...[cosLambda, -sinPhi * sinLambda, cosPhi * sinLambda],
    ...[0, cosPhi, sinPhi],
  ]);
}

/** Returns `null` where the graphics card or the browser cannot do it. */
export function createLightRenderer(canvas: HTMLCanvasElement): LightRenderer | null {
  const gl = createContext(canvas);
  if (!gl) return null;

  const lightProgram = createProgram(gl, LIGHT_VERTEX_SHADER, LIGHT_FRAGMENT_SHADER);
  const shrinkProgram = createProgram(gl, SCREEN_VERTEX_SHADER, SHRINK_FRAGMENT_SHADER);
  const blurProgram = createProgram(gl, SCREEN_VERTEX_SHADER, BLUR_FRAGMENT_SHADER);
  const finalProgram = createProgram(gl, SCREEN_VERTEX_SHADER, FINAL_FRAGMENT_SHADER);
  const scene = createTarget(gl);
  const glow = [createTarget(gl), createTarget(gl)] as const;
  const haze = [createTarget(gl), createTarget(gl)] as const;
  const countries = gl.createTexture();
  const screen = gl.createVertexArray();
  let land = createLand(gl, null);
  let lights: { readonly data: Lights; readonly buffers: LightBuffers } | null = null;
  let frames: FormFrames | null = null;
  const clock = createClock(gl);
  let stage = { width: 0, height: 0, ratio: 1 };

  const bindTexture = (slot: number, texture: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(gl.TEXTURE_2D, texture);
  };
  const aimAt = ({ buffer, width, height }: Target) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.viewport(0, 0, width, height);
  };
  /** Leaves the softened picture in the first of the two targets. */
  const soften = (source: Target, [first, second]: readonly [Target, Target]) => {
    shrinkProgram.use();
    aimAt(first);
    bindTexture(0, source.texture);
    gl.uniform2f(shrinkProgram.at("u_step"), 1 / source.width, 1 / source.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    blurProgram.use();
    for (const [from, to, x, y] of [
      [first, second, 1, 0],
      [second, first, 0, 1],
    ] as const) {
      aimAt(to);
      bindTexture(0, from.texture);
      gl.uniform2f(blurProgram.at("u_step"), x / to.width, y / to.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };

  const drawLights = (
    current: FormFrames,
    { day, motion, from, to, morph, focus, selected, pointer, trail }: LightScene,
  ) => {
    lightProgram.use();
    gl.uniform2f(lightProgram.at("u_stage"), stage.width, stage.height);
    gl.uniform1f(lightProgram.at("u_ratio"), stage.ratio);
    gl.uniform1f(lightProgram.at("u_day"), day);
    gl.uniform1f(lightProgram.at("u_days"), lights?.data.dayCount ?? 1);
    gl.uniform1f(lightProgram.at("u_motion"), motion);
    gl.uniform1i(lightProgram.at("u_from"), SCENE_FORMS.indexOf(from));
    gl.uniform1i(lightProgram.at("u_to"), SCENE_FORMS.indexOf(to));
    gl.uniform1f(lightProgram.at("u_morph"), morph);
    gl.uniform4fv(
      lightProgram.at("u_frames"),
      SCENE_FORMS.flatMap((form) => {
        const { x, y, width, height } = current[form];
        return [x, y, width, height];
      }),
    );
    gl.uniformMatrix3fv(lightProgram.at("u_turn"), false, getTurn(focus));
    gl.uniform1f(lightProgram.at("u_selected"), selected ?? -1);
    gl.uniform3f(
      lightProgram.at("u_pointer"),
      pointer?.x ?? 0,
      pointer?.y ?? 0,
      pointer?.strength ?? 0,
    );
    gl.uniform1i(lightProgram.at("u_countries"), 0);
    bindTexture(0, countries);

    const share = 1 - trail;
    gl.uniform1f(lightProgram.at("u_share"), share);
    gl.uniform1f(lightProgram.at("u_gain"), 1);
    gl.uniform1i(lightProgram.at("u_isLand"), 1);
    gl.uniform1f(lightProgram.at("u_size"), Math.max(1.5, current.globe.width / 260));
    gl.bindVertexArray(land.array);
    gl.drawArrays(gl.POINTS, 0, land.count);

    if (!lights) return;
    const { data, buffers } = lights;
    // Fewer lights stand for more people each, so each of them has to shine brighter.
    const scale = data.unit / 1000;
    gl.uniform1i(lightProgram.at("u_isLand"), 0);
    const count = data.countByDay[Math.floor(day)] ?? 0;
    // The very first lights are few. They may be larger, so that nobody misses them.
    const early = 1 + 1.7 / (1 + (count * scale) / 9000);
    gl.uniform1f(lightProgram.at("u_size"), 1.7 * Math.min(1.7, scale ** 0.22) * early);
    const getGain = (form: SceneForm) => {
      const { gain, surface } = EXPOSURES[form];
      return (gain * current[form].width * current[form].height) / surface;
    };
    gl.uniform1f(lightProgram.at("u_gain"), mix(getGain(from), getGain(to), morph) * scale);
    gl.bindVertexArray(buffers.array);
    gl.drawArrays(gl.POINTS, 0, count);
  };

  return {
    setLights(data) {
      lights = { data, buffers: createBuffers(gl, data) };
      land = createLand(gl, data);
      bindTexture(0, countries);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA32F,
        Math.max(1, data.countries.length),
        1,
        0,
        gl.RGBA,
        gl.FLOAT,
        new Float32Array(
          data.countries.flatMap(({ disc, firstCase }) => [disc.x, disc.y, disc.radius, firstCase]),
        ),
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    },
    resize(nextFrames, maxPixels) {
      frames = nextFrames;
      const { clientWidth: width, clientHeight: height } = canvas;
      if (width === 0 || height === 0) return;
      const ratio = Math.min(
        window.devicePixelRatio,
        MAX_PIXEL_RATIO,
        Math.sqrt(maxPixels / (width * height)),
      );
      stage = { width, height, ratio };
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      resizeTarget(gl, scene, canvas.width, canvas.height);
      for (const target of glow) {
        resizeTarget(gl, target, canvas.width / GLOW_SCALE, canvas.height / GLOW_SCALE);
      }
      for (const target of haze) {
        resizeTarget(gl, target, canvas.width / HAZE_SCALE, canvas.height / HAZE_SCALE);
      }
    },
    draw(next) {
      if (!frames || stage.width === 0 || gl.isContextLost()) return;
      clock?.start();
      aimAt(scene);
      gl.enable(gl.BLEND);
      if (next.trail > 0) {
        // Dims what is there instead of clearing it.
        blurProgram.use();
        gl.bindVertexArray(screen);
        gl.blendColor(0, 0, 0, next.trail);
        gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA);
        bindTexture(0, glow[0].texture);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      } else {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.blendFunc(gl.ONE, gl.ONE);
      drawLights(frames, next);
      gl.disable(gl.BLEND);

      gl.bindVertexArray(screen);
      soften(scene, glow);
      soften(glow[0], haze);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      finalProgram.use();
      bindTexture(0, scene.texture);
      bindTexture(1, glow[0].texture);
      bindTexture(2, haze[0].texture);
      gl.uniform1i(finalProgram.at("u_lights"), 0);
      gl.uniform1i(finalProgram.at("u_glow"), 1);
      gl.uniform1i(finalProgram.at("u_haze"), 2);
      gl.uniform2f(finalProgram.at("u_stage"), stage.width, stage.height);
      const isGlobe = (form: SceneForm) => (form === "globe" ? 1 : 0);
      const { x, y, width } = frames.globe;
      const presence = mix(isGlobe(next.from), isGlobe(next.to), next.morph);
      gl.uniform4f(finalProgram.at("u_globe"), x, y, width, presence);
      gl.uniform1f(finalProgram.at("u_exposure"), 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      clock?.stop();
    },
    getCost: () => clock?.read() ?? null,
    dispose() {
      // Gives the memory back at once, unless the same canvas is about to be used again.
      setTimeout(() => {
        if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
      });
    },
  };
}
