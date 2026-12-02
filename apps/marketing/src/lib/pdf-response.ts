import { pdfPaths } from "@/lib/routes";

/** A legal text's PDF, by its key in `pdfPaths`. */
export type PdfFile = keyof typeof pdfPaths;

/**
 * The response of a legal PDF's static route (`app/<slug>.pdf/route.ts`, spec
 * `docs/specs/documents.md`, E-11): the bytes the documents build typeset for
 * this build, prerendered into it.
 *
 * - `Content-Disposition: inline` with the file's name: a link opened
 *   directly, as from an e-mail, shows the PDF in the browser's viewer, and
 *   saving it keeps the name of the URL. The site's own links download it
 *   (`SmartLink` gives a file URL `download`).
 * - `Cache-Control: no-cache`, where the prerendered pages get Next's
 *   `s-maxage=31536000`: a CDN may store a URL ending in `.pdf` by its
 *   extension and keep it for that year, while it passes the pages through,
 *   and would then serve an earlier deploy's PDF. With `no-cache` every cache
 *   checks back with the server first, so a deploy never serves a stale PDF.
 */
export function pdfResponse(
  bytes: Uint8Array<ArrayBuffer>,
  file: PdfFile,
): Response {
  const filename = pdfPaths[file].slice(1);
  return new Response(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "no-cache",
    },
  });
}
