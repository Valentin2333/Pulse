import { FlaskConical } from "lucide-react";
import { cn } from "@/components/ui/cn";

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      data-testid="demo-badge"
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-warning-line bg-warning-soft px-2 py-0.5 font-medium text-[11px] text-warning-fg leading-4",
        className,
      )}
    >
      <FlaskConical className="size-3" aria-hidden="true" strokeWidth={2.25} />
      Demo – simulated data
    </span>
  );
}
