"use client";

import dynamic from "next/dynamic";
import { useTerminal } from "@/contexts/TerminalContext";

// The window, its shell engine and the portfolio data it reads are one lazy chunk: nothing
// loads until the window is first opened (or until a button that opens it is hovered or
// focused, which calls preload()).
const TerminalWindow = dynamic(() => import("./TerminalWindow"), { ssr: false });

export default function TerminalHost() {
  const { everOpened } = useTerminal();
  return everOpened ? <TerminalWindow /> : null;
}
