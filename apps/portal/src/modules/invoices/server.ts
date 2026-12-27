import "server-only";

/** Server entry of the invoices module (docs/specs/admin-app.md, I1): A3's regions and A2's open-invoices box. */
export {
  InvoiceFilters,
  InvoiceListRegion,
  InvoicesHeader,
  OpenInvoicesRegion,
  type InvoicesSearchParams,
} from "./server/regions";
