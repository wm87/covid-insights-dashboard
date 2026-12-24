import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../app/App";
import { formatDate } from "../../lib/format";
import { findFixtureCsv } from "../../test/archiveFixture";
import { CHAPTERS } from "./chapters";

function preferStillness(isPreferred: boolean) {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (media) =>
      Object.assign(new EventTarget(), {
        media,
        matches: media.includes("reduced-motion") && isPreferred,
      }) as MediaQueryList,
  );
}

const getFigure = (name: string) => screen.getByText(name).nextElementSibling?.textContent;

beforeEach(() => {
  vi.stubGlobal("fetch", (url: string) => Promise.resolve(new Response(findFixtureCsv(url))));
});

describe("the story", () => {
  it("opens the site and leads to the overview", async () => {
    preferStillness(true);
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Es beginnt leise" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Drei Jahre");
    await userEvent.click(screen.getByRole("link", { name: "Selbst erkunden" }));
    expect(window.location.search).toBe("?view=overview");
    expect(await screen.findByRole("heading", { name: "Die Welt auf einen Blick" })).toBeVisible();
  });

  it("waits for people who prefer stillness, and steps through chapters", async () => {
    preferStillness(true);
    render(<App />);
    const next = await screen.findByRole("button", { name: "Nächstes Kapitel" });
    expect(screen.getByRole("button", { name: "Abspielen" })).toBeVisible();
    expect(getFigure("Betroffene Länder")).toBe("10");
    expect(screen.getByRole("button", { name: "Vorheriges Kapitel" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    for (let index = 0; index < 8; index += 1) await userEvent.click(next);
    expect(screen.getByRole("heading", { name: "Die Aufzeichnung endet" })).toBeVisible();
    expect(screen.getByText("Kapitel 7 von 7")).toBeVisible();
    expect(next).toHaveAttribute("aria-disabled", "true");
  });

  it("follows the slider", async () => {
    preferStillness(true);
    render(<App />);
    const slider = await screen.findByRole("slider", { name: "Zeitpunkt" });
    fireEvent.change(slider, { target: { value: "36" } });
    expect(slider).toHaveAttribute("aria-valuetext", "31. Aug. 2021");
    expect(screen.getByText("Stand")).toHaveTextContent("Stand 31. Aug. 2021");
    expect(getFigure("Betroffene Länder")).toBe("11");
  });

  it("keeps the date of the chapter while the date of the figures moves on", async () => {
    preferStillness(true);
    render(<App />);
    const slider = await screen.findByRole("slider", { name: "Zeitpunkt" });
    fireEvent.change(slider, { target: { value: "10" } });
    const { textContent: title } = screen.getByRole("heading", { level: 2 });
    const date = CHAPTERS.find((chapter) => chapter.title === title)?.date ?? "";
    expect(screen.getByText(formatDate(date))).toBeVisible();
    expect(screen.getByText("Stand")).toHaveTextContent("Stand 5. Aug. 2021");
  });

  it("plays by itself, can be stopped, and offers a second showing at the end", async () => {
    preferStillness(false);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      render(<App />);
      const pause = await screen.findByRole("button", { name: "Anhalten" });
      // The button is there a moment before the story asks for its first frame.
      await waitFor(() => {
        expect(vi.getTimerCount()).toBeGreaterThan(0);
      });
      act(() => {
        vi.advanceTimersByTime(12_000);
      });
      expect(screen.queryByRole("heading", { name: "Es beginnt leise" })).not.toBeInTheDocument();
      fireEvent.click(pause);
      const position = screen.getByText(/^Kapitel/).textContent;
      act(() => {
        vi.advanceTimersByTime(30_000);
      });
      expect(screen.getByText(/^Kapitel/)).toHaveTextContent(position);
      fireEvent.click(screen.getByRole("button", { name: "Abspielen" }));
      act(() => {
        vi.advanceTimersByTime(120_000);
      });
      fireEvent.click(screen.getByRole("button", { name: "Noch einmal ansehen" }));
      expect(screen.getByText("Kapitel 1 von 7")).toBeVisible();
    } finally {
      vi.useRealTimers();
    }
  });

  it("explains a failed download on the stage", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal("fetch", () => Promise.resolve(new Response(null, { status: 404 })));
    render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent("HTTP 404");
    expect(screen.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
