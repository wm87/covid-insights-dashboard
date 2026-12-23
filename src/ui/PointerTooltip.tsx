import type { TooltipPosition } from "../lib/tooltipPosition";

export interface PointerTooltipProps {
  readonly title: string;
  readonly detail: string;
  readonly position: TooltipPosition;
}

/** A visual aid for pointer users. The same values are available as text elsewhere. */
export function PointerTooltip({ title, detail, position }: PointerTooltipProps) {
  return (
    <div
      aria-hidden
      className="tooltip pointer-tooltip"
      data-near-end={position.isNearEnd}
      style={{ insetInlineStart: position.x, insetBlockStart: position.y }}
    >
      <strong>{title}</strong>
      <span>{detail}</span>
    </div>
  );
}
