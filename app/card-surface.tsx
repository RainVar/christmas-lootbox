import type { ReactNode } from "react";

export default function CardSurface({ labelledBy, children }: { labelledBy: string; children: ReactNode }) {
  return (
    <div className="card-surface">
      <section className="card" aria-labelledby={labelledBy}>{children}</section>
    </div>
  );
}
