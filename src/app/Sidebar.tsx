import { Activity, PanelLeftClose, PanelLeftOpen, ShieldCheck } from "lucide-react";
import { useState } from "react";
import type { DashboardState } from "./dashboardState";
import { NAVIGATION } from "./navigation";
import type { UpdateDashboard } from "./useDashboardState";
import { useMediaQuery } from "./useMediaQuery";
import { ViewLink } from "./ViewLink";

interface SidebarProps {
  readonly state: DashboardState;
  readonly update: UpdateDashboard;
}

/** Matches the breakpoint in `layout.css`. */
const NARROW_SCREEN = "(width < 64rem)";

/**
 * Side navigation on wide screens, a slim rail on tablets until somebody widens it. On phones the
 * stylesheet turns the same list into a bottom bar.
 */
export function Sidebar({ state, update }: SidebarProps) {
  const [choice, setChoice] = useState<boolean | null>(null);
  const isNarrow = useMediaQuery(NARROW_SCREEN);
  const isCollapsed = choice ?? isNarrow;
  const ToggleIcon = isCollapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <header className="sidebar" data-collapsed={isCollapsed}>
      <div className="sidebar-header">
        <ViewLink
          aria-label="COVID Insights, zum Start"
          className="brand"
          state={state}
          update={update}
          view="story"
        >
          <span className="brand-mark">
            <Activity aria-hidden size={20} strokeWidth={2.5} />
          </span>
          <span className="brand-name">
            COVID <span>Insights</span>
          </span>
        </ViewLink>
        <button
          aria-controls="primary-navigation"
          aria-expanded={!isCollapsed}
          aria-label="Breite Navigation"
          className="icon-button sidebar-toggle"
          onClick={() => {
            setChoice(!isCollapsed);
          }}
          type="button"
        >
          <ToggleIcon aria-hidden size={18} />
        </button>
      </div>

      <nav aria-label="Hauptnavigation" className="navigation" id="primary-navigation">
        <ul>
          {NAVIGATION.map(({ view, label, icon: Icon, isHiddenOnPhones }) => (
            <li data-hidden-on-phones={isHiddenOnPhones} key={view}>
              <ViewLink
                aria-current={state.view === view ? "page" : undefined}
                state={state}
                update={update}
                view={view}
              >
                <Icon aria-hidden size={18} strokeWidth={1.8} />
                <span className="navigation-label">{label}</span>
              </ViewLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar-note">
        <ShieldCheck aria-hidden size={18} />
        <p>
          <strong>Historisches Archiv</strong>
          Die Zeitreihen enden am 9. März 2023. Es sind keine Echtzeitdaten.
        </p>
        <ViewLink state={state} update={update} view="sources">
          Mehr zu den Daten
        </ViewLink>
      </div>
    </header>
  );
}
