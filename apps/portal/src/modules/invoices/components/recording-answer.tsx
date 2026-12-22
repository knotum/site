import { TextLink } from "@knotum/ui/primitives/link";
import { Text } from "@knotum/ui/typography/text";
import { invoices } from "@/content/invoices";
import { formatCents } from "@/lib/format";

import { sevdeskInvoiceUrl } from "../model/invoices";
import type { RecordingState } from "../model/recordings";

const copy = invoices.recordings;

/**
 * The API's answer to a recording: what it did, the drafts a reconcile lists, or why nothing changed. `name` names
 * the invoice where the answer stands apart from it; `more` is what only the invoice on screen can add to a refusal.
 */
export function RecordingAnswer({
  answer,
  name,
  more,
}: {
  answer: RecordingState;
  name?: string;
  more?: string;
}) {
  const named = name === undefined ? null : `${name}: `;
  const consequence =
    "consequence" in answer && answer.consequence !== undefined
      ? ` ${copy.consequences[answer.consequence]}`
      : null;
  switch (answer.status) {
    case "done":
      return (
        <Text as="p" size="small" role="status">
          {named}
          {copy.done[answer.recording]}
          {consequence}
          {answer.differences.length === 0
            ? null
            : ` ${copy.differences.replace(
                "{list}",
                answer.differences
                  .map((difference) => copy.difference[difference])
                  .join(", "),
              )}`}
        </Text>
      );
    case "missing":
      return (
        <Text as="p" size="small" role="alert" className="font-semibold">
          {named}
          {copy.missing}
        </Text>
      );
    case "reconciled":
      return (
        <div role="status" className="flex flex-col gap-1.5">
          <Text as="p" size="small">
            {named}
            {copy.reconciled[answer.outcome]}
            {consequence}
          </Text>
          {answer.candidates.length === 0 ? null : (
            <ul aria-label={copy.candidates} className="flex flex-col">
              {answer.candidates.map((candidate) => (
                <li
                  key={candidate.sevdeskId}
                  className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-line py-1.5 text-small tabular-nums"
                >
                  <span>
                    {[
                      candidate.number ?? copy.candidateNoNumber,
                      candidate.createdAt,
                      candidate.totalCents === null
                        ? null
                        : formatCents(candidate.totalCents),
                    ]
                      .filter((part) => part !== null)
                      .join(" · ")}
                  </span>
                  <TextLink
                    variant="underline"
                    href={sevdeskInvoiceUrl(candidate.sevdeskId)}
                  >
                    {copy.candidateOpen}
                  </TextLink>
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    case "refused":
    case "uncertain":
      return (
        <Text as="p" size="small" role="alert" className="font-semibold">
          {named}
          {answer.message}
          {more === undefined ? null : ` ${more}`}
        </Text>
      );
  }
}
