import { cn } from "./cn";

/** Hairline. Decorative by default; pass `decorative={false}` for a semantic separator. */
export function Separator({
  orientation = "horizontal",
  decorative = true,
  className,
}: {
  orientation?: "horizontal" | "vertical";
  decorative?: boolean;
  className?: string;
}) {
  const classes = cn(
    "shrink-0 bg-line",
    orientation === "horizontal" ? "h-px w-full" : "h-full min-h-4 w-px self-stretch",
    className,
  );
  if (decorative) return <div role="none" className={classes} />;
  return <hr aria-orientation={orientation} className={cn("m-0 border-0", classes)} />;
}
