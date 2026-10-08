export default function Loading() {
  return (
    <div className="flex w-full flex-col gap-10 py-8 animate-pulse" aria-busy="true" aria-label="Loading page">
      {/* Top Banner / Hero Skeleton */}
      <div className="space-y-4">
        <div className="h-6 w-32 rounded-full bg-muted/60" />
        <div className="h-10 w-3/4 max-w-xl rounded-lg bg-muted/70" />
        <div className="h-4 w-full max-w-2xl rounded-md bg-muted/50" />
        <div className="h-4 w-2/3 max-w-lg rounded-md bg-muted/40" />
      </div>

      {/* Metric Cards Skeleton */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 rounded-2xl border border-border/40 bg-card/40 p-4 space-y-2">
            <div className="h-7 w-16 rounded bg-muted/60" />
            <div className="h-3 w-20 rounded bg-muted/40" />
          </div>
        ))}
      </div>

      {/* Main Section Placeholder */}
      <div className="h-80 w-full rounded-2xl border border-border/40 bg-card/30 p-6 flex flex-col justify-between">
        <div className="space-y-3">
          <div className="h-5 w-48 rounded bg-muted/60" />
          <div className="h-3 w-72 rounded bg-muted/40" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="h-28 rounded-xl bg-muted/30" />
          <div className="h-28 rounded-xl bg-muted/30" />
          <div className="h-28 rounded-xl bg-muted/30" />
        </div>
      </div>
    </div>
  );
}
