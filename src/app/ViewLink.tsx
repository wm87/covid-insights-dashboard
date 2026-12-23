import type { ComponentPropsWithoutRef, MouseEvent } from "react";
import { serializeDashboardState, type DashboardState, type View } from "./dashboardState";
import type { UpdateDashboard } from "./useDashboardState";

interface ViewLinkProps extends Omit<ComponentPropsWithoutRef<"a">, "href" | "onClick"> {
  readonly view: View;
  readonly state: DashboardState;
  readonly update: UpdateDashboard;
}

/** A real link, so that "open in new tab" and copying the address work as expected. */
export function ViewLink({ view, state, update, children, ...props }: ViewLinkProps) {
  const openInPlace = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    update({ view }, { addToHistory: true });
  };
  return (
    <a {...props} href={serializeDashboardState({ ...state, view }) || "./"} onClick={openInPlace}>
      {children}
    </a>
  );
}
