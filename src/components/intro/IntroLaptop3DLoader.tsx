"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useAfterLoad } from "@/hooks/useAfterLoad";

// three.js and the model load in the browser only, and only once the page has loaded and gone
// idle: they are the heaviest download on the home page, and starting them during load held the
// load event back on slow phones. The intro's title shows meanwhile; the laptop fades in when ready.
const IntroLaptop3D = dynamic(() => import("./IntroLaptop3D"), { ssr: false });

// Where the laptop scene plays at all (macbook-intro.css): wide screens, motion allowed, and
// scroll-driven animations. Elsewhere its overlay is never shown, so nothing is fetched for it.
const SCENE_MEDIA = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";

function useSceneCanPlay(): boolean {
  const [can, setCan] = React.useState(false);
  React.useEffect(() => {
    if (!CSS.supports("animation-timeline: scroll()")) return;
    const mq = window.matchMedia(SCENE_MEDIA);
    const update = () => setCan(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return can;
}

export default function IntroLaptop3DLoader({ mode = "intro" }: { mode?: "intro" | "outro" }) {
  const ready = useAfterLoad(1500);
  const canPlay = useSceneCanPlay();
  return ready && canPlay ? <IntroLaptop3D mode={mode} /> : null;
}
