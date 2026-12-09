"use client";

import { ThemeProvider } from "next-themes";
import { TerminalProvider } from "@/contexts/TerminalContext";
import TerminalHost from "@/components/terminal/TerminalHost";

/** The terminal is one window for the whole site (header button, Ctrl+`). Theme follows the system until the visitor picks one; the choice lives in localStorage ("theme"). */
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <TerminalProvider>
        {children}
        <TerminalHost />
      </TerminalProvider>
    </ThemeProvider>
  );
}
