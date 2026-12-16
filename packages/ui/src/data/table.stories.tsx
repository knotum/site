import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "./table";
import { Tag } from "../primitives/tag";
import { SmartLink } from "../primitives/link";
import { Card } from "../primitives/card";

type Row = {
  status: string;
  tone: "positive" | "caution" | "critical" | "outline" | "neutral";
  number: string;
  date: string;
  to: string;
  prepaid?: boolean;
  lessons: number;
  due: string;
  amount: string;
};

const rows: Row[] = [
  {
    status: "Offen",
    tone: "outline",
    number: "RE-1871",
    date: "08.12.",
    to: "Familie Beispiel",
    lessons: 4,
    due: "22.12.",
    amount: "240,00 €",
  },
  {
    status: "Überfällig",
    tone: "critical",
    number: "RE-1866",
    date: "23.11.",
    to: "Familie Muster-Mustermann-Beispielhausen und Töchter GbR, Abteilung Nachhilfe",
    lessons: 3,
    due: "07.12.",
    amount: "180,00 €",
  },
  {
    status: "1. Erinnerung",
    tone: "caution",
    number: "RE-1862",
    date: "16.11.",
    to: "Familie Test",
    lessons: 2,
    due: "30.11.",
    amount: "120,00 €",
  },
  {
    status: "Bezahlt",
    tone: "positive",
    number: "RE-1859",
    date: "25.11.",
    to: "Familie Probe",
    prepaid: true,
    lessons: 5,
    due: "09.12.",
    amount: "1.150,00 €",
  },
  {
    status: "Entwurf",
    tone: "neutral",
    number: "",
    date: "08.12.",
    to: "Familie Demo",
    lessons: 2,
    due: "",
    amount: "90,00 €",
  },
];

function Invoices({ current }: { current?: string }) {
  return (
    <Table
      label="Rechnungen"
      columns={["xl", "md", "sm", "fill", "sm", "sm", "lg"]}
    >
      <TableHead>
        <TableRow>
          <TableHeader>Status</TableHeader>
          <TableHeader>Nummer</TableHeader>
          <TableHeader>Datum</TableHeader>
          <TableHeader>Empfänger</TableHeader>
          <TableHeader align="center">Termine</TableHeader>
          <TableHeader>Fällig</TableHeader>
          <TableHeader align="end">Betrag</TableHeader>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.number || row.to} current={row.number === current}>
            <TableCell>
              <Tag tone={row.tone}>{row.status}</Tag>
            </TableCell>
            <TableCell numeric className="font-semibold">
              {row.number ? (
                <SmartLink href={`#${row.number}`}>{row.number}</SmartLink>
              ) : (
                "–"
              )}
            </TableCell>
            <TableCell numeric>{row.date}</TableCell>
            <TableCell truncate className="font-semibold" title={row.to}>
              {row.to}
            </TableCell>
            <TableCell numeric align="center">
              {row.lessons}
            </TableCell>
            <TableCell numeric>{row.due}</TableCell>
            <TableCell numeric align="end" className="font-semibold">
              {row.amount}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const meta = {
  title: "Data/Table",
  component: Table,
  parameters: { layout: "padded" },
  args: { label: "Rechnungen", columns: ["fill"], children: null },
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The invoice list: a fixed layout whose widths come from `columns`. The long
 * recipient truncates with an ellipsis and moves no other column.
 */
export const Default: Story = {
  render: () => (
    <Card surface="flat">
      <Invoices />
    </Card>
  ),
};

/** The row the page is about is marked `aria-current="true"` and tinted. */
export const CurrentRow: Story = {
  render: () => (
    <div className="rounded-2xl border border-line bg-surface">
      <Invoices current="RE-1866" />
    </div>
  ),
};

/** Narrower than the table's minimum width, it scrolls inside its own container. */
export const Narrow: Story = {
  render: () => (
    <Card surface="flat" className="max-w-md">
      <Invoices />
    </Card>
  ),
};
