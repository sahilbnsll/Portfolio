import { ChatRequestOptions, Message } from "ai";
import { SendHorizontal, Square } from "lucide-react";
import { HTMLAttributes } from "react";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";

interface ChatInputProps extends HTMLAttributes<HTMLFormElement> {
  input: string;
  handleSubmit: (
    event?: {
      preventDefault?: () => void;
    },
    chatRequestOptions?: ChatRequestOptions,
  ) => void;
  handleInputChange: (
    e:
      | React.ChangeEvent<HTMLInputElement>
      | React.ChangeEvent<HTMLTextAreaElement>,
  ) => void;
  setMessages: (
    messages: Message[] | ((messages: Message[]) => Message[]),
  ) => void;
  onClearChat?: () => void;
  isLoading: boolean;
  messages: Message[];
  /** Stops the reply that is streaming in. */
  onStop?: () => void;
}

export default function ChatInput({
  input,
  handleSubmit,
  handleInputChange,
  setMessages,
  onClearChat,
  isLoading,
  messages,
  onStop,
}: ChatInputProps) {
  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "flex gap-1.5 border-t px-2 py-2 backdrop-blur-sm sm:gap-2 sm:px-3 sm:py-2.5",
        "border-t shadow-lg pt-4",
      )}
    >
      <Button
        title="Clear chat"
        variant="outline"
        onClick={() => {
          setMessages([]);
          onClearChat?.();
        }}
        className="h-9 px-3 py-2 touch-target sm:h-10 sm:px-4 sm:py-2.5"
        disabled={messages.length === 0}
        type="button"
      >
        <Icon name="delete" size={16} className="text-danger-text sm:size-5" />
      </Button>
      <Input
        autoFocus
        placeholder="Ask something..."
        value={input}
        onChange={handleInputChange}
        className="h-8 text-base sm:h-9 sm:text-sm"
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (!isLoading && input.trim()) handleSubmit(e);
          }
        }}
      />
      {isLoading && onStop ? (
        <Button
          title="Stop reply"
          aria-label="Stop reply"
          variant="outline"
          className="h-9 px-3 py-2 touch-target sm:h-10 sm:px-4 sm:py-2.5"
          type="button"
          onClick={onStop}
        >
          <Square className="size-4 fill-current sm:size-5" />
        </Button>
      ) : (
        <Button
          title="Send message"
          variant="black_white"
          className="h-9 px-3 py-2 touch-target sm:h-10 sm:px-4 sm:py-2.5"
          disabled={input.trim().length === 0}
          type="submit"
        >
          <SendHorizontal className="size-4 sm:size-5" />
        </Button>
      )}
    </form>
  );
}
