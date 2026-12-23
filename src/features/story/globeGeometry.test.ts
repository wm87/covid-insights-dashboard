import { geoDistance, geoOrthographic } from "d3-geo";
import { describe, expect, it } from "vitest";
import { WORLD_SHAPES } from "../../domain/worldGeometry";
import { GLOBE_SHAPES, GlobeCamera } from "./globeGeometry";

describe("GlobeCamera", () => {
  it("sees every country exactly where D3 projects it", () => {
    const camera = new GlobeCamera();
    for (const [longitude, latitude] of [
      [0, 0],
      [108, 30],
      [-92, 38],
      [170, -60],
    ] as const) {
      camera.lookAt([longitude, latitude]);
      const projection = geoOrthographic()
        .rotate([-longitude, -latitude])
        .scale(1)
        .translate([0, 0]);
      WORLD_SHAPES.forEach(({ center }, index) => {
        camera.project(GLOBE_SHAPES[index]?.center ?? new Float32Array(3), 0);
        const [x = 0, y = 0] = projection([...center]) ?? [];
        const distance = geoDistance([...center], [longitude, latitude]);
        expect(camera.depth).toBeCloseTo(Math.cos(distance), 5);
        if (distance < Math.PI / 2) {
          expect(camera.x).toBeCloseTo(x, 5);
          expect(-camera.y).toBeCloseTo(y, 5);
        }
      });
    }
  });
});

describe("GLOBE_SHAPES", () => {
  it("know how far they extend, so that none is left out at the horizon", () => {
    const russia = WORLD_SHAPES.findIndex(({ country }) => country?.code === "RU");
    const luxembourg = WORLD_SHAPES.findIndex(({ country }) => country?.code === "LU");
    expect(GLOBE_SHAPES[russia]?.reach).toBeGreaterThan(0.6);
    expect(GLOBE_SHAPES[luxembourg]?.reach).toBeLessThan(0.02);
  });
});
