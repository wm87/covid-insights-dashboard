import { beforeEach, expect, it, vi } from "vitest";
import { WORLD_SHAPES } from "../../domain/worldGeometry";
import { createGlobeRenderer } from "./globeRenderer";

const drawImage = vi.fn<(image: unknown, x: number, y: number, width: number) => void>();
const indexOf = (code: string) => WORLD_SHAPES.findIndex(({ country }) => country?.code === code);

beforeEach(() => {
  const gradient = { addColorStop: () => undefined };
  const context = new Proxy<Record<string, unknown>>(
    { drawImage },
    {
      get: (target, key) =>
        target[String(key)] ??
        (String(key).startsWith("create") ? () => gradient : () => undefined),
      set: () => true,
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
  drawImage.mockReset();
});

/** The first image of every frame is the sphere, the others are lights. */
const getLights = () => drawImage.mock.calls.filter(([, x, y]) => x !== 0 || y !== 0);

function draw(affected: readonly string[], values: Readonly<Record<string, number>> = {}) {
  const canvas = document.createElement("canvas");
  Object.defineProperty(canvas, "clientWidth", { value: 600 });
  const renderer = createGlobeRenderer(canvas);
  renderer?.resize();
  renderer?.draw({
    focus: [10, 50],
    time: 0,
    maximum: 100,
    getValue: (index) => values[WORLD_SHAPES[index]?.country?.code ?? ""] ?? 0,
    isAffected: (index) => affected.some((code) => indexOf(code) === index),
  });
}

it("lights up affected countries on the visible side only", () => {
  draw(["DE", "FR", "NZ"]);
  expect(getLights()).toHaveLength(2);
});

it("makes the light larger where more cases are reported", () => {
  draw(["DE"], { DE: 1 });
  draw(["DE"], { DE: 100 });
  const [few, many] = getLights().map(([, , , width]) => width);
  expect(many).toBeGreaterThan((few ?? 0) * 2);
});
