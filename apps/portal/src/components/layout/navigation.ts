import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Clock,
  FileText,
  Mail,
  Users,
  type LucideIcon,
} from "lucide-react";

import { navigation } from "@/content/navigation";
import { routes } from "@/lib/routes";

/** One entry of the admin's navigation; `goal` is the roadmap goal that ships its screen. */
export type NavigationEntry = {
  id: keyof typeof navigation.entries;
  label: string;
  /** Undefined until the screen has a route: such an entry is never shown. */
  route: string | undefined;
  icon: LucideIcon;
  goal: number;
};

/**
 * The goals whose screens exist (docs/admin/roadmap.md). Goal 1 is the billing: A2, A3 and the subjects (L12). A later goal's entry
 * stays in the model and out of the page, and moves in when its goal is added here.
 */
export const SHIPPED_GOALS: readonly number[] = [1];

const entry = (
  id: NavigationEntry["id"],
  icon: LucideIcon,
  goal: number,
  route?: string,
): NavigationEntry => ({
  id,
  label: navigation.entries[id],
  route,
  icon,
  goal,
});

/** The seven entries of the mockups, in their order (docs/admin/mockups/README.md), and L12's "Fächer". */
export const navigationEntries: readonly NavigationEntry[] = [
  entry("today", Clock, 6),
  entry("calendar", CalendarDays, 2),
  entry("students", Users, 5),
  entry("registrations", Mail, 4),
  entry("billing", CheckSquare, 1, routes.admin.billing),
  entry("invoices", FileText, 1, routes.admin.invoices),
  entry("subjects", BookOpen, 1, routes.admin.subjects),
  entry("overview", BarChart3, 4),
];

/** An entry with a route. */
export type RoutedEntry = NavigationEntry & { route: string };

/** The entries a page may render: those of a shipped goal that have a route. */
export function visibleEntries(
  shipped: readonly number[] = SHIPPED_GOALS,
): RoutedEntry[] {
  return navigationEntries.filter(
    (entry): entry is RoutedEntry =>
      entry.route !== undefined && shipped.includes(entry.goal),
  );
}

/** Whether `pathname` is an entry's page or below it. */
export function isCurrent(route: string, pathname: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}
