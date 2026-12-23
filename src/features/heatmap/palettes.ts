import type { ColorStops } from "../../lib/color";

/** Perceptually uniform palettes of matplotlib, each reduced to evenly spaced stops. */
export const HEATMAP_PALETTES = {
  Viridis: ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"],
  Plasma: ["#0d0887", "#7e03a8", "#cc4778", "#f89540", "#f0f921"],
  Cividis: ["#00204c", "#414d6b", "#7d7c78", "#bcae6c", "#fee838"],
  Inferno: ["#000004", "#57106e", "#bc3754", "#f98e09", "#fcffa4"],
} as const satisfies Record<string, ColorStops>;

export type PaletteName = keyof typeof HEATMAP_PALETTES;

export const PALETTE_NAMES = Object.keys(HEATMAP_PALETTES) as PaletteName[];
