export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
      aria-label="جاري تحميل العطور"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="finance-card overflow-hidden animate-pulse"
        >
          <div className="aspect-[4/5] bg-secondary/70" />
          <div className="p-4 space-y-3">
            <div className="h-4 w-3/4 rounded-md bg-secondary/80" />
            <div className="h-3 w-1/2 rounded-md bg-secondary/60" />
            <div className="flex items-center justify-between pt-2">
              <div className="h-5 w-20 rounded-md bg-secondary/80" />
              <div className="h-8 w-8 rounded-lg bg-secondary/70" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminPageSkeleton() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-4xl space-y-6 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-6 w-48 rounded-lg bg-secondary/80" />
            <div className="h-3.5 w-64 rounded-md bg-secondary/60" />
          </div>
          <div className="h-10 w-32 rounded-xl bg-secondary/80" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="finance-card p-5 space-y-3">
              <div className="h-3.5 w-24 rounded bg-secondary/70" />
              <div className="h-8 w-28 rounded bg-secondary/90" />
              <div className="h-3 w-20 rounded bg-secondary/60" />
            </div>
          ))}
        </div>
        <div className="finance-card h-64 bg-secondary/40" />
      </div>
    </div>
  );
}
