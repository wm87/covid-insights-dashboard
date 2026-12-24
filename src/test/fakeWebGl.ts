import { vi } from "vitest";

interface Call {
  readonly name: string;
  readonly args: readonly unknown[];
}

export interface FakeWebGl {
  readonly calls: Call[];
  /** Nanoseconds that every picture seems to take. */
  cost: number;
  /** The numbers of points and corners in the last picture. */
  readonly getDrawnCounts: () => unknown[];
}

/**
 * Pretends to be a graphics card, because there is none in these tests. It accepts everything and
 * remembers it. Whether the picture is right can only be seen in the browser tests.
 */
export function installFakeWebGl(size = { width: 1200, height: 800 }): FakeWebGl {
  const fake: FakeWebGl = {
    calls: [],
    cost: 1_000_000,
    getDrawnCounts: () => {
      const start = fake.calls.findLastIndex(({ name }) => name === "beginQuery");
      return fake.calls
        .slice(start)
        .filter(({ name }) => name === "drawArrays")
        .map(({ args }) => args[2]);
    },
  };
  const results: Record<string, (...args: unknown[]) => unknown> = {
    getExtension: () => ({ loseContext: () => undefined }),
    getParameter: () => "",
    getProgramParameter: () => true,
    getQueryParameter: (_, name) => (name === "QUERY_RESULT" ? fake.cost : true),
    getUniformLocation: (_, name) => name,
    isContextLost: () => false,
  };
  const context = new Proxy(
    {},
    {
      get: (_, key) => {
        const name = String(key);
        if (/^[A-Z][A-Z0-9_]+$/.test(name)) return name;
        return (...args: unknown[]) => {
          fake.calls.push({ name, args });
          return name in results ? results[name]?.(...args) : {};
        };
      },
    },
  );
  const flat = {
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((type: string) =>
    type === "webgl2" ? context : flat) as unknown as HTMLCanvasElement["getContext"]);
  vi.spyOn(HTMLCanvasElement.prototype, "clientWidth", "get").mockReturnValue(size.width);
  vi.spyOn(HTMLCanvasElement.prototype, "clientHeight", "get").mockReturnValue(size.height);
  vi.spyOn(HTMLCanvasElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, size.width, size.height),
  );
  vi.stubGlobal(
    "ResizeObserver",
    class implements ResizeObserver {
      private readonly callback: ResizeObserverCallback;
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
      }
      observe(): void {
        this.callback([], this);
      }
      unobserve = () => undefined;
      disconnect = () => undefined;
    },
  );
  return fake;
}
