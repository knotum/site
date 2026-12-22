import { Text } from "@knotum/ui/typography/text";
import { cn } from "@knotum/ui/utils/cn";

/** The message of a write the API refused or left open: in a row, the popover, A4 and B4. */
export function WriteAlert({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Text
      role="alert"
      size="small"
      tone="inherit"
      className={cn("font-semibold text-on-status-critical", className)}
    >
      {children}
    </Text>
  );
}
