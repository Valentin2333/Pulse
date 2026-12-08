function Block({ className }: { className: string }) {
  return <div className={`skeleton ${className}`} />;
}

function HeaderSkeleton() {
  return (
    <div className="mb-6 md:mb-8">
      <Block className="h-8 w-48" />
      <Block className="mt-3 h-4 w-80 max-w-full" />
    </div>
  );
}

export function PortfolioSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading portfolio">
      <HeaderSkeleton />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
            <Block className="h-3.5 w-24" />
            <Block className="mt-4 h-7 w-28" />
            <Block className="mt-3 h-3 w-20" />
          </div>
        ))}
      </div>
      <Block className="mt-10 h-5 w-24" />
      <div className="mt-3 rounded-xl border border-line bg-surface p-4">
        <Block className="h-9 w-full" />
      </div>
      <div className="mt-3 overflow-hidden rounded-xl border border-line bg-surface">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="flex items-center gap-4 border-line border-b px-5 py-4 last:border-b-0"
          >
            <Block className="h-4 w-40" />
            <Block className="ml-auto h-5 w-20" />
            <Block className="hidden h-4 w-16 md:block" />
            <Block className="hidden h-4 w-24 md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PartnerSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading partner">
      <Block className="mb-4 h-4 w-20" />
      <Block className="h-8 w-56" />
      <Block className="mt-3 h-4 w-64 max-w-full" />
      <Block className="mt-5 h-24 w-full rounded-xl" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="flex flex-col gap-6">
          <Block className="h-72 w-full rounded-xl" />
          <div className="grid gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <Block key={i} className="h-64 rounded-xl" />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <Block className="h-48 rounded-xl" />
          <Block className="h-40 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function ListSkeleton({ label, columns = false }: { label: string; columns?: boolean }) {
  return (
    <div role="status" aria-busy="true" aria-label={label}>
      <HeaderSkeleton />
      <div
        className={
          columns
            ? "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
            : "grid grid-cols-1 gap-2.5 xl:grid-cols-2"
        }
      >
        {[0, 1, 2, 3, 4, 5].slice(0, columns ? 4 : 6).map((i) => (
          <Block key={i} className={columns ? "h-80 rounded-xl" : "h-28 rounded-lg"} />
        ))}
      </div>
    </div>
  );
}
