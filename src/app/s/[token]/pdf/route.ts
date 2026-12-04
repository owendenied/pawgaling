import { checkRateLimit } from "@/lib/security/rate-limit";
import { openSummaryLink } from "@/lib/summary/links";
import { renderSummaryPdf, summaryPdfName } from "@/lib/summary/pdf";

export const maxDuration = 30;

/** A shared vet summary as a PDF, for as long as its link opens. */
export async function GET(
  _request: Request,
  context: RouteContext<"/s/[token]/pdf">,
) {
  const { token } = await context.params;
  if (!checkRateLimit(`share-pdf:${token.slice(0, 16)}`, 20, 60_000)) {
    return new Response("Too many requests", {
      status: 429,
      headers: {
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }
  const shared = await openSummaryLink(token);
  if (!shared)
    return new Response("This link doesn't open any more", {
      status: 404,
      headers: {
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  const pdf = await renderSummaryPdf(shared.summary);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${summaryPdfName(shared.summary)}"`,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
