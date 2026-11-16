"use client";

import dynamic from "next/dynamic";
import { useAfterLoad } from "@/hooks/useAfterLoad";

// three.js and the model load in the browser only, and only once the page has loaded and gone
// idle: they are the heaviest download on the home page, and starting them during load held the
// load event back on slow phones. The intro's title shows meanwhile; the laptop fades in when ready.
const IntroLaptop3D = dynamic(() => import("./IntroLaptop3D"), { ssr: false });

export default function IntroLaptop3DLoader({ mode = "intro" }: { mode?: "intro" | "outro" }) {
  const ready = useAfterLoad(1500);
  return ready ? <IntroLaptop3D mode={mode} /> : null;
}
