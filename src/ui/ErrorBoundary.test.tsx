import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ErrorBoundary } from "./ErrorBoundary";

it("replaces a crashed view with the fallback", () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const Broken = () => {
    throw new Error("broken");
  };
  render(
    <ErrorBoundary fallback={<p>Ersatz</p>}>
      <Broken />
    </ErrorBoundary>,
  );
  expect(screen.getByText("Ersatz")).toBeVisible();
});
