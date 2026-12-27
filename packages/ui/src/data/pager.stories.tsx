import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Pager } from "./pager";
import { Card } from "../primitives/card";

const labels = {
  navigation: "Seiten",
  previous: "Vorherige Seite",
  next: "Nächste Seite",
  page: (page: number) => `Seite ${page}`,
  range: ({ from, to, total }: { from: number; to: number; total: number }) =>
    `${from}–${to} von ${total}`,
};

const meta = {
  title: "Data/Pager",
  component: Pager,
  args: {
    page: 1,
    pageSize: 50,
    total: 312,
    href: (page: number) => `#seite-${page}`,
    labels,
  },
  decorators: [
    (Story) => (
      <Card surface="flat" className="max-w-3xl">
        <Story />
      </Card>
    ),
  ],
} satisfies Meta<typeof Pager>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Page 1: no previous; three pages, a gap, the last. */
export const FirstPage: Story = {};

/** A middle page: a gap on each side of the current page and its neighbours. */
export const MiddlePage: Story = { args: { page: 6, total: 600 } };

/** The last page: a short range and no next. */
export const LastPage: Story = { args: { page: 7 } };

/** Everything fits one page: the range only. */
export const OnePage: Story = { args: { total: 12 } };
