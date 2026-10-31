import { Message } from "ai";
import { Bot, Loader2 } from "lucide-react";
import { memo, useEffect, useRef } from "react";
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

  return (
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
  );
});
