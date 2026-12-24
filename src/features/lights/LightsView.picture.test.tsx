import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../app/App";
import { getFormFrames } from "../../lights/forms";
import { findFixtureCsv } from "../../test/archiveFixture";
import { installFakeWebGl } from "../../test/fakeWebGl";

const SIZE = { width: 1200, height: 800 };

async function open(search: string) {
  window.history.replaceState(null, "", `/${search}`);
  const { container } = render(<App />);
  await screen.findByText("1 Licht:", undefined, { timeout: 10_000 });
  const canvas = container.querySelector("canvas");
  if (!canvas) throw new Error("There is no canvas.");
  return { canvas, container, user: userEvent.setup() };
}

/** Without motion the lights are where they belong at once. */
const stopMotion = () => {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (media) =>
      Object.assign(new EventTarget(), {
        matches: media.includes("reduced-motion"),
        media,
      }) as MediaQueryList,
  );
};

beforeEach(() => {
  installFakeWebGl(SIZE);
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) => Promise.resolve(new Response(findFixtureCsv(url)))),
  );
});

describe("the picture of the lights", () => {
  it("names the discs, and a click chooses the country", async () => {
    stopMotion();
    const { canvas, container } = await open("?view=lights");
    const label = await waitFor(() => {
      const found = [...container.querySelectorAll<HTMLElement>(".light-name")].find(
        ({ textContent }) => textContent === "USA",
      );
      if (!found) throw new Error("The label is missing.");
      return found;
    });
    const point = {
      clientX: Number.parseFloat(label.style.insetInlineStart),
      clientY: Number.parseFloat(label.style.insetBlockStart),
    };
    fireEvent.pointerMove(canvas, point);
    expect(container.querySelector(".pointer-tooltip")).toHaveTextContent("USA");
    fireEvent.pointerDown(canvas, point);
    fireEvent.pointerUp(canvas, point);
    expect(window.location.search).toContain("country=US");
    expect(screen.getByText(/^USA: /)).toBeVisible();
    fireEvent.pointerLeave(canvas);
    expect(container.querySelector(".pointer-tooltip")).toBeNull();
  });

  it("answers a click on the wave with the day", async () => {
    stopMotion();
    const { canvas, container } = await open("?view=lights&form=wave");
    await waitFor(() => {
      expect(container.querySelector(".light-year")).toHaveTextContent("2021");
    });
    const room = { left: 32, right: SIZE.width - 32, top: 88, bottom: SIZE.height - 204 };
    const { wave } = getFormFrames(room, SIZE);
    const point = { clientX: wave.x + wave.width * 0.51, clientY: wave.y - 20 };
    fireEvent.pointerMove(canvas, point);
    expect(container.querySelector(".pointer-tooltip")).toHaveTextContent("neue Fälle");
    fireEvent.pointerDown(canvas, point);
    fireEvent.pointerUp(canvas, point);
    expect(screen.getByRole("slider", { name: "Tag" })).toHaveValue("20");
  });

  it("flies from form to form while moving", async () => {
    const { user } = await open("?view=lights&form=globe");
    await user.click(screen.getByRole("button", { name: "Welle" }));
    // The years appear once the lights have arrived.
    await waitFor(
      () => {
        expect(document.querySelector(".light-year")).not.toBeNull();
      },
      { timeout: 15_000 },
    );
  });

  it("can be saved together with a caption", async () => {
    stopMotion();
    const { user } = await open("?view=lights&country=DE");
    const save = vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback) => {
      callback(new Blob());
    });
    URL.createObjectURL = vi.fn(() => "blob:picture");
    URL.revokeObjectURL = vi.fn();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);
    await user.click(screen.getByRole("button", { name: "Bild speichern" }));
    expect(save).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
  });
});

describe("the film with lights", () => {
  it("explains what a light means and leads to the free view", async () => {
    stopMotion();
    const { user } = await open("");
    expect(screen.getByRole("heading", { name: "Es beginnt leise" })).toBeVisible();
    for (let chapter = 0; chapter < 6; chapter += 1) {
      await user.click(screen.getByRole("button", { name: "Nächstes Kapitel" }));
    }
    expect(screen.getByText(/Vor dir liegen alle Fälle als Meer/)).toBeVisible();
    await user.click(screen.getByRole("link", { name: "Lichter selbst formen" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Lichtermeer" })).toBeVisible();
  });
});
