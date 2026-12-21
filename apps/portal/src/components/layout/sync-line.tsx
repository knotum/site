import { Text } from "@knotum/ui/typography/text";
import { navigation } from "@/content/navigation";
import { lastCalendarSync } from "@/lib/sync-status";
import { apiFor, type Session } from "@/modules/auth/server";

/** "Abgeglichen 15:04", or "Abgeglichen 14.12., 15:04" when not today: when the calendar was last imported; nothing while it is unknown. */
export async function SyncLine({ session }: { session: Session }) {
  const time = await lastCalendarSync(apiFor(session));
  if (time === undefined) return null;
  return (
    <Text size="caption" tone="inverse-soft">
      {navigation.synced.replace("{time}", time)}
    </Text>
  );
}
