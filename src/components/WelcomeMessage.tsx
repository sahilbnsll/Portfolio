"use client";

import dynamic from "next/dynamic";
import FrogAvatar from "./FrogAvatar";
import { useChatMood } from "@/lib/chat-mood";

const FrogMascot = dynamic(() => import("@/components/ui/ai-agent-mascot").then((m) => m.FrogMascot), {
  ssr: false,
  loading: () => <FrogAvatar className="size-24" />,
});

/** The empty chat: the twin, big, watching the pointer, and what it can help with. */
export default function WelcomeMessage() {
  const mood = useChatMood();
  return (
    <div className="flex flex-col items-center justify-center px-4 pb-2 pt-2 text-center animate-fade-in-up">
      <FrogMascot state={mood} size={150} name="Sahil's twin" followPointer />
      <h2 className="mb-1.5 mt-4 font-serif text-2xl text-foreground">Ask me anything</h2>
      <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
        Experience, stack, projects, or how to reach Sahil. Short answers with real details from his portfolio.
      </p>
    </div>
  );
}
