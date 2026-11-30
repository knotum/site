import { pdfPaths } from "@/lib/routes";

/**
 * The PDF links in the heroes of the legal pages (spec
 * `docs/specs/documents.md`, open question 5). The Impressum has no PDF.
 */
export const legalDownloads = {
  agb: [
    { label: "Als PDF herunterladen", href: pdfPaths.agb },
    { label: "Widerrufsbelehrung als PDF", href: pdfPaths.widerruf },
  ],
  datenschutz: [{ label: "Als PDF herunterladen", href: pdfPaths.datenschutz }],
} as const;
