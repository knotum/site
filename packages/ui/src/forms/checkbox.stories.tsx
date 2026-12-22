import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { Checkbox } from "./checkbox";
import { Button } from "../primitives/button";

const meta = {
  title: "Forms/Checkbox",
  component: Checkbox,
  args: { label: "Als gehalten abhaken" },
} satisfies Meta<typeof Checkbox>;
export default meta;
type Story = StoryObj<typeof meta>;

/** A controlled checkbox in a form, with its value, changes and submissions. */
function Example({
  initial = false,
  disabled,
}: {
  initial?: boolean;
  disabled?: boolean;
}) {
  const [checked, setChecked] = useState(initial);
  const [changes, setChanges] = useState(0);
  const [submits, setSubmits] = useState(0);
  return (
    <form
      className="flex max-w-xl flex-col gap-4 p-6"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmits((count) => count + 1);
      }}
    >
      <Button type="button" variant="outline">
        Davor
      </Button>
      <Checkbox
        label="Als gehalten abhaken"
        checked={checked}
        disabled={disabled}
        onCheckedChange={(next) => {
          setChecked(next);
          setChanges((count) => count + 1);
        }}
      />
      <Button type="button" variant="outline">
        Danach
      </Button>
      <p role="status" className="text-small">
        Wert: {String(checked)}, Änderungen: {changes}, Absendungen: {submits}
      </p>
    </form>
  );
}

export const Default: Story = { render: () => <Example /> };

export const Checked: Story = { render: () => <Example initial /> };

export const Disabled: Story = {
  render: () => (
    <div>
      <Example disabled />
      <Example initial disabled />
    </div>
  ),
};
