export default function CaseStudyLoading() {
  return (
    <article className="flex w-full flex-col gap-10 py-8 animate-pulse" aria-busy="true" aria-label="Loading case study">
      {/* Back button & category badge */}
      <div className="flex items-center justify-between">
        <div className="h-4 w-28 rounded bg-muted/60" />
        <div className="h-6 w-24 rounded-full bg-muted/50" />
      </div>

      {/* Case Study Title & Overview */}
      <div className="space-y-4">
        <div className="h-10 w-4/5 max-w-2xl rounded-lg bg-muted/70" />
        <div className="h-5 w-full max-w-xl rounded bg-muted/40" />
      </div>

      {/* Hero Visual Card Skeleton */}
      <div className="h-72 w-full rounded-2xl border border-border/50 bg-card/40" />

      {/* Metric Tiles Skeleton */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 rounded-2xl border border-border/40 bg-card/30 p-4 space-y-2">
            <div className="h-7 w-20 rounded bg-muted/60" />
            <div className="h-3.5 w-full rounded bg-muted/40" />
          </div>
        ))}
      </div>

      {/* Architecture Section Skeleton */}
      <div className="rounded-2xl border border-border/50 bg-card/30 p-6 space-y-4">
        <div className="h-6 w-44 rounded bg-muted/70" />
        <div className="h-4 w-72 rounded bg-muted/40" />
        <div className="h-64 w-full rounded-xl bg-muted/20" />
      </div>
    </article>
  );
}
