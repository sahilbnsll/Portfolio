import { Bot } from "lucide-react";

export default function ChatHeader() {
  return (
    <section className="flex w-full items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-primary">
          <Bot className="size-5" aria-hidden="true" />
          <span className="absolute -bottom-0.5 -right-0.5 flex size-3">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-3 rounded-full border-2 border-background bg-primary" />
          </span>
        </span>
        <div className="flex flex-col items-start">
          <p className="text-sm font-medium leading-tight text-foreground">Sahil&apos;s AI Twin</p>
          <p className="text-micro leading-tight text-muted-foreground">Answers from his real portfolio</p>
        </div>
      </div>
    </section>
  );
}
