import "server-only";

/**
 * Server entry of the invoices module (docs/specs/admin-app.md, I1 and I2): A3's regions with the detail's aside,
 * and A2's open-invoices box.
 */
export {
  InvoiceDetailRegion,
  InvoiceFilters,
  InvoiceListRegion,
  InvoicesHeader,
  OpenInvoicesRegion,
  type InvoicesSearchParams,
} from "./server/regions";
