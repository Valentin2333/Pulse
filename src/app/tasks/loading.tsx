import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading tasks">
      <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <Skeleton className="h-8 w-32" />
          <Skeleton className="mt-3 h-4 w-96 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-28 rounded-md" />
          <Skeleton className="h-9 w-28 rounded-md" />
        </div>
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <Skeleton className="h-8 w-32 rounded-lg" />
        <Skeleton className="h-8 w-64 rounded-md" />
        <Skeleton className="h-8 w-36 rounded-md" />
        <Skeleton className="h-8 w-36 rounded-md" />
      </div>
      <div className="mb-4 flex gap-4 border-line border-b pb-3">
        {["w-20", "w-16", "w-24", "w-[4.5rem]", "w-14"].map((w) => (
          <Skeleton key={w} className={`h-4 ${w}`} />
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="flex items-center gap-4 border-line-subtle border-b px-5 py-4 last:border-b-0"
          >
            <Skeleton className="size-4 rounded-[5px]" />
            <Skeleton className="size-5 rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-4 w-2/3 max-w-96" />
              <Skeleton className="mt-2 h-3 w-1/3 max-w-48" />
            </div>
            <Skeleton className="hidden h-4 w-28 md:block" />
            <Skeleton className="hidden h-4 w-20 md:block" />
            <Skeleton className="h-4 w-14" />
          </div>
        ))}
      </div>
    </div>
  );
}
