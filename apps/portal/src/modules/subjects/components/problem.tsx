import { Text } from "@knotum/ui/typography/text";

/** Why a write was refused or is open, beside the form that sent it. */
export function Problem({ message }: { message: string | undefined }) {
  return message ? (
    <Text
      as="p"
      size="small"
      tone="inherit"
      role="alert"
      className="font-semibold text-on-status-critical"
    >
      {message}
    </Text>
  ) : null;
}
