import Link from "next/link";
import { cn } from "@/components/ui/cn";

/** Original "Pulse" mark: a rounded tile with a heartbeat-style line. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("size-7 shrink-0", className)}
      focusable="false"
    >
      <rect width="32" height="32" rx="8" fill="#2a62df" />
      <path d="M0 8a8 8 0 0 1 8-8h16a8 8 0 0 1 8 8v8H0z" fill="#fff" fillOpacity="0.08" />
      <rect
        x="0.5"
        y="0.5"
        width="31"
        height="31"
        rx="7.5"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.14"
      />
      <path
        d="M6 17h5l2.5-6 4 11 3-8 1.5 3H26"
        fill="none"
        stroke="#fff"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({
  hideWordmark = false,
  className,
}: {
  hideWordmark?: boolean;
  className?: string;
}) {
  return (
    <Link
      href="/"
      className={cn("focus-ring inline-flex items-center gap-2.5 rounded-md text-fg", className)}
      aria-label="Pulse – My Day"
    >
      <LogoMark />
      {hideWordmark ? null : (
        <span className="font-semibold text-[15px] tracking-tight">Pulse</span>
      )}
    </Link>
  );
}
