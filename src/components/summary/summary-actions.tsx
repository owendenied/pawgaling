"use client";

import { Link2, Printer } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

/** Copy the summary's link, or print it (which also saves as PDF). */
export function SummaryActions() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-6 flex flex-wrap gap-3 print:hidden">
      <Button
        variant="secondary"
        onClick={async () => {
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
        }}
      >
        <Link2 aria-hidden />
        <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
      </Button>
      <Button variant="secondary" onClick={() => window.print()}>
        <Printer aria-hidden /> Print or save as PDF
      </Button>
    </div>
  );
}
