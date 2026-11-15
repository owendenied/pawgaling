"use client";

import { Download, Printer } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";

/**
 * The summary's toolbar: download it as a PDF (the page's main action),
 * or print it. Hidden on paper. On phones the two buttons share the
 * row; from 640px they keep their own width.
 */
export function SummaryActions({ pdfHref }: { pdfHref: string }) {
  return (
    <div className="flex w-full gap-3 sm:w-auto print:hidden [&>*]:flex-1 sm:[&>*]:flex-none">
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
