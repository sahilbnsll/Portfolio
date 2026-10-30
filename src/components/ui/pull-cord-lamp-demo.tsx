"use client";

import { useState } from "react";
import { PullCordLamp } from "@/components/ui/pull-cord-lamp";

export default function PullCordDemo() {
  const [on, setOn] = useState(true);
  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-background text-foreground">
      <div className="absolute inset-0">
        <PullCordLamp size="fill" defaultOn onChange={setOn} label="Reading light" />
      </div>
      <p className="absolute inset-x-0 bottom-7 m-0 text-center text-[15px] font-medium text-muted-foreground">
        Pull the acorn. The lamp is {on ? "on" : "off"}.
      </p>
    </div>
  );
}

