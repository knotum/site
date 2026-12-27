import { Text } from "@knotum/ui/typography/text";
import { berlinDay } from "@/lib/format";
import { lastCalendarSync } from "@/lib/sync-status";
import { apiFor, type Session } from "@/modules/auth/server";

import { SyncTime } from "./sync-time";

/** When the calendar was last imported, in the navigation's footer; nothing while it is unknown. */
export async function SyncLine({ session }: { session: Session }) {
  const succeededAt = await lastCalendarSync(apiFor(session));
  if (succeededAt === undefined) return null;
  return (
    <Text size="caption" tone="inverse-soft">
      <SyncTime succeededAt={succeededAt} renderedOn={berlinDay(new Date())} />
    </Text>
  );
}
