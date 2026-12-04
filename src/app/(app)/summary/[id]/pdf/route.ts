import { getViewer } from "@/lib/auth/viewer";
import { getVetSummary } from "@/lib/data/summary";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { renderSummaryPdf, summaryPdfName } from "@/lib/summary/pdf";

export const maxDuration = 30;

// Demo summaries are deterministic fixtures; cache per id so unauthenticated
// demo visitors cannot exhaust CPU by repeatedly calling renderToBuffer.
const demoPdfCache = new Map<string, { pdf: Uint8Array; filename: string }>();

/** The owner's vet summary as a PDF to download, attach or print. */
export async function GET(
  _request: Request,
  context: RouteContext<"/summary/[id]/pdf">,
) {
  const viewer = await getViewer();
  if (!viewer) return new Response("Unauthorized", { status: 401 });
  const rateKey = viewer.kind === "owner" ? `pdf:${viewer.userId}` : "pdf:demo";
  if (!checkRateLimit(rateKey, 20, 60_000)) {
    return new Response("Too many requests", { status: 429 });
  }

  const { id } = await context.params;
  if (viewer.kind === "demo") {
    const cached = demoPdfCache.get(id);
    if (cached) {
      return new Response(new Uint8Array(cached.pdf), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${cached.filename}"`,
          "Cache-Control": "private, no-store",
        },
      });
    }
  }

  const found = await getVetSummary(id);
  if (!found) return new Response("Not found", { status: 404 });
  const filename = summaryPdfName(found.summary);
  const pdf = new Uint8Array(await renderSummaryPdf(found.summary));
  if (viewer.kind === "demo" && demoPdfCache.size < 20) {
    demoPdfCache.set(id, { pdf, filename });
  }
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      // The owner's own records: never kept by a shared cache.
      "Cache-Control": "private, no-store",
    },
  });
}
