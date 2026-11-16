"use client";

import { useEffect, useState } from "react";

/**
 * True once the page has fired its load event and the browser has had an idle moment. Heavy,
 * optional work (three.js, the WebGL layers, the 3D laptop) waits for this, so it never competes
 * with first paint, hydration or the load event on a slow phone.
 */
export function useAfterLoad(timeoutMs = 2500): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let idle = 0;
    let timer = 0;
    const go = () => {
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(() => setReady(true), { timeout: timeoutMs });
      else timer = window.setTimeout(() => setReady(true), 600); // Safari has no requestIdleCallback
    };
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    return () => {
      window.removeEventListener("load", go);
      if (idle && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, [timeoutMs]);
  return ready;
}
