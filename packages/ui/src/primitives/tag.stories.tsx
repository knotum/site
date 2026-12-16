import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Tag } from "./tag";

const meta = {
  title: "Primitives/Tag",
  component: Tag,
  args: { children: "Sehr gefragt", tone: "accent" },
  argTypes: {
    tone: {
      control: "select",
      options: [
        "accent",
        "inverse",
        "outline",
        "positive",
        "caution",
        "critical",
        "info",
        "neutral",
      ],
    },
    struck: { control: "boolean" },
  },
} satisfies Meta<typeof Tag>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Every tone. */
export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Tag tone="accent">accent: Sehr gefragt</Tag>
      <Tag tone="inverse">inverse: Neu</Tag>
      <Tag tone="outline">outline: Oberstufe</Tag>
    </div>
  ),
};

/** The status tones, each on the page surface; `struck` goes with `neutral`. */
export const StatusTones: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <Tag tone="positive">positive: Bezahlt</Tag>
      <Tag tone="caution">caution: Teilbezahlt</Tag>
      <Tag tone="critical">critical: Überfällig</Tag>
      <Tag tone="info">info: Vorkasse</Tag>
      <Tag tone="neutral">neutral: Entwurf</Tag>
      <Tag tone="outline">outline: Offen</Tag>
      <Tag tone="neutral" struck>
        neutral, struck: Storniert
      </Tag>
    </div>
  ),
};
