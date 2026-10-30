"use client";

import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Print the summary, which also saves it as a PDF from the print dialog. */
export function SummaryActions() {
  return (
    <div className="flex flex-wrap gap-3 print:hidden">
      <Button variant="secondary" onClick={() => window.print()}>
        <Printer aria-hidden /> Print
      </Button>
    </div>
  );
}
