"use client";

import { Scene3D } from "../../Scene3D";
import GlobeFallback from "./GlobeFallback";
import GlobeScene from "./GlobeScene";

/** The 3D globe in its page slot. Loaded on its own (see ContactGlobe) so three.js stays out of the page's first JavaScript. */
export default function GlobeLive() {
  return (
    <Scene3D
      label="A dotted globe with a pulsing pin on Gurugram, India, and arcs reaching out to remote work around the world"
      className="h-full w-full select-none"
      fallback={<GlobeFallback />}
    >
      <GlobeScene />
    </Scene3D>
  );
}
