import pdf from "@skillsite/documents/datenschutz.pdf";

import { pdfResponse } from "@/lib/pdf-response";

// Prerendered at build time: the bytes land in the build output, and the image serves them without the source.
export const dynamic = "force-static";

export function GET() {
  return pdfResponse(pdf, "datenschutz");
}
