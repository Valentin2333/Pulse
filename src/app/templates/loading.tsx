import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading email templates">
      <div className="mb-6 md:mb-8">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="mt-3 h-4 w-[36rem] max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          {[0, 1, 2].map((g) => (
            <div key={g} className="flex flex-col gap-1.5">
              <Skeleton className="mx-2.5 h-3 w-20" />
              {[0, 1].map((i) => (
                <div key={i} className="rounded-lg px-2.5 py-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="mt-1.5 h-3 w-full" />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-5">
          <div className="rounded-xl border border-line bg-surface p-5">
            <Skeleton className="h-5 w-20 rounded-md" />
            <Skeleton className="mt-3 h-6 w-56" />
            <Skeleton className="mt-2 h-4 w-96 max-w-full" />
          </div>
          <div className="rounded-xl border border-line bg-surface p-5">
            <Skeleton className="h-9 w-72 max-w-full" />
            <Skeleton className="mt-5 h-4 w-80 max-w-full" />
            <div className="mt-5 flex flex-col gap-2.5">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <Skeleton key={i} className={i % 3 === 2 ? "h-4 w-3/5" : "h-4 w-full"} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
