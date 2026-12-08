import Link from "next/link";

/** Original "Pulse" mark: a rounded tile with a heartbeat-style line. */
export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className} focusable="false">
      <rect width="32" height="32" rx="8" fill="#2563eb" />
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

export function Logo() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 rounded-md text-fg"
      aria-label="Pulse – Portfolio overview"
    >
      <LogoMark />
      <span className="font-semibold text-[15px] tracking-tight">Pulse</span>
    </Link>
  );
}
