import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "../utils/cn";

const tagVariants = cva(
  "inline-flex items-center rounded-full px-3 py-1 text-tag font-semibold",
  {
    variants: {
      tone: {
        accent: "bg-accent-tint-14 text-coral",
        inverse: "bg-navy text-white",
        outline: "border border-line text-ink-soft",
        /** State chips, named by role: the screen maps its states to them. */
        positive: "bg-status-positive text-on-status-positive",
        caution: "bg-status-caution text-on-status-caution",
        critical: "bg-status-critical text-on-status-critical",
        info: "bg-status-info text-on-status-info",
        neutral: "bg-status-neutral text-on-status-neutral",
      },
      /**
       * Strikes the text through: a state that no longer counts. Independent of
       * the tone: pair it with `neutral` for the grey struck chip.
       */
      struck: { true: "line-through" },
    },
    defaultVariants: { tone: "accent" },
  },
);

type TagProps = React.ComponentProps<"span"> & VariantProps<typeof tagVariants>;

/** Small status pill (e.g. "Sehr gefragt", "Neu"); the status tones mark a state. */
export function Tag({ tone, struck, className, ...props }: TagProps) {
  return (
    <span className={cn(tagVariants({ tone, struck }), className)} {...props} />
  );
}
