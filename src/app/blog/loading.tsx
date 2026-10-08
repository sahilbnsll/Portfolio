export default function BlogLoading() {
  return (
    <div className="flex w-full flex-col gap-8 py-8 animate-pulse" aria-busy="true" aria-label="Loading blog articles">
      {/* Header skeleton */}
      <div className="space-y-3">
        <div className="h-4 w-20 rounded bg-muted/60" />
        <div className="h-9 w-52 rounded-lg bg-muted/70" />
        <div className="h-4 w-full max-w-lg rounded bg-muted/40" />
      </div>

      {/* Search & Topic filters skeleton */}
      <div className="space-y-4">
        <div className="h-10 w-full max-w-md rounded-xl bg-muted/30" />
        <div className="flex gap-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-7 w-20 rounded-full bg-muted/40" />
          ))}
        </div>
      </div>

      {/* Article list skeleton */}
      <div className="space-y-6 pt-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="border-b border-border/40 pb-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-4 w-24 rounded bg-muted/50" />
              <div className="h-4 w-16 rounded bg-muted/30" />
            </div>
            <div className="h-6 w-3/4 max-w-xl rounded bg-muted/70" />
            <div className="h-4 w-full max-w-2xl rounded bg-muted/40" />
          </div>
        ))}
      </div>
    </div>
  );
}
