"use client";

import { Bot } from "lucide-react";

export default function WelcomeMessage() {
  return (
    <div className="flex flex-col items-center justify-center p-4 pt-6 text-center animate-fade-in-up">
      <span className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary shadow-sm">
        <Bot className="size-7" aria-hidden="true" />
      </span>
      <h2 className="mb-1.5 font-serif text-2xl text-foreground">Ask me anything</h2>
      <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
        Experience, stack, projects, or how to reach Sahil. Short answers with real details from his portfolio.
      </p>
    </div>
  );
}
