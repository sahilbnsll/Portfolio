export default function ProjectsLoading() {
  return (
    <div className="flex w-full flex-col gap-8 py-8 animate-pulse" aria-busy="true" aria-label="Loading projects">
      {/* Header skeleton */}
      <div className="space-y-3">
        <div className="h-4 w-24 rounded bg-muted/60" />
        <div className="h-9 w-64 rounded-lg bg-muted/70" />
        <div className="h-4 w-full max-w-xl rounded bg-muted/40" />
      </div>

      {/* Filter tabs skeleton */}
      <div className="flex gap-2 pb-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-8 w-24 rounded-full bg-muted/50" />
        ))}
      </div>

      {/* Grid of project cards skeleton */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="rounded-2xl border border-border/50 bg-card/40 p-5 space-y-4">
            <div className="h-48 w-full rounded-xl bg-muted/40" />
            <div className="h-6 w-3/4 rounded bg-muted/60" />
            <div className="space-y-2">
              <div className="h-3.5 w-full rounded bg-muted/40" />
              <div className="h-3.5 w-5/6 rounded bg-muted/40" />
            </div>
            <div className="flex gap-2 pt-2">
              <div className="h-5 w-16 rounded-full bg-muted/50" />
              <div className="h-5 w-20 rounded-full bg-muted/50" />
              <div className="h-5 w-14 rounded-full bg-muted/50" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
