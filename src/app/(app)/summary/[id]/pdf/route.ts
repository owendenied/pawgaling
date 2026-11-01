import { getVetSummary } from "@/lib/data/summary";
import { renderSummaryPdf, summaryPdfName } from "@/lib/summary/pdf";

/** The owner's vet summary as a PDF to download, attach or print. */
export async function GET(
  _request: Request,
  context: RouteContext<"/summary/[id]/pdf">,
) {
  const { id } = await context.params;
  const found = await getVetSummary(id);
  if (!found) return new Response("Not found", { status: 404 });
  const pdf = await renderSummaryPdf(found.summary);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${summaryPdfName(found.summary)}"`,
      // The owner's own records: never kept by a shared cache.
      "Cache-Control": "private, no-store",
    },
  });
}
