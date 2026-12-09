function Block({ className }: { className: string }) {
  return <div className={`skeleton ${className}`} />;
}

/** Account 360 skeleton: header, meta strip, tabs, main column + rail. */
export default function Loading() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading account">
      <Block className="mb-3 h-4 w-32 max-sm:hidden" />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-4">
          <Block className="size-12 rounded-full sm:size-14" />
          <div>
            <Block className="h-8 w-56" />
            <Block className="mt-2.5 h-5 w-72 max-w-full" />
          </div>
        </div>
        <div className="flex gap-2">
          <Block className="h-9 w-32" />
          <Block className="h-9 w-36" />
          <Block className="hidden h-9 w-28 md:block" />
          <Block className="h-9 w-9" />
        </div>
      </div>
      <Block className="mt-5 h-[5.5rem] w-full rounded-xl" />
      <div className="mt-5 flex gap-4 border-line border-b pb-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <Block key={i} className="h-5 w-20" />
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6">
          <Block className="h-64 w-full rounded-xl" />
          <Block className="h-40 w-full rounded-xl" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {[0, 1, 2, 3].map((i) => (
              <Block key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <Block className="h-56 rounded-xl" />
          <Block className="h-44 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
