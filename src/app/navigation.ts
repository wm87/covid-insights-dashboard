import {
  ChartColumn,
  FileText,
  Grid3x3,
  LayoutDashboard,
  Map as MapIcon,
  Orbit,
  Sparkles,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import type { View } from "./dashboardState";

interface NavigationItem {
  readonly view: View;
  /** Short enough for the bottom bar of a phone. */
  readonly label: string;
  readonly title: string;
  readonly icon: LucideIcon;
  /** The bottom bar of a phone has no room left. There the start leads to it. */
  readonly isHiddenOnPhones?: boolean;
}

export const NAVIGATION: readonly NavigationItem[] = [
  { view: "story", label: "Start", title: "Drei Jahre, die alle betrafen", icon: Orbit },
  {
    view: "lights",
    label: "Lichter",
    title: "Lichtermeer",
    icon: Sparkles,
    isHiddenOnPhones: true,
  },
  { view: "overview", label: "Übersicht", title: "Übersicht", icon: LayoutDashboard },
  { view: "trends", label: "Verlauf", title: "Zeitverlauf", icon: TrendingUp },
  { view: "heatmap", label: "Heatmap", title: "Heatmap", icon: Grid3x3 },
  { view: "map", label: "Karte", title: "Ausbreitungskarte", icon: MapIcon },
  { view: "countries", label: "Länder", title: "Ländervergleich", icon: ChartColumn },
  { view: "sources", label: "Quellen", title: "Daten und Quellen", icon: FileText },
];

export function getViewTitle(view: View): string {
  return NAVIGATION.find((item) => item.view === view)?.title ?? "";
}
