import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { buildDataset, parseCumulativeCsv } from "../domain/parseArchive";
import type { CovidDataset } from "../domain/types";
import { createArchiveCsv } from "../test/archiveFixture";
import { installFakeWebGl, type FakeWebGl } from "../test/fakeWebGl";
import { getStoryFrames } from "./forms";
import { INITIAL_SCENE, useLights } from "./useLights";

let dataset: CovidDataset;
let gpu: FakeWebGl;
const canvas = document.createElement("canvas");

beforeAll(() => {
  dataset = buildDataset({
    confirmed: parseCumulativeCsv(createArchiveCsv("confirmed")),
    deaths: parseCumulativeCsv(createArchiveCsv("deaths")),
    recovered: parseCumulativeCsv(createArchiveCsv("recovered")),
  });
});
beforeEach(() => {
  gpu = installFakeWebGl();
});

async function start() {
  const hook = renderHook(() => {
    const stage = useLights(dataset, getStoryFrames);
    // The page would do this by placing the canvas.
    stage.canvasRef.current = canvas;
    return stage;
  });
  await waitFor(() => {
    expect(hook.result.current.lights).not.toBeNull();
  });
  return hook.result;
}

const SCENE = { ...INITIAL_SCENE, day: 39, from: "globe", to: "wave", morph: 0.5 } as const;

describe("useLights", () => {
  it("draws only the lights that exist on that day", async () => {
    const result = await start();
    const { lights } = result.current;
    if (!lights) throw new Error("There are no lights.");
    expect(result.current.isSupported).toBe(true);
    expect(lights.unit).toBe(1000);

    act(() => {
      result.current.draw(SCENE);
    });
    expect(gpu.getDrawnCounts()).toContain(lights.count);
    act(() => {
      result.current.redraw({ day: 3 });
    });
    expect(gpu.getDrawnCounts()).toContain(lights.countByDay[3]);
    expect(lights.countByDay[3]).toBeLessThan(lights.count);
  });

  it("keeps a part of the last picture only while something moves", async () => {
    const result = await start();
    act(() => {
      result.current.draw({ ...SCENE, trail: 0.8 });
    });
    expect(gpu.calls.findLast(({ name }) => name === "blendColor")?.args).toEqual([0, 0, 0, 0.8]);
    gpu.calls.length = 0;
    act(() => {
      result.current.redraw({});
    });
    expect(gpu.calls.some(({ name }) => name === "blendColor")).toBe(false);
  });

  it("draws fewer lights where the graphics card takes too long, and says so", async () => {
    const result = await start();
    gpu.cost = 60_000_000;
    act(() => {
      for (let picture = 0; picture < 200; picture += 1) result.current.draw(SCENE);
    });
    await waitFor(() => {
      expect(result.current.lights?.unit).toBeGreaterThan(1000);
    });
  });

  it("starts anew after the system has taken the graphics card away", async () => {
    const result = await start();
    const lost = new Event("webglcontextlost", { cancelable: true });
    canvas.dispatchEvent(lost);
    // Otherwise the browser would never give it back.
    expect(lost.defaultPrevented).toBe(true);
    gpu.calls.length = 0;
    act(() => {
      canvas.dispatchEvent(new Event("webglcontextrestored"));
    });
    await waitFor(() => {
      expect(gpu.calls.some(({ name }) => name === "texImage2D")).toBe(true);
    });
    act(() => {
      result.current.draw(SCENE);
    });
    expect(gpu.getDrawnCounts().length).toBeGreaterThan(2);
  });

  it("explains what is wrong with a program that the graphics card rejects", async () => {
    const { createLightRenderer } = await import("./lightRenderer");
    const context = canvas.getContext("webgl2");
    if (!context) throw new Error("There is no context.");
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      new Proxy(context, {
        get: (target, key) =>
          key === "getProgramParameter"
            ? () => false
            : key === "getAttachedShaders"
              ? () => ["shader"]
              : key === "getShaderInfoLog"
                ? () => "line 7"
                : (Reflect.get(target, key) as unknown),
      }),
    );
    expect(() => createLightRenderer(canvas)).toThrow("line 7");
  });
});
