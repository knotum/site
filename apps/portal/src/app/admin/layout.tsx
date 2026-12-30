import { Suspense } from "react";

import { AppShell } from "@knotum/ui/shell/app-shell";
import { Logo } from "@knotum/ui/shell/logo";
import { ThemeToggle } from "@knotum/ui/shell/theme-toggle";
import { navigation } from "@/content/navigation";
import { SideNavigation } from "@/components/layout/side-navigation";
import { SyncLine } from "@/components/layout/sync-line";
import { LogoutButton } from "@/modules/auth";
import { requireSession } from "@/modules/auth/server";

/**
 * The admin's frame: the side navigation and the page's `<main>`. A layout does not re-render when the visitor
 * moves between pages, so each page checks the session itself (docs/specs/admin-app.md, Rules of the arc).
 */
export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await requireSession({ role: "admin" });
  return (
    <AppShell
      navigation={
        <SideNavigation
          brand={
            <Logo
              name={navigation.brand.name}
              tagline={navigation.brand.tagline}
              src="/logo-icon.png"
              tone="inverse"
            />
          }
          footer={
            <div className="flex flex-col items-start gap-3">
              {/* The sync time is optional: the shell never waits for it. */}
              <Suspense fallback={null}>
                <SyncLine session={session} />
              </Suspense>
              <ThemeToggle fill />
              <LogoutButton
                label={navigation.logout}
                variant="inverse"
                size="sm"
              />
            </div>
          }
        />
      }
    >
      {children}
    </AppShell>
  );
}
