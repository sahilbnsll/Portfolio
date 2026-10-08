"use client";

import { useViewMode } from "@/contexts/ViewModeContext";
import { m } from "framer-motion";
import { Terminal } from "lucide-react";
import { Icon } from "@/components/ui/icon";

export default function ViewModeToggle() {
  const { mode, toggleMode } = useViewMode();
  const isEngineer = mode === "engineer";

  return (
    <button
      onClick={toggleMode}
      className="touch-target group relative flex h-8 items-center gap-0.5 rounded-full border border-border/60 bg-secondary p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`Switch to ${isEngineer ? "resume" : "engineer"} view`}
      title={isEngineer ? "Switch to Recruiter Resume view" : "Switch to Engineer view"}
    >
      <span
        className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-200 ${
          isEngineer ? "text-primary-foreground font-medium" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <Terminal className="size-3.5" />
      </span>
      <span
        className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-200 ${
          !isEngineer ? "text-primary-foreground font-medium" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <Icon name="description" size={14} />
      </span>
      <m.span
        className="absolute top-0.5 z-0 h-7 w-7 rounded-full bg-primary shadow-xs"
        initial={false}
        animate={{ left: isEngineer ? 2 : 32 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      />
    </button>
  );
}
