/** A part of the sevDesk account the API uses, to choose for a subject. */
export interface PartOption {
  id: string;
  name: string;
}

/** One CRM subject with the part it is billed as; what the client component gets, no more. */
export interface SubjectRow {
  id: number;
  title: string;
  /** The linked part's id, null without a link: the write sends it back as what the visitor saw. */
  partId: string | null;
  /** The part's name in sevDesk; null without a link, when sevDesk lists it no more or its list could not be read. */
  partName: string | null;
}

export interface SubjectsView {
  rows: readonly SubjectRow[];
  /** sevDesk's parts, or null when they could not be read: the subjects show without them. */
  parts: readonly PartOption[] | null;
}
