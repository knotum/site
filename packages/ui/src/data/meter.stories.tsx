import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Meter } from "./meter";
import { Card } from "../primitives/card";

const meta = {
  title: "Data/Meter",
  component: Meter,
  args: {
    label: "Vorkasse",
    value: 3,
    max: 5,
    valueText: "3 von 5 Stunden übrig",
  },
  decorators: [
    (Story) => (
      <Card surface="flat" className="max-w-sm p-4">
        <Story />
      </Card>
    ),
  ],
} satisfies Meta<typeof Meter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Nearly used up, and used up entirely. */
export const Low: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      <Meter {...args} value={1} valueText="1 von 5 Stunden übrig" />
      <Meter {...args} value={0} valueText="0 von 5 Stunden übrig" />
    </div>
  ),
};
