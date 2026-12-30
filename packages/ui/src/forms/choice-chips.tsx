"use client";

import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group";
import { cva } from "class-variance-authority";
import { useId } from "react";

import { cn } from "../utils/cn";
import {
  RadioGroupItem,
  RadioGroupRoot,
  type ChoiceOption,
} from "./radio-group";

type ChoiceChipsProps = {
  /** The label above the chips; it names the group. */
  label: string;
  /**
   * Keep the label for assistive technology only (the group's `aria-label`), where the context names the chips
   * already: a duration in a dense row of a list.
   */
  hideLabel?: boolean;
  options: ChoiceOption[];
  /**
   * Announced as required on single choice; ARIA has no required state for a
   * group of toggles (browsers ignored it there). Validation stays with the consumer.
   */
  required?: boolean;
  disabled?: boolean;
  /** Holds the choice for now, while a form is being sent; unlike `disabled`, a chip keeps its focus. */
  readOnly?: boolean;
  /**
   * `chips` (default): separate pills that wrap. `segmented`: the pills joined
   * in one track, the chosen one raised (a duration, a kind). Only the look
   * differs; roles, keys and values are the same.
   */
  variant?: "chips" | "segmented";
  className?: string;
} & (
  | {
      /** Several chips, each an independent pressed toggle. */
      multiple: true;
      /** The pressed values, in the order they were pressed. */
      value: string[];
      onChange: (value: string[]) => void;
    }
  | {
      /** One chip, as a radio group: one tab stop, arrows move the choice. */
      multiple?: false;
      /** The checked value; `""` checks none (an optional group may start empty). */
      value: string;
      onChange: (value: string) => void;
    }
);

type Variant = NonNullable<ChoiceChipsProps["variant"]>;

const groupVariants = cva("flex flex-wrap", {
  variants: {
    variant: {
      chips: "gap-2",
      segmented: "w-fit max-w-full gap-1 rounded-full bg-surface-2 p-1",
    },
  },
});

const chipVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border text-small font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60",
  {
    variants: {
      variant: {
        chips: "px-4 py-2",
        segmented: "px-3.5 py-1.5",
      },
      /** The chosen chip (single) or a pressed one (`multiple`). */
      active: { true: "", false: "" },
    },
    compoundVariants: [
      {
        variant: "chips",
        active: true,
        class: "border-coral bg-coral text-white",
      },
      {
        variant: "chips",
        active: false,
        class:
          "border-line bg-bg text-ink enabled:not-aria-disabled:hover:border-coral",
      },
      {
        variant: "segmented",
        active: true,
        class: "border-line bg-selected text-ink shadow-card",
      },
      {
        variant: "segmented",
        active: false,
        class:
          "border-transparent bg-transparent text-ink-soft enabled:not-aria-disabled:hover:text-ink",
      },
    ],
  },
);

function ChipContent({
  option,
  active,
  variant,
}: {
  option: ChoiceOption;
  active: boolean;
  variant: Variant;
}) {
  const Icon = option.icon;
  return (
    <>
      {Icon ? (
        <span
          aria-hidden
          className={cn(
            "text-chip-icon",
            active && variant === "chips" ? "text-on-accent-75" : "text-coral",
          )}
        >
          <Icon className="size-5" />
        </span>
      ) : null}
      {option.label}
    </>
  );
}

/**
 * Pill choices. Single choice is a radio group (`RadioGroupRoot`): one tab stop,
 * the arrow keys move the choice, and activating the checked chip keeps it.
 * `multiple` makes each chip an independent pressed toggle on Radix ToggleGroup;
 * every chip stays a tab stop and the value lists the pressed chips in the
 * order they were pressed.
 */
export function ChoiceChips(props: ChoiceChipsProps) {
  const { label, hideLabel, options, required, disabled, readOnly, className } =
    props;
  const variant = props.variant ?? "chips";
  const labelId = `${useId()}-label`;
  const groupClass = groupVariants({ variant });
  const groupName = hideLabel
    ? { "aria-label": label }
    : { "aria-labelledby": labelId };

  return (
    <div className={className}>
      {hideLabel ? null : (
        <p id={labelId} className="mb-1.5 text-small font-semibold text-ink">
          {label}
        </p>
      )}
      {props.multiple ? (
        <ToggleGroupPrimitive.Root
          type="multiple"
          // Independent toggles, each a tab stop, as before; not a toolbar.
          rovingFocus={false}
          role="group"
          value={props.value}
          onValueChange={readOnly ? undefined : props.onChange}
          disabled={disabled}
          {...groupName}
          className={groupClass}
        >
          {options.map((option) => {
            const active = props.value.includes(option.value);
            return (
              <ToggleGroupPrimitive.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                aria-disabled={readOnly || undefined}
                className={chipVariants({ variant, active })}
              >
                <ChipContent
                  option={option}
                  active={active}
                  variant={variant}
                />
              </ToggleGroupPrimitive.Item>
            );
          })}
        </ToggleGroupPrimitive.Root>
      ) : (
        <RadioGroupRoot
          value={props.value}
          onChange={props.onChange}
          required={required}
          disabled={disabled}
          readOnly={readOnly}
          {...groupName}
          className={groupClass}
        >
          {options.map((option) => {
            const active = props.value === option.value;
            return (
              <RadioGroupItem
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                aria-disabled={readOnly || undefined}
                className={chipVariants({ variant, active })}
              >
                <ChipContent
                  option={option}
                  active={active}
                  variant={variant}
                />
              </RadioGroupItem>
            );
          })}
        </RadioGroupRoot>
      )}
    </div>
  );
}
