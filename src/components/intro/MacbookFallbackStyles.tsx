"use client";

import "./mac-screen.css";
import "./macbook-fallback.css";

/**
 * Carries the CSS laptop's stylesheet. IntroLaptop3D loads this component on demand (next/dynamic)
 * only when it switches to the CSS laptop, so the 3D path never downloads those rules.
 */
export default function MacbookFallbackStyles() {
  return null;
}
