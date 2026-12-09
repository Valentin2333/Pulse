import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

const ids = (n: number, prefix: string) => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

function Header({ toggle = true }: { toggle?: boolean }) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div>
        <Skeleton className="h-8 w-44" />
        <Skeleton className="mt-3 h-4 w-96 max-w-full" />
      </div>
      {toggle ? <Skeleton className="h-8 w-52 rounded-lg" /> : null}
    </div>
  );
}

function Tiles({ count, className }: { count: number; className: string }) {
  return (
    <div className={className}>
      {ids(count, "t").map((id) => (
        <div key={id} className="rounded-xl border border-line bg-surface p-4 sm:p-5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="mt-3 h-7 w-24" />
          <Skeleton className="mt-2.5 h-3 w-28" />
        </div>
      ))}
    </div>
  );
}

function Tabs({ count }: { count: number }) {
  return (
    <div className="mb-4 flex gap-5 border-line border-b pb-3">
      {ids(count, "tab").map((id) => (
        <Skeleton key={id} className="h-4 w-20" />
      ))}
    </div>
  );
}

function Rows({ count }: { count: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      {ids(count, "r").map((id) => (
        <div
          key={id}
          className="flex items-center gap-4 border-line-subtle border-b px-5 py-3.5 last:border-b-0"
        >
          <Skeleton className="size-8 rounded-lg" />
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="ml-auto h-5 w-20" />
          <Skeleton className="hidden h-4 w-16 md:block" />
          <Skeleton className="hidden h-4 w-24 md:block" />
        </div>
      ))}
    </div>
  );
}

export function PortfolioListSkeleton() {
  return (
    <LoadingRegion label="Loading partners">
      <Header />
      <Tiles count={5} className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5 xl:gap-4" />
      <div className="mt-8 md:mt-10">
        <Tabs count={5} />
        <Skeleton className="mb-3 h-8 w-full max-w-3xl rounded-md" />
        <Rows count={8} />
      </div>
    </LoadingRegion>
  );
}

export function RenewalsSkeleton() {
  return (
    <LoadingRegion label="Loading renewals">
      <Header />
      <Skeleton className="mb-6 h-44 w-full rounded-xl" />
      <Tabs count={3} />
      <div className="flex gap-3 overflow-hidden">
        {ids(5, "c").map((id) => (
          <div
            key={id}
            className="flex w-[82vw] max-w-80 shrink-0 flex-col gap-2 rounded-xl border border-line-subtle bg-sunken p-2 md:w-auto md:min-w-[12.5rem] md:max-w-none md:flex-1"
          >
            <Skeleton className="m-1 h-4 w-24" />
            <Skeleton className="h-36 w-full rounded-lg" />
            <Skeleton className="h-36 w-full rounded-lg" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

export function AlertsSkeleton() {
  return (
    <LoadingRegion label="Loading alerts">
      <Header />
      <Tiles count={4} className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4" />
      <Skeleton className="mb-5 h-8 w-80 max-w-full rounded-md" />
      <div className="grid grid-cols-1 gap-2.5 xl:grid-cols-2">
        {ids(6, "a").map((id) => (
          <Skeleton key={id} className="h-40 rounded-lg" />
        ))}
      </div>
    </LoadingRegion>
  );
}

export function TeamSkeleton() {
  return (
    <LoadingRegion label="Loading team">
      <Header toggle={false} />
      <Tiles count={4} className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4" />
      <Skeleton className="mb-3 h-5 w-56" />
      <Rows count={5} />
      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </LoadingRegion>
  );
}
