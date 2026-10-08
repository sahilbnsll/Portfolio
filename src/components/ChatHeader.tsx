export default function ChatHeader() {
  return (
    <section className="flex w-full items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex flex-col items-start">
          <p className="text-xs text-foreground">Ask</p>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-primary" />
            <p className="text-sm font-medium text-foreground">Sahil&apos;s AI Twin</p>
          </div>
        </div>
      </div>
    </section>
  );
}
