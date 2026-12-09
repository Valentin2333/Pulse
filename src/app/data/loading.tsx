import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading data hub">
      <div className="mb-6 md:mb-8">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-3 h-4 w-[32rem] max-w-full" />
      </div>
      <Skeleton className="mb-5 h-16 w-full rounded-lg" />
      <div className="mb-6 flex gap-4 border-line border-b pb-3">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-5 w-20" />
        ))}
      </div>
      <div className="rounded-xl border border-line bg-surface">
        <div className="flex items-center gap-3 border-line border-b px-5 py-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-6 w-24 rounded-full" />
          ))}
        </div>
        <div className="p-5">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="mt-2 h-4 w-96 max-w-full" />
          <div className="mt-5 grid gap-2.5 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24 rounded-lg" />
            ))}
          </div>
          <Skeleton className="mt-6 h-64 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
