import { CircleAlert } from "lucide-react";
import type { ReactNode } from "react";

export function LoadingCard({ label, hint }: { readonly label: string; readonly hint?: string }) {
  return (
    <div className="panel status-card">
      <progress aria-label={label} />
      <p>
        <strong>{label}</strong>
        {hint}
      </p>
    </div>
  );
}

interface ErrorCardProps {
  readonly title: string;
  readonly children: ReactNode;
  readonly actionLabel: string;
  readonly onAction: () => void;
}

export function ErrorCard({ title, children, actionLabel, onAction }: ErrorCardProps) {
  return (
    <div className="panel status-card" role="alert">
      <CircleAlert aria-hidden className="status-icon" size={28} />
      <p>
        <strong>{title}</strong>
        {children}
      </p>
      <button className="button button-primary" onClick={onAction} type="button">
        {actionLabel}
      </button>
    </div>
  );
}
