import type { ReactNode } from "react";

interface PanelHeaderProps {
  readonly title: string;
  readonly description?: ReactNode;
  readonly children?: ReactNode;
}

export function PanelHeader({ title, description, children }: PanelHeaderProps) {
  return (
    <header className="panel-header">
      <div>
        <h2>{title}</h2>
        {description !== undefined && <p>{description}</p>}
      </div>
      {children !== undefined && <div className="panel-controls">{children}</div>}
    </header>
  );
}
