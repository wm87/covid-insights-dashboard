import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { findFixtureCsv } from "../test/archiveFixture";
import { App } from "./App";

const fetchMock = vi.fn<(url: string) => Promise<Response>>();

const setSearch = (search: string) => {
  window.history.replaceState(null, "", `/${search}`);
};

async function openDashboard(search = "?view=overview") {
  setSearch(search);
  render(<App />);
  await waitFor(() => {
    expect(screen.getByRole("combobox", { name: "Kennzahl" })).toBeEnabled();
  });
  return userEvent.setup();
}

const getCard = (title: string) => {
  const card = screen.getByRole("heading", { level: 2, name: title }).closest("article");
  if (!card) throw new Error(`No card with the title ${title}`);
  return within(card);
};

beforeEach(() => {
  fetchMock
    .mockReset()
    .mockImplementation((url) => Promise.resolve(new Response(findFixtureCsv(url))));
  vi.stubGlobal("fetch", fetchMock);
});

describe("loading", () => {
  beforeEach(() => {
    setSearch("?view=overview");
  });

  it("explains a failure and recovers on request", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    fetchMock.mockImplementation(() => Promise.resolve(new Response(null, { status: 404 })));
    render(<App />);
    expect(screen.getByRole("progressbar")).toHaveAccessibleName(
      "Historische Daten werden geladen",
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("HTTP 404");

    fetchMock.mockImplementation((url) => Promise.resolve(new Response(findFixtureCsv(url))));
    await userEvent.click(screen.getByRole("button", { name: "Erneut versuchen" }));
    expect(await screen.findByRole("heading", { name: "Bestätigte Fälle" })).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps the reload button in reach while loading, without loading twice", async () => {
    fetchMock.mockImplementation(() => new Promise(() => undefined));
    render(<App />);
    const reload = screen.getByRole("button", { name: "Daten neu laden" });
    reload.focus();
    expect(reload).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(reload).toHaveAttribute("aria-disabled", "true");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("keeps the loaded data when a reload fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const user = await openDashboard();
    fetchMock.mockImplementation(() => Promise.resolve(new Response(null, { status: 404 })));
    await user.click(screen.getByRole("button", { name: "Daten neu laden" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("bleiben sichtbar");
    expect(screen.getByRole("heading", { name: "Bestätigte Fälle" })).toBeVisible();
  });
});

describe("overview", () => {
  it("shows unreported recoveries as unknown and names the last report", async () => {
    await openDashboard("?country=DE");
    const recovered = getCard("Genesene");
    expect(recovered.getByText("k. A.")).toBeVisible();
    expect(recovered.getByText(/^Zuletzt .* am 4\. Aug\. 2021$/)).toBeVisible();
    expect(getCard("Bestätigte Fälle").getByTitle("274.000")).toBeVisible();
  });

  it("does not mistake countries without cases for a worldwide report", async () => {
    await openDashboard();
    expect(getCard("Genesene").getByText("k. A.")).toBeVisible();
    expect(getCard("Genesene").getByText(/^Zuletzt .* am 4\. Aug\. 2021$/)).toBeVisible();
  });

  it("offers the 7-day average for daily counts only", async () => {
    const user = await openDashboard();
    const average = { name: "7-Tage-Mittel" };
    expect(screen.queryByRole("checkbox", average)).not.toBeInTheDocument();
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Kennzahl" }),
      "Neue Fälle pro Tag",
    );
    await user.click(screen.getByRole("checkbox", average));
    expect(window.location.search).toBe("?metric=newConfirmed&average=off");
  });

  it("says so when a country never reported recoveries", async () => {
    await openDashboard("?country=SE");
    expect(getCard("Genesene").getByText("Im Archiv nie gemeldet")).toBeVisible();
  });

  it("shows a downward correction as a decrease", async () => {
    await openDashboard("?country=DE&to=2021-08-20");
    expect(getCard("Bestätigte Fälle").getByText(/weniger als am Vortag/)).toBeVisible();
  });

  it("selects a country from the ranking and clears it again", async () => {
    const user = await openDashboard();
    const entry = screen.getByRole("button", { name: /Indien/ });
    await user.click(entry);
    expect(window.location.search).toBe("?country=IN");
    expect(screen.getByRole("combobox", { name: "Land" })).toHaveDisplayValue("Indien");
    await user.click(entry);
    expect(window.location.search).toBe("?view=overview");
  });
});

describe("filters", () => {
  it("applies country, metric and end date, and drops defaults from the address", async () => {
    const user = await openDashboard();
    await user.selectOptions(screen.getByRole("combobox", { name: "Land" }), "Frankreich");
    await user.selectOptions(screen.getByRole("combobox", { name: "Kennzahl" }), "Aktive Fälle");
    fireEvent.change(screen.getByLabelText("Bis"), { target: { value: "2021-08-01" } });
    expect(window.location.search).toBe("?metric=active&country=FR&to=2021-08-01");
    expect(screen.getByRole("heading", { name: "Aktive Fälle: Frankreich" })).toBeVisible();

    await user.selectOptions(screen.getByRole("combobox", { name: "Land" }), "Weltweit");
    fireEvent.change(screen.getByLabelText("Bis"), { target: { value: "2021-09-03" } });
    expect(window.location.search).toBe("?metric=active");
  });

  it("ignores half-typed dates and applies valid ones", async () => {
    await openDashboard();
    const from = screen.getByLabelText("Von");
    fireEvent.change(from, { target: { value: "0002-08-01" } });
    expect(window.location.search).toBe("?view=overview");
    fireEvent.blur(from);
    expect(from).toHaveValue("2021-07-26");
    fireEvent.change(from, { target: { value: "2021-08-01" } });
    expect(window.location.search).toBe("?from=2021-08-01");
  });

  it("corrects a period outside the archive instead of showing zeros", async () => {
    await openDashboard("?to=2030-01-01");
    expect(screen.getByLabelText("Bis")).toHaveValue("2021-09-03");
    expect(getCard("Todesfälle").queryByText("0")).not.toBeInTheDocument();
  });

  it("exports the selection as CSV", async () => {
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => "blob:csv");
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);
    const user = await openDashboard("?country=KR&from=2021-09-02");
    await user.click(screen.getByRole("button", { name: "Als CSV exportieren" }));

    expect(click.mock.contexts[0]).toHaveProperty(
      "download",
      "covid-insights-kr-2021-09-02-2021-09-03.csv",
    );
    const content = await createObjectURL.mock.calls[0]?.[0].text();
    expect(content?.split("\r\n")).toHaveLength(3);
    expect(content).toContain('"Korea, South"');
  });
});

describe("navigation", () => {
  it("changes address, title and focus, and supports the back button", async () => {
    const user = await openDashboard();
    const entries = window.history.length;
    await user.selectOptions(screen.getByRole("combobox", { name: "Land" }), "Deutschland");
    expect(window.history).toHaveLength(entries);
    await user.click(screen.getByRole("link", { name: "Länder" }));
    expect(window.history).toHaveLength(entries + 1);
    expect(window.location.search).toBe("?view=countries&country=DE");
    expect(document.title).toBe("Ländervergleich · COVID Insights");
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Länder" })).toHaveAttribute("aria-current", "page");

    act(() => {
      window.history.back();
    });
    expect(await screen.findByRole("heading", { level: 1, name: "Übersicht" })).toBeVisible();
  });

  it("leaves modified clicks to the browser", async () => {
    await openDashboard();
    const link = screen.getByRole("link", { name: "Verlauf" });
    expect(link).toHaveAttribute("href", "?view=trends");
    link.addEventListener("click", (event) => {
      event.preventDefault();
    });
    fireEvent.click(link, { ctrlKey: true });
    expect(window.location.search).toBe("?view=overview");
  });

  it.each([
    ["wide", false, "true", "false"],
    ["narrow", true, "false", "true"],
  ])("starts to suit a %s screen and follows the toggle", async (_, matches, before, after) => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (media) => Object.assign(new EventTarget(), { matches, media }) as MediaQueryList,
    );
    const user = await openDashboard();
    const toggle = screen.getByRole("button", { name: "Breite Navigation" });
    expect(toggle).toHaveAttribute("aria-expanded", before);
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", after);
  });

  it("explains where the data comes from", async () => {
    await openDashboard("?view=sources");
    expect(await screen.findByRole("heading", { name: "Methodik und Grenzen" })).toBeVisible();
    expect(screen.getByText("26. Juli 2021")).toBeVisible();
  });
});

