import { Message } from "ai";
import { ArrowDown } from "lucide-react";
import { memo, useEffect, useRef, useState } from "react";
import ChatMessage from "./ChatMessage";
import ChatPrompts from "./ChatPrompts";
import WelcomeMessage from "./WelcomeMessage";
import TypingIndicator from "./TypingIndicator";

interface ChatMessagesProps {
  messages: Message[];
  error: Error | undefined;
  isLoading: boolean;
  onPromptClick?: (prompt: string) => void;
}

/** Quick replies offered under the latest answer; ones already asked are left out. */
const FOLLOW_UPS = [
  "Show me his best projects",
  "What did he achieve at Buyogo AG?",
  "How can I contact Sahil?",
  "How can I download his resume?",
  "What is his tech stack?",
  "Is he open to new roles?",
];

export default memo(function ChatMessages({
  messages,
  error,
  isLoading,
  onPromptClick,
}: ChatMessagesProps) {
  const isLastMessageUser = messages[messages.length - 1]?.role === "user";

  // Follow the conversation as it grows, including a reply typing itself out, unless the
  // visitor has scrolled up to read something (then they stay where they are).
  const scrollRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const stick = useRef(true);
  const [away, setAway] = useState(false); // scrolled up: offer a way back down
  const toBottom = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.style.scrollBehavior = "auto"; // instant: smooth scrolling chasing every new line judders
    el.scrollTop = el.scrollHeight;
    el.style.scrollBehavior = "";
  };
  useEffect(() => {
    const el = scrollRef.current;
    const list = listRef.current;
    if (!el || !list) return;
    const onScroll = () => {
      stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      setAway((prev) => (prev === !stick.current ? prev : !stick.current));
    };
    const ro = new ResizeObserver(() => {
      if (stick.current) toBottom();
    });
    el.addEventListener("scroll", onScroll, { passive: true });
    ro.observe(list);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, []);
  // A new message (theirs or a reply starting) always brings the view down.
  useEffect(() => {
    stick.current = true;
    toBottom();
  }, [messages.length]);

  const asked = new Set(messages.filter((m) => m.role === "user").map((m) => m.content));
  const followUps = FOLLOW_UPS.filter((q) => !asked.has(q)).slice(messages.length % 3, (messages.length % 3) + 3);
  const showFollowUps = !!onPromptClick && !isLoading && !error && messages.length > 0 && messages[messages.length - 1].role === "assistant";

  return (
    <div className="relative h-full min-h-0 min-w-0">
    <div
      className="h-full min-w-0 overflow-y-auto overflow-x-hidden overscroll-contain scroll-smooth p-2 sm:p-3"
      ref={scrollRef}
    >
      <ul ref={listRef}>
        {messages.map((msg, idx) => (
          <li key={msg.id}>
            <ChatMessage
              message={msg}
              isLatest={idx === messages.length - 1}
              streaming={isLoading && idx === messages.length - 1}
            />
          </li>
        ))}
      </ul>

      {showFollowUps && (
        <div className="mb-2 ml-8 flex flex-wrap gap-1.5 animate-fade-in-up" aria-label="Suggested follow-ups">
          {followUps.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onPromptClick?.(q)}
              className="rounded-full border border-primary/25 bg-primary/5 px-3 py-1 text-xs text-foreground transition-colors hover:border-primary/50 hover:bg-primary/15"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* empty */}
      {!error && messages.length === 0 && (
        <div className="flex flex-col items-center pb-2">
          <WelcomeMessage />
          {onPromptClick && <ChatPrompts onPromptClick={onPromptClick} />}
        </div>
      )}

      {/* loading */}
      {isLoading && isLastMessageUser && <TypingIndicator />}

      {/* error */}
      {error && (
        <div role="alert" className="px-3 py-2 text-center text-xs text-danger-text bg-danger/10 rounded-md my-2 border border-danger/20">
          {error.message && !error.message.includes("<") && error.message.length < 120
            ? error.message
            : "The AI assistant encountered a temporary connection issue. Please try asking again!"}
        </div>
      )}
    </div>
      {away && (
        <button
          type="button"
          onClick={() => {
            stick.current = true;
            toBottom();
            setAway(false);
          }}
          className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-border bg-background/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-lg backdrop-blur-sm animate-fade-in-up"
        >
          <ArrowDown className="size-3.5" />
          Latest
        </button>
      )}
    </div>
  );
});
