import { Compass } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="flex size-12 items-center justify-center rounded-full border border-line bg-surface text-fg-subtle shadow-card">
        <Compass className="size-5" aria-hidden="true" />
      </div>
      <p className="mt-5 font-medium text-fg-subtle text-xs uppercase tracking-wider">404</p>
      <h1 className="mt-1 font-semibold text-fg text-xl tracking-tight">Page not found</h1>
      <p className="mt-2 max-w-sm text-fg-muted text-sm">
        The page you are looking for does not exist or has moved.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex h-9 items-center rounded-lg bg-fg px-4 font-medium text-bg text-sm transition-opacity hover:opacity-90"
      >
        Back to portfolio
      </Link>
    </div>
  );
}