describe("countries", () => {
  it("keeps the real rank while searching", async () => {
    const user = await openDashboard("?view=countries");
    await user.type(screen.getByRole("searchbox", { name: "Land suchen" }), "deutsch");
    const items = screen.getAllByRole("listitem").filter((item) => item.hasAttribute("value"));
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveAttribute("value", "5");
    await user.type(screen.getByRole("searchbox", { name: "Land suchen" }), "xyz");
    expect(screen.getByText("Kein passendes Land gefunden.")).toBeVisible();
  });

  it("counts countries without a report instead of ranking them", async () => {
    await openDashboard("?view=countries&metric=recovered&to=2021-08-01");
    expect(screen.getByRole("status")).toHaveTextContent("9 von 9");
    expect(screen.getByRole("status")).toHaveTextContent("2 ohne Meldung");
  });
});

describe("trends", () => {
  it("adds and removes countries without moving the others", async () => {
    const user = await openDashboard("?view=trends");
    await user.click(screen.getByText(/Länder wählen/));
    await user.click(screen.getByRole("checkbox", { name: "Indien" }));
    expect(new URLSearchParams(window.location.search).get("compare")).toBe("US,,BR,DE,FR");
    await user.type(screen.getByRole("searchbox", { name: "Vergleichsland suchen" }), "schwed");
    await user.click(screen.getByRole("checkbox", { name: "Schweden" }));
    expect(new URLSearchParams(window.location.search).get("compare")).toBe("US,SE,BR,DE,FR");

    await user.keyboard("{Escape}");
    expect(screen.getByText(/Länder wählen/).closest("details")).not.toHaveAttribute("open");
  });

  it("asks for a selection when the comparison is empty", async () => {
    await openDashboard("?view=trends&compare=");
    expect(screen.getByText(/Wähle mindestens ein Land/)).toBeVisible();
  });

  it("offers the month-end values of all continents as a table", async () => {
    const user = await openDashboard("?view=trends");
    await user.click(screen.getByRole("button", { name: "Kontinente" }));
    await user.click(screen.getByText("Als Tabelle anzeigen"));
    const table = screen.getByRole("table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual([
      "Datum",
      "Afrika",
      "Asien",
      "Europa",
      "Nordamerika",
      "Ozeanien",
      "Südamerika",
      "Schiffe und Sportereignisse",
    ]);
    expect(
      within(table)
        .getAllByRole("rowheader")
        .map((cell) => cell.textContent),
    ).toEqual(["31. Juli 2021", "31. Aug. 2021", "3. Sept. 2021"]);
  });
});

