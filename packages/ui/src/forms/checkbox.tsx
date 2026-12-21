import { cn } from "../utils/cn";

type CheckboxProps = Omit<
  React.ComponentProps<"input">,
  "type" | "onChange" | "children" | "className"
> & {
  /** The visible label; it names the checkbox, and a click on it toggles. */
  label: string;
  /** Called with the new state; the checkbox itself is controlled by `checked`. */
  onCheckedChange?: (checked: boolean) => void;
  className?: string;
};

/**
 * A native `<input type="checkbox">` wrapped by its `<label>`: the browser
 * gives it the role, Space to toggle, the form value and the label's hit area.
 * Only the colour is set (`accent-coral`); the focus ring is the global
 * `:focus-visible` one. Controlled with `checked` and `onCheckedChange`, or
 * uncontrolled with `defaultChecked` inside a form.
 */
export function Checkbox({
  label,
  onCheckedChange,
  className,
  disabled,
  ...props
}: CheckboxProps) {
  return (
    <label
      className={cn(
        "inline-flex items-center gap-2.5 text-small font-medium text-ink",
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        className,
      )}
    >
      <input
        {...props}
        type="checkbox"
        disabled={disabled}
        // Only with a callback: an always-attached handler cannot cross from
        // a Server Component, which this field is rendered from in a form.
        onChange={
          onCheckedChange
            ? (event) => onCheckedChange(event.currentTarget.checked)
            : undefined
        }
        className="m-0 size-5 shrink-0 cursor-pointer accent-coral disabled:cursor-not-allowed"
      />
      {label}
    </label>
  );
}
