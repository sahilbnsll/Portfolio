"use client";

import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="btn-ghost">
      <Printer className="size-4" aria-hidden /> Print
    </button>
  );
}
