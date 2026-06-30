import type { ReactNode } from "react";
import { statusLabel } from "@/lib/types";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description: string; actions?: ReactNode }) {
  return <header className="page-header"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>{actions ? <div className="page-actions">{actions}</div> : null}</header>;
}

export function Metric({ label, value, note }: { label: string; value: ReactNode; note: string }) {
  return <div className="metric"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>;
}

export function StatusBadge({ value }: { value: string }) {
  const positive = ["active", "ready", "live", "cleared", "registered", "delivered", "signed", "confirmed", "applied", "done", "scheduled", "completed"];
  const blocked = ["blocked", "returned", "paused", "archived", "expired", "terminated", "rejected", "cancelled"];
  const tone = positive.includes(value) ? "green" : blocked.includes(value) ? "red" : "amber";
  return <span className={`status ${tone}`}>{statusLabel(value)}</span>;
}

export function EmptyState({ children }: { children: ReactNode }) { return <div className="empty-state">{children}</div>; }

export function Currency({ value }: { value: number }) {
  return <>{new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value)}</>;
}
