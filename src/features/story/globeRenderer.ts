import type { LonLat } from "../../domain/worldGeometry";
import { interpolateStops, scalePosition, type ColorStops } from "../../lib/color";
import { BORDER_LINES, GLOBE_SHAPES, GlobeCamera, GRATICULE_LINES } from "./globeGeometry";

interface GlobeScene {
  readonly focus: LonLat;
  /** Seconds, drives a slow breathing of the lights. Constant when motion is unwanted. */
  readonly time: number;
  /** Average new cases of the shape's country, `null` where the archive has no own data. */
  readonly getValue: (shapeIndex: number) => number | null;
  /** Whether the country has had a case yet. From then on it carries a light. */
  readonly isAffected: (shapeIndex: number) => boolean;
  readonly maximum: number;
}

export interface GlobeRenderer {
  readonly resize: () => void;
  readonly draw: (scene: GlobeScene) => void;
}

/** From a calm night blue to a warm light. Lightness rises steadily, so it also works in grey. */
const HEAT_STOPS: ColorStops = ["#1d2852", "#4a3aa6", "#a83e92", "#f0705a", "#ffd58a"];
const NO_DATA_COLOR = "#1a2140";
const COLOR_COUNT = 256;
const GLOW_SIZE = 128;
const MAX_PIXEL_RATIO = 2;
const LARGEST_GLOW = 0.3;
const GLOW_OPACITY = 0.8;

const HEAT_COLORS = Array.from({ length: COLOR_COUNT }, (_, index) =>
  interpolateStops(HEAT_STOPS, index / (COLOR_COUNT - 1)),
);
const HORIZON = Math.PI / 2;
/** Points closer than this to the one before are left out. Nobody could tell them apart. */
const SMALLEST_STEP = 0.75;
/** Looks slightly from above, which shows more of the inhabited north. */
const TILT = 0.7;

