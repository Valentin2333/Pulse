import { SearchX } from "lucide-react";
import Link from "next/link";

export default function PartnerNotFound() {
  return (
    <div
      className="flex flex-col items-center justify-center py-20 text-center"
      data-testid="partner-not-found"
    >
      <div className="flex size-12 items-center justify-center rounded-full border border-line bg-surface text-fg-subtle shadow-card">
        <SearchX className="size-5" aria-hidden="true" />
      </div>
      <h1 className="mt-5 font-semibold text-fg text-xl tracking-tight">Partner not found</h1>
      <p className="mt-2 max-w-sm text-fg-muted text-sm">
        We couldn’t find a partner with that id. It may have been removed, or the link is mistyped.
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
