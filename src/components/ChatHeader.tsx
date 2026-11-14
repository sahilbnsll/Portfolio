"use client";

import dynamic from "next/dynamic";
import FrogAvatar from "./FrogAvatar";
import { useChatMood } from "@/lib/chat-mood";

// The live 3D frog loads with the open chat, in its own chunk; the flat frog stands in until then.
const FrogMascot = dynamic(() => import("@/components/ui/ai-agent-mascot").then((m) => m.FrogMascot), {
  ssr: false,
  loading: () => <FrogAvatar className="size-11" />,
});

const MOOD_LINE: Record<string, string> = {
  idle: "Answers from his real portfolio",
  thinking: "Thinking…",
  working: "Typing a reply…",
  done: "Done",
  limit: "Hit a snag",
};

/** The chat's top bar: the twin, acting out what the chat is doing, and a line that says it. */
export default function ChatHeader() {
  const mood = useChatMood();
  return (
    <section className="flex w-full items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="relative -my-2 size-12 shrink-0">
          <FrogMascot state={mood} size={48} showTag={false} />
        </span>
        <div className="flex flex-col items-start">
          <p className="text-sm font-semibold leading-tight tracking-tight text-foreground">Sahil&apos;s AI Twin</p>
          <p aria-live="polite" className="text-micro leading-tight text-muted-foreground">
            {MOOD_LINE[mood]}
          </p>
        </div>
      </div>
    </section>
  );
}
