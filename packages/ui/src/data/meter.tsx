import { useId } from "react";

import { cn } from "../utils/cn";

type MeterProps = {
  /** What is measured ("Vorkasse"); it names the meter. */
  label: string;
  value: number;
  /** The scale's end (a total); the start is 0. */
  max: number;
  /** The value in words ("2 von 5 Stunden übrig"), shown beside the label and read out with the meter. */
  valueText: string;
  className?: string;
};

/**
 * A native `<meter>` on a track: the label and the value text above, the bar
 * below. The caller sends the value and the scale as the API gave them; the
 * meter computes nothing but the bar's length, which the browser draws.
 */
export function Meter({ label, value, max, valueText, className }: MeterProps) {
  const labelId = useId();
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {/* The value stays whole: without the room beside the label it takes the next line. */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-small">
        <span id={labelId} className="font-bold">
          {label}
        </span>
        <span className="font-semibold tabular-nums">{valueText}</span>
      </div>
      <meter
        aria-labelledby={labelId}
        aria-valuetext={valueText}
        min={0}
        max={max}
        value={value}
        className={cn(
          "block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-surface-2",
          "[&::-webkit-meter-bar]:h-1.5 [&::-webkit-meter-bar]:border-0 [&::-webkit-meter-bar]:bg-surface-2",
          // Every state of the native meter draws the same bar: the caller words the state.
          "[&::-webkit-meter-optimum-value]:bg-blue [&::-webkit-meter-suboptimum-value]:bg-blue [&::-webkit-meter-even-less-good-value]:bg-blue",
          "[&::-moz-meter-bar]:bg-blue",
        )}
      >
        {valueText}
      </meter>
    </div>
  );
}
