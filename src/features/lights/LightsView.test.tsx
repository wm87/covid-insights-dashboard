import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../app/App";
import { findFixtureCsv } from "../../test/archiveFixture";

async function openLights(search = "") {
  window.history.replaceState(null, "", `/?view=lights${search}`);
  render(<App />);
  await screen.findByRole("group", { name: "Form der Lichter" });
  return userEvent.setup();
}

const getSlider = () => screen.getByRole("slider", { name: "Tag" });

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => Promise.resolve(new Response(findFixtureCsv(url)))),
  );
});

// There is no graphics card in these tests. Everything except the picture has to work without it.
describe("the lights", () => {
  it("say in words what the picture shows", async () => {
    const user = await openLights("&country=DE&to=2021-08-10");
    expect(screen.getByRole("heading", { level: 1, name: "Lichtermeer" })).toBeVisible();
    expect(screen.getByText(/^Deutschland: .* bis zum 10\. Aug\. 2021/)).toBeVisible();
    expect(getSlider()).toHaveAttribute("aria-valuetext", "10. Aug. 2021");
    expect(screen.getByText(/kann die Lichter nicht zeichnen/)).toBeVisible();
    // A number of lights that nobody can see would only confuse.
    expect(screen.queryByText(/^\d+ Lichter$/)).not.toBeInTheDocument();
    expect(screen.queryByText("1 Licht:")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Welle" }));
    expect(screen.getByText(/Von links nach rechts vergeht die Zeit/)).toBeVisible();
    expect(window.location.search).toContain("form=wave");
    await user.selectOptions(screen.getByRole("combobox", { name: "Land" }), "Weltweit");
    expect(screen.getByText(/^Weltweit: /)).toBeVisible();
  });

  it("keep the chosen day in the address", async () => {
    await openLights();
    fireEvent.change(getSlider(), { target: { value: "5" } });
    expect(getSlider()).toHaveAttribute("aria-valuetext", "31. Juli 2021");
    await waitFor(() => {
      expect(window.location.search).toContain("to=2021-07-31");
    });
    expect(getSlider()).toHaveValue("5");
  });

  it("let the time pass from the beginning, and stop on request", async () => {
    const user = await openLights();
    await user.click(screen.getByRole("button", { name: "Zeit abspielen" }));
    const pause = screen.getByRole("button", { name: "Anhalten" });
    await waitFor(() => {
      expect(Number(getSlider().getAttribute("value"))).toBeLessThan(39);
    });
    await user.click(pause);
    expect(screen.getByRole("button", { name: "Zeit abspielen" })).toBeVisible();
  });

  it("stand still when somebody wants that", async () => {
    const user = await openLights();
    const motion = screen.getByRole("button", { name: "Bewegung" });
    expect(motion).toHaveAttribute("aria-pressed", "true");
    await user.click(motion);
    expect(motion).toHaveAttribute("aria-pressed", "false");
    await user.click(screen.getByRole("button", { name: "Meer" }));
    expect(screen.getByText(/Alle Lichter zusammen/)).toBeVisible();
  });
});
