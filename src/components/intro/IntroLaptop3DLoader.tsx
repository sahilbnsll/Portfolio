"use client";

import dynamic from "next/dynamic";

// three.js and the model load in the browser only, after the page is up: the CSS laptop is what the
// first paint shows, and what stays where WebGL is unavailable.
const IntroLaptop3D = dynamic(() => import("./IntroLaptop3D"), { ssr: false });

export default function IntroLaptop3DLoader({ mode = "intro" }: { mode?: "intro" | "outro" }) {
  return <IntroLaptop3D mode={mode} />;
}
