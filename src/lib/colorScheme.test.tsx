import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { SchemeToggle } from "../ui/SchemeToggle";
import { getColorScheme, setColorScheme, startColorScheme } from "./colorScheme";

const KEY = "insights-color-scheme";
const getChoice = () => document.documentElement.dataset["scheme"];
const getBars = () =>
  [...document.querySelectorAll<HTMLMetaElement>("meta[data-scheme]")].map(({ media }) => media);

function setDevice(scheme: "light" | "dark") {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      Object.assign(new EventTarget(), {
        matches: query === "(prefers-color-scheme: dark)" && scheme === "dark",
        media: query,
      }) as MediaQueryList,
  );
}

beforeAll(() => {
  document.head.innerHTML = '<meta data-scheme="light"><meta data-scheme="dark">';
  startColorScheme();
});

beforeEach(() => {
  localStorage.clear();
  setDevice("light");
  setColorScheme("light");
});

describe("light and dark", () => {
  it("follow the device until somebody chooses", () => {
    expect(getColorScheme()).toBe("light");
    setDevice("dark");
    expect(getColorScheme()).toBe("dark");
    expect(getChoice()).toBeUndefined();
    expect(getBars()).toEqual(["(prefers-color-scheme: light)", "(prefers-color-scheme: dark)"]);
  });

  it("remember a choice, and follow the device again after going back", () => {
    setColorScheme("dark");
    expect(getChoice()).toBe("dark");
    expect(localStorage.getItem(KEY)).toBe("dark");
    expect(getBars()).toEqual(["not all", "all"]);
    setColorScheme("light");
    expect(getChoice()).toBeUndefined();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("follow other tabs even while no switch is on the page", () => {
    const report = (key: string | null, newValue: string | null) =>
      window.dispatchEvent(new StorageEvent("storage", { key, newValue }));
    report("something else", "dark");
    expect(getColorScheme()).toBe("light");
    report(KEY, "dark");
    expect(getColorScheme()).toBe("dark");
    report(KEY, "nonsense");
    expect(getColorScheme()).toBe("light");
    report(KEY, "dark");
    // Somebody has cleared everything.
    report(null, null);
    expect(getColorScheme()).toBe("light");
  });

  it("change where the storage is blocked, too", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    setColorScheme("dark");
    expect(getColorScheme()).toBe("dark");
  });
});

it("the switch says what is on, and what a click brings", async () => {
  render(<SchemeToggle />);
  const button = screen.getByRole("button", { name: "Dunkles Design" });
  expect(button).toHaveAttribute("aria-pressed", "false");
  expect(button).toHaveAttribute("title", "Zum dunklen Design wechseln");
  await userEvent.click(button);
  expect(button).toHaveAttribute("aria-pressed", "true");
  expect(button).toHaveAttribute("title", "Zum hellen Design wechseln");
  act(() => {
    setColorScheme("light");
  });
  expect(button).toHaveAttribute("aria-pressed", "false");
});
