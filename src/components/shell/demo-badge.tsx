import { FlaskConical } from "lucide-react";

export function DemoBadge({ className = "" }: { className?: string }) {
  return (
    <span
      data-testid="demo-badge"
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-warn-line bg-warn-soft px-2 py-0.5 font-medium text-[11px] text-warn-fg leading-5 ${className}`}
    >
      <FlaskConical className="size-3" aria-hidden="true" strokeWidth={2.25} />
      Demo – simulated data
    </span>
  );
}
