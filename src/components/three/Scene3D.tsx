"use client";

import * as React from "react";
import { View } from "@react-three/drei";
import { cn } from "@/lib/utils";
import { glStore, useGL } from "./gl-store";

/** The scene's slot on the page. The scene canvas ignores the pointer, so a scene that takes
 *  drags (OrbitControls and the like) attaches them to this element: <OrbitControls domElement={useSceneSlot()} />. */
const SlotContext = React.createContext<HTMLElement | undefined>(undefined);
export const useSceneSlot = () => React.useContext(SlotContext);

/**
 * A 3D scene in the page: a slot in the layout that the shared scene layer (GLRoot) draws into.
 * One WebGL context serves every scene on the site, so sections never compete for GPU contexts.
 *
 *  - Server HTML and devices without WebGL get `fallback` (a still picture or the 2D version).
 *  - The scene only exists while its slot is near the screen; off screen it costs nothing.
 *  - `label` names the scene for screen readers; the scene itself is decorative unless the
 *    caller says otherwise, so real content must also exist as HTML (for search engines too).
 */
export function Scene3D({
  children,
  fallback,
  label,
  className,
  margin = "200px",
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  label: string;
  className?: string;
  /** How far outside the screen the scene is set up in advance. */
  margin?: string;
}) {
  const { ready, tier } = useGL();
  const ref = React.useRef<HTMLDivElement>(null);
  const [near, setNear] = React.useState(false);
  const [slot, setSlot] = React.useState<HTMLElement>();
  React.useEffect(() => setSlot(ref.current ?? undefined), []);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);

  // Near the screen: ask for the scene layer (on phones it is only loaded for pages with scenes).
  React.useEffect(() => (near ? glStore.want() : undefined), [near]);
  const live = ready && tier !== "off" && near;
  React.useEffect(() => (live ? glStore.claim() : undefined), [live]);

  return (
    <div ref={ref} role="img" aria-label={label} className={cn("relative", className)}>
      {live ? (
        <View className="absolute inset-0">
          <SlotContext.Provider value={slot}>{children}</SlotContext.Provider>
        </View>
      ) : (
        fallback
      )}
    </div>
  );
}

export default Scene3D;
