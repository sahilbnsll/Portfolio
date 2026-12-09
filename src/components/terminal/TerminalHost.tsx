"use client";

import dynamic from "next/dynamic";
import { domAnimation, LazyMotion } from "motion/react";
import { useTerminal } from "@/contexts/TerminalContext";

// The window, its shell engine and the portfolio data it reads are one lazy chunk: nothing
// loads until the window is first opened (or until a button that opens it is hovered or
// focused, which calls preload()).
const TerminalWindow = dynamic(() => import("./TerminalWindow"), { ssr: false });

export default function TerminalHost() {
  const { everOpened } = useTerminal();
  if (!everOpened) return null;
  // The window animates with motion's `m` components, which need these features in scope.
  return (
    <LazyMotion features={domAnimation}>
      <TerminalWindow />
    </LazyMotion>
  );
}
