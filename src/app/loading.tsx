export default function Loading() {
  return (
    <div className="container-page pb-16 pt-32" role="status" aria-live="polite">
      <span className="sr-only">Loading</span>
      {/* the next page being inked: blank panels with screentone */}
      <div aria-hidden className="space-y-5">
        <div className="h-7 w-32 animate-pulse border-2 border-frame bg-paper motion-reduce:animate-none" />
        <div className="comic-panel screentone h-14 w-3/4 animate-pulse rounded-md motion-reduce:animate-none" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-panel motion-reduce:animate-none" />
      </div>
    </div>
  );
}