describe("heatmap", () => {
  it("is a real table and highlights the selected country", async () => {
    const user = await openDashboard("?view=heatmap");
    const table = await screen.findByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(12);
    await user.click(within(table).getByRole("button", { name: "Kosovo" }));
    expect(window.location.search).toContain("country=XK");
    expect(within(table).getByRole("button", { name: "Kosovo" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("shows the value under the pointer and changes palette and scale", async () => {
    const user = await openDashboard("?view=heatmap");
    const [cell] = within(await screen.findByRole("table")).getAllByRole("cell");
    if (!cell) throw new Error("The heatmap has no cells.");
    const logarithmic = cell.style.getPropertyValue("--cell");
    expect(logarithmic).toMatch(/^rgb/);
    fireEvent.pointerMove(cell);
    expect(screen.getByText(/^USA, /)).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Logarithmische Skala" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Farbschema" }), "Inferno");
    expect(cell.style.getPropertyValue("--cell")).not.toBe(logarithmic);
  });
});

describe("map", () => {
  const getShape = (key: string) => {
    const shape = document.querySelector(`[data-shape="${key}"]`);
    if (!shape) throw new Error(`No shape ${key}`);
    return shape;
  };

  it("selects countries and explains shapes without data", async () => {
    await openDashboard("?view=map");
    await screen.findByRole("img", { name: /^Weltkarte: Bestätigte Fälle/ });
    fireEvent.click(getShape("728"));
    expect(window.location.search).toContain("country=SS");
    fireEvent.pointerMove(getShape("304"));
    expect(screen.getByText("im Archiv nicht einzeln erfasst")).toBeInTheDocument();
    fireEvent.pointerMove(getShape("276"));
    expect(screen.getByText("274.000")).toBeInTheDocument();
  });

  it("draws points and continents", async () => {
    const user = await openDashboard("?view=map");
    await user.click(await screen.findByRole("button", { name: "Kreise" }));
    expect(document.querySelectorAll("circle[data-shape]").length).toBeGreaterThan(5);
    await user.click(screen.getByRole("button", { name: "Heatmap" }));
    await user.click(screen.getByRole("button", { name: "Kontinente" }));
    expect(screen.getByText("Nordamerika")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Flächen" }));
    expect(screen.getByText(/^Die Flächenfarbe zeigt den Kontinent/)).toBeVisible();
  });

  it("plays from the first to the last day and then stops", async () => {
    await openDashboard("?view=map");
    const slider = await screen.findByRole("slider", { name: "Datum auf der Karte" });
    vi.useFakeTimers();
    try {
      fireEvent.click(screen.getByRole("button", { name: "Abspielen" }));
      expect(slider).toHaveAttribute("aria-valuetext", "26. Juli 2021");
      act(() => {
        vi.advanceTimersByTime(700);
      });
      expect(slider).toHaveAttribute("aria-valuetext", "25. Aug. 2021");
      act(() => {
        vi.advanceTimersByTime(700);
      });
      expect(slider).toHaveAttribute("aria-valuetext", "3. Sept. 2021");
      expect(screen.getByRole("button", { name: "Abspielen" })).toBeVisible();
      fireEvent.change(slider, { target: { value: "0" } });
      expect(slider).toHaveAttribute("aria-valuetext", "26. Juli 2021");
    } finally {
      vi.useRealTimers();
    }
  });
});
