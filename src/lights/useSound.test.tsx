import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SoundToggle } from "./SoundToggle";
import { getWeeklyLevels, useSound } from "./useSound";

const events: string[] = [];

class FakeParam {
  value = 0;
  setTargetAtTime = vi.fn();
  setValueAtTime = vi.fn();
  linearRampToValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
}
class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  connect = (target: unknown) => target;
  start = () => events.push("start");
  stop = () => events.push("stop");
}
class FakeContext {
  sampleRate = 100;
  currentTime = 1;
  destination = {};
  createBuffer = () => ({ getChannelData: () => new Float32Array(400) });
  close = () => {
    events.push("close");
    return Promise.resolve();
  };
}

function Player() {
  const sound = useSound({
    countByDay: Uint32Array.from({ length: 20 }, (_, day) => day * 100),
    whiteByDay: new Uint32Array(20),
  });
  return (
    <>
      <SoundToggle sound={sound} />
      <button
        onClick={() => {
          sound.play(12.5, true);
        }}
        type="button"
      >
        Weiter
      </button>
    </>
  );
}

beforeEach(() => {
  events.length = 0;
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("sound", () => {
  it("weighs every week against the one with the most", () => {
    const levels = getWeeklyLevels(Uint32Array.from([0, 0, 0, 0, 0, 0, 0, 10, 20, 20]));
    expect([...levels].map((level) => level.toFixed(1))).toEqual([
      "0.0",
      "0.0",
      "0.0",
      "0.0",
      "0.0",
      "0.0",
      "0.0",
      "0.5",
      "1.0",
      "1.0",
    ]);
  });

  it("offers nothing where the browser cannot make sounds", () => {
    render(<Player />);
    expect(screen.queryByRole("button", { name: "Ton" })).not.toBeInTheDocument();
  });

  it("starts only on request, follows the data and falls silent again", async () => {
    vi.stubGlobal("AudioContext", FakeContext);
    for (const name of [
      "GainNode",
      "ConvolverNode",
      "BiquadFilterNode",
      "DynamicsCompressorNode",
      "OscillatorNode",
      "StereoPannerNode",
    ]) {
      vi.stubGlobal(name, FakeNode);
    }
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Player />);
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    expect(events).toEqual([]);

    const toggle = screen.getByRole("button", { name: "Ton" });
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    const voices = events.length;
    expect(voices).toBeGreaterThan(5);
    await user.click(screen.getByRole("button", { name: "Weiter" }));
    // A bell for the lights that have just appeared.
    expect(events.length).toBeGreaterThan(voices);

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(events).toContain("close");
  });
});
