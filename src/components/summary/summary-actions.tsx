"use client";

import { Download, Printer } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";

/** Download the summary as a PDF, or print it. */
export function SummaryActions({ pdfHref }: { pdfHref: string }) {
  return (
    <div className="flex flex-wrap gap-3 print:hidden">
      {/* A plain link, so the browser downloads the file itself. */}
      <a href={pdfHref} download className={buttonVariants()}>
        <Download aria-hidden /> Download PDF
      </a>
      <Button variant="secondary" onClick={() => window.print()}>
        <Printer aria-hidden /> Print
      </Button>
    </div>
  );
}
