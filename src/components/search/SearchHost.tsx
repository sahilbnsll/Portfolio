"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { countOnce } from "@/lib/count";

const load = () => import("./SearchDialog");
const SearchDialog = dynamic(load, { ssr: false });

/** Listens for Ctrl+K, "/" and the search buttons. The dialog and its index load on first use. */
export default function SearchHost() {
  // counts openings, so a closed dialog can be opened again
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    const open = () => {
      countOnce("search-open");
      setAsked((n) => n + 1);
    };
    const warm = () => void load().then((m) => m.loadIndex().catch(() => {}));
    const key = (e: KeyboardEvent) => {
      const k = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k";
      const t = e.target as HTMLElement | null;
      const typing = t?.closest("input,textarea,select,[contenteditable=true],[role=textbox]");
      const slash = e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !typing;
      if (!k && !slash) return;
      // another window is already open over the page
      if (document.querySelector("dialog[open]")) return;
      e.preventDefault();
      open();
    };
    window.addEventListener("search:open", open);
    window.addEventListener("search:warm", warm);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("search:open", open);
      window.removeEventListener("search:warm", warm);
      window.removeEventListener("keydown", key);
    };
  }, []);
  return asked ? <SearchDialog asked={asked} /> : null;
}
