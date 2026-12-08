"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="flex flex-col items-center justify-center py-20 text-center">
      <div className="flex size-12 items-center justify-center rounded-full border border-crit-line bg-crit-soft text-crit-fg">
        <TriangleAlert className="size-5" aria-hidden="true" />
      </div>
      <h1 className="mt-5 font-semibold text-fg text-xl tracking-tight">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-fg-muted text-sm">
        The data for this page could not be loaded. Try again, or head back to the portfolio.
      </p>
      {error.digest ? (
        <p className="mt-2 font-mono text-fg-subtle text-xs">Ref: {error.digest}</p>
      ) : null}
      <div className="mt-6 flex gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-fg px-4 font-medium text-bg text-sm transition-opacity hover:opacity-90"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex h-9 items-center rounded-lg border border-line bg-surface px-4 font-medium text-fg text-sm transition-colors hover:bg-surface-2"
        >
          Portfolio
        </Link>
      </div>
    </div>
  );
}
