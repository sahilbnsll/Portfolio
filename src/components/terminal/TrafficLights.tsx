"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * macOS window controls. The dot colours are macOS's own, so these are literal on purpose
 * (brand colours, like the LinkedIn blue). Each dot sits inside a 24 px button (WCAG 2.2
 * target size). Like macOS: glyphs appear when the group is hovered or focused, and when
 * the window is not the active one the dots go grey until you point at them.
 *
 * Parent must be `group/win` with `data-active`.
 */

const DOT = {
  close: "bg-[#ff5f57] border-[#e0443e] group-data-[active=false]/win:group-hover/lights:bg-[#ff5f57] group-data-[active=false]/win:group-focus-within/lights:bg-[#ff5f57]",
  minimize: "bg-[#febc2e] border-[#dea123] group-data-[active=false]/win:group-hover/lights:bg-[#febc2e] group-data-[active=false]/win:group-focus-within/lights:bg-[#febc2e]",
  maximize: "bg-[#28c840] border-[#1aab29] group-data-[active=false]/win:group-hover/lights:bg-[#28c840] group-data-[active=false]/win:group-focus-within/lights:bg-[#28c840]",
} as const;

function Light({
  kind,
  label,
  onClick,
  pressed,
  children,
}: {
  kind: keyof typeof DOT;
  label: string;
  onClick: () => void;
  pressed?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      {...(pressed === undefined ? {} : { "aria-pressed": pressed })}
      className="group/light grid size-6 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-term-info/70"
    >
      <span
        aria-hidden="true"
        className={cn(
          // inked: a hard black outline, like everything else on the page
          "grid size-3.5 place-items-center rounded-full border-[1.5px] !border-[#0b0a09] text-black/70 shadow-[1.5px_1.5px_0_#0b0a09] transition-[background-color,transform] duration-quick ease-enter group-active/light:scale-90",
          "group-data-[active=false]/win:border-term-line group-data-[active=false]/win:bg-term-key",
          DOT[kind],
        )}
      >
        <svg
          viewBox="0 0 10 10"
          className="size-[8px] opacity-0 transition-opacity duration-quick group-focus-within/lights:opacity-100 group-hover/lights:opacity-100"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        >
          {children}
        </svg>
      </span>
    </button>
  );
}

export function TrafficLights({
  maximized,
  onClose,
  onMinimize,
  onMaximize,
}: {
  maximized: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onMaximize: () => void;
}) {
  return (
    <div role="group" aria-label="Window controls" className="group/lights flex items-center">
      <Light kind="close" label="Close terminal" onClick={onClose}>
        <path d="M2.2 2.2l5.6 5.6M7.8 2.2L2.2 7.8" fill="none" />
      </Light>
      <Light kind="minimize" label="Minimize terminal" onClick={onMinimize}>
        <path d="M1.8 5h6.4" fill="none" />
      </Light>
      <Light kind="maximize" label={maximized ? "Exit full screen" : "Enter full screen"} pressed={maximized} onClick={onMaximize}>
        {maximized ? (
          <>
            <path d="M5.6 1.6v2.8H8.4z" stroke="none" />
            <path d="M4.4 8.4V5.6H1.6z" stroke="none" />
          </>
        ) : (
          <>
            <path d="M1.6 1.6h3.4L1.6 5z" stroke="none" />
            <path d="M8.4 8.4H5L8.4 5z" stroke="none" />
          </>
        )}
      </Light>
    </div>
  );
}
