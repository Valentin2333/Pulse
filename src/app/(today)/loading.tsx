import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading My Day">
      <div className="mb-6 md:mb-8">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="mt-3 h-9 w-72 max-w-full" />
        <Skeleton className="mt-3 h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-5">
          <Skeleton className="h-6 w-40" />
          {[
            { id: "now", rows: 3 },
            { id: "today", rows: 2 },
            { id: "soon", rows: 2 },
          ].map(({ id: groupId, rows }) => (
            <div key={groupId}>
              <Skeleton className="mb-2 h-4 w-32" />
              <div className="overflow-hidden rounded-xl border border-line bg-surface">
                {Array.from({ length: rows }, (_, i) => `row-${i}`).map((id) => (
                  <div
                    key={id}
                    className="flex items-start gap-3 border-line-subtle border-b px-5 py-4 last:border-b-0"
                  >
                    <Skeleton className="size-7 rounded-full" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-3/4 max-w-96" />
                      <Skeleton className="mt-2 h-3 w-1/2 max-w-64" />
                    </div>
                    <Skeleton className="hidden h-8 w-36 rounded-md sm:block" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-52 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
