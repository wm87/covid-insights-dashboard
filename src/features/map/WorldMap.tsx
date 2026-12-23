import { useState, type PointerEvent } from "react";
import type { Country } from "../../domain/countries";
import type { Observation } from "../../domain/types";
import { formatNumber } from "../../lib/format";
import { getTooltipPosition } from "../../lib/tooltipPosition";
import { PointerTooltip, type PointerTooltipProps } from "../../ui/PointerTooltip";
import { GRATICULE_PATH, MAP_HEIGHT, MAP_SHAPES, MAP_WIDTH, SPHERE_PATH } from "./mapShapes";

export type MapLayer = "areas" | "bubbles" | "heat";

interface WorldMapProps {
  readonly description: string;
  readonly layer: MapLayer;
  readonly selectedCode: string | null;
  readonly maximum: number;
  readonly getValue: (country: Country) => Observation;
  readonly getFill: (country: Country) => string | null;
  readonly getPointFill: (value: number) => string;
  readonly onSelect: (code: string | null) => void;
}

const LARGEST_RADIUS = 26;

/**
 * An image with a text description. Clicking is a shortcut for the country filter above, which
 * keyboard and screen reader users can use instead of 177 tab stops.
 */
export function WorldMap({
  description,
  layer,
  selectedCode,
  maximum,
  getValue,
  getFill,
  getPointFill,
  onSelect,
}: WorldMapProps) {
  const [hovered, setHovered] = useState<PointerTooltipProps | null>(null);

  const findShape = (target: EventTarget) => {
    const key = (target as Element).closest<SVGElement>("[data-shape]")?.dataset["shape"];
    return MAP_SHAPES.find((shape) => shape.key === key);
  };

  const showShape = (event: PointerEvent<SVGSVGElement>) => {
    const shape = findShape(event.target);
    setHovered(
      shape
        ? {
            title: shape.name,
            detail: shape.country
              ? formatNumber(getValue(shape.country))
              : "im Archiv nicht einzeln erfasst",
            position: getTooltipPosition(event.currentTarget, event),
          }
        : null,
    );
  };

  return (
    <div className="tooltip-anchor world-map">
      <svg
        aria-label={description}
        onClick={({ target }) => {
          const code = findShape(target)?.country?.code;
          if (code) onSelect(code === selectedCode ? null : code);
        }}
        onPointerLeave={() => {
          setHovered(null);
        }}
        onPointerMove={showShape}
        role="img"
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
      >
        <path className="map-sphere" d={SPHERE_PATH} />
        <path className="map-graticule" d={GRATICULE_PATH} />
        {MAP_SHAPES.map(({ key, path, country }) => (
          <path
            className="map-country"
            d={path}
            data-selectable={country ? "" : undefined}
            data-selected={selectedCode !== null && country?.code === selectedCode ? "" : undefined}
            data-shape={key}
            key={key}
            style={{ fill: (country && getFill(country)) ?? undefined }}
          />
        ))}
        {layer !== "areas" && (
          <g className={layer === "heat" ? "map-heat" : "map-bubbles"}>
            {MAP_SHAPES.map(({ key, center: [x, y], country }) => {
              const value = country ? getValue(country) : null;
              if (value === null || value <= 0) return null;
              return (
                <circle
                  cx={x}
                  cy={y}
                  data-shape={key}
                  key={key}
                  r={Math.max(1.5, Math.sqrt(value / maximum) * LARGEST_RADIUS)}
                  style={{ fill: getPointFill(value) }}
                />
              );
            })}
          </g>
        )}
      </svg>
      {hovered && <PointerTooltip {...hovered} />}
    </div>
  );
}
