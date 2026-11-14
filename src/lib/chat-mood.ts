import { useSyncExternalStore } from "react";
import type { FrogMascotState } from "@/components/ui/ai-agent-mascot";

/**
 * What the chat's frog is doing, shared between the chat panel (which knows) and the header and
 * welcome screen (which show it). A tiny external store, so a mood change re-renders only the frog.
 *
 * - thinking: a question is sent and no words have come back yet
 * - working: the reply is streaming in
 * - done: the reply just finished (a short celebration, then idle)
 * - limit: the request failed (a moment of alarm, then idle)
 */
let mood: FrogMascotState = "idle";
const listeners = new Set<() => void>();
let settle: ReturnType<typeof setTimeout> | undefined;

export function setChatMood(next: FrogMascotState, holdMs?: number) {
  if (settle) clearTimeout(settle);
  if (next !== mood) {
    mood = next;
    listeners.forEach((l) => l());
  }
  if (holdMs) settle = setTimeout(() => setChatMood("idle"), holdMs);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useChatMood = () => useSyncExternalStore(subscribe, () => mood, () => "idle" as FrogMascotState);