/** Drawn once and then stamped, which is much cheaper than a gradient per light and frame. */
function createGlow(): HTMLCanvasElement {
  const glow = document.createElement("canvas");
  glow.width = GLOW_SIZE;
  glow.height = GLOW_SIZE;
  const context = glow.getContext("2d");
  if (context) {
    const middle = GLOW_SIZE / 2;
    const gradient = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
    gradient.addColorStop(0, "rgb(255 238 208 / 95%)");
    gradient.addColorStop(0.1, "rgb(255 190 130 / 60%)");
    gradient.addColorStop(0.4, "rgb(240 100 90 / 16%)");
    gradient.addColorStop(1, "rgb(240 96 90 / 0%)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, GLOW_SIZE, GLOW_SIZE);
  }
  return glow;
}

/** Returns `null` where the browser offers no canvas. The story still works as text. */
export function createGlobeRenderer(canvas: HTMLCanvasElement): GlobeRenderer | null {
  const context = canvas.getContext("2d");
  if (!context) return null;

  const camera = new GlobeCamera();
  const glow = createGlow();
  const backdrop = document.createElement("canvas");
  let size = 0;
  let radius = 0;

  /** The sphere never changes, so it is painted once per size and copied into every frame. */
  const paintBackdrop = (ratio: number) => {
    backdrop.width = canvas.width;
    backdrop.height = canvas.height;
    const painter = backdrop.getContext("2d");
    if (!painter) return;
    painter.setTransform(ratio, 0, 0, ratio, 0, 0);
    const middle = size / 2;
    const halo = painter.createRadialGradient(
      middle,
      middle,
      radius * 0.92,
      middle,
      middle,
      middle,
    );
    halo.addColorStop(0, "rgb(122 140 255 / 42%)");
    halo.addColorStop(0.35, "rgb(96 110 240 / 14%)");
    halo.addColorStop(1, "rgb(96 110 240 / 0%)");
    painter.fillStyle = halo;
    painter.fillRect(0, 0, size, size);

    const light = painter.createRadialGradient(
      middle - radius * 0.45,
      middle - radius * 0.5,
      radius * 0.1,
      middle,
      middle,
      radius,
    );
    light.addColorStop(0, "#182350");
    light.addColorStop(0.7, "#0c1330");
    light.addColorStop(1, "#070c20");
    painter.fillStyle = light;
    painter.beginPath();
    painter.arc(middle, middle, radius, 0, 2 * Math.PI);
    painter.fill();
  };

  const traceRing = (ring: Float32Array) => {
    const middle = size / 2;
    let lastX = Infinity;
    let lastY = Infinity;
    for (let offset = 0; offset < ring.length; offset += 3) {
      camera.project(ring, offset);
      // Points on the far side move to the edge, so that shapes end at the horizon.
      const scale = camera.depth < 0 ? radius / Math.hypot(camera.x, camera.y) : radius;
      const x = middle + camera.x * scale;
      const y = middle - camera.y * scale;
      if (Math.abs(x - lastX) + Math.abs(y - lastY) < SMALLEST_STEP) continue;
      if (lastX === Infinity) context.moveTo(x, y);
      else context.lineTo(x, y);
      lastX = x;
      lastY = y;
    }
    context.closePath();
  };

  const strokeLines = (lines: readonly Float32Array[]) => {
    const middle = size / 2;
    context.beginPath();
    for (const line of lines) {
      let isDrawing = false;
      let lastX = 0;
      let lastY = 0;
      for (let offset = 0; offset < line.length; offset += 3) {
        camera.project(line, offset);
        if (camera.depth < 0) {
          isDrawing = false;
          continue;
        }
        const x = middle + camera.x * radius;
        const y = middle - camera.y * radius;
        if (!isDrawing) context.moveTo(x, y);
        else if (Math.abs(x - lastX) + Math.abs(y - lastY) < SMALLEST_STEP) continue;
        else context.lineTo(x, y);
        isDrawing = true;
        lastX = x;
        lastY = y;
      }
    }
    context.stroke();
  };

  return {
    resize() {
      size = canvas.clientWidth;
      const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
      canvas.width = Math.round(size * ratio);
      canvas.height = Math.round(size * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      radius = size * 0.42;
      paintBackdrop(ratio);
    },
    draw({ focus: [longitude, latitude], time, getValue, isAffected, maximum }) {
      if (size === 0) return;
      camera.lookAt([longitude, latitude * TILT]);
      context.clearRect(0, 0, size, size);
      context.drawImage(backdrop, 0, 0, size, size);

      context.strokeStyle = "rgb(140 156 255 / 9%)";
      context.lineWidth = 0.5;
      strokeLines(GRATICULE_LINES);

      const views = GLOBE_SHAPES.map(({ center }) => {
        camera.project(center, 0);
        const { x, y, depth } = camera;
        return { x, y, depth, distance: Math.acos(Math.min(1, Math.max(-1, depth))) };
      });
      const values = GLOBE_SHAPES.map(({ rings, reach }, index) => {
        const value = getValue(index);
        const heat = value === null ? 0 : scalePosition(value, maximum, true);
        context.fillStyle =
          value === null
            ? NO_DATA_COLOR
            : (HEAT_COLORS[Math.round(heat * (COLOR_COUNT - 1))] ?? NO_DATA_COLOR);
        if ((views[index]?.distance ?? HORIZON) - reach < HORIZON) {
          context.beginPath();
          rings.forEach(traceRing);
          context.fill();
        }
        return value ?? 0;
      });

      context.strokeStyle = "rgb(190 200 255 / 20%)";
      context.lineWidth = 0.7;
      strokeLines(BORDER_LINES);

      // Unlike adding up, this keeps neighbours apart where many lights meet.
      context.globalCompositeOperation = "screen";
      values.forEach((value, index) => {
        const view = views[index];
        if (!view || view.depth <= 0 || !isAffected(index)) return;
        const strength = maximum > 0 ? Math.sqrt(value / maximum) : 0;
        const breath = 1 + 0.05 * Math.sin(time * 2 + index);
        const extent = radius * (0.035 + LARGEST_GLOW * strength) * breath;
        // Lights fade towards the edge instead of popping in and out.
        context.globalAlpha = GLOW_OPACITY * Math.min(1, view.depth * 2.5);
        context.drawImage(
          glow,
          size / 2 + view.x * radius - extent,
          size / 2 - view.y * radius - extent,
          extent * 2,
          extent * 2,
        );
      });
      context.globalAlpha = 1;
      context.globalCompositeOperation = "source-over";
    },
  };
}
