import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { getTooltipPosition } from "../lib/tooltipPosition";
import { PointerTooltip } from "./PointerTooltip";

it("sits at the pointer and opens towards the middle of its container", () => {
  const container = document.createElement("div");
  container.getBoundingClientRect = () => new DOMRect(100, 50, 200, 80);
  const position = getTooltipPosition(container, { clientX: 250, clientY: 60 });
  expect(position).toEqual({ x: 150, y: 10, isNearEnd: true });

  render(<PointerTooltip detail="12" position={position} title="Italien" />);
  expect(screen.getByText("Italien").parentElement).toHaveAttribute("data-near-end", "true");
});
