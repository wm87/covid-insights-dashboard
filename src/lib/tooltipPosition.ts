export interface TooltipPosition {
  readonly x: number;
  readonly y: number;
  readonly isNearEnd: boolean;
}

/** Position of the pointer inside an element, for a tooltip that is anchored to it. */
export function getTooltipPosition(
  container: Element,
  pointer: { readonly clientX: number; readonly clientY: number },
): TooltipPosition {
  const box = container.getBoundingClientRect();
  const x = pointer.clientX - box.left;
  return { x, y: pointer.clientY - box.top, isNearEnd: x > box.width / 2 };
}
