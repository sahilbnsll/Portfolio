"use client";

import dynamic from "next/dynamic";
import { StillPicture } from "./NotFoundStill";

// The 404 page is bundled with every route (it is the root not-found boundary), so its three.js
// scene loads on its own, only when a 404 is actually shown; the still drawing stands in meanwhile.
const Live = dynamic(() => import("./NotFoundSceneLive"), { ssr: false, loading: () => <StillPicture /> });

export default function NotFoundScene({ className }: { className?: string }) {
  return (
    <div className={className}>
      <Live className="h-full w-full" />
    </div>
  );
}
