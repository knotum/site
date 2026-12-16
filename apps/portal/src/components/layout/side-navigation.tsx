"use client";

import { usePathname } from "next/navigation";

import { NavLink } from "@knotum/ui/primitives/link";
import { SideNav } from "@knotum/ui/shell/side-nav";
import { navigation } from "@/content/navigation";

import { isCurrent, visibleEntries } from "./navigation";

/**
 * The admin's side navigation. It marks the current page from the path, as a layout does not re-render when
 * the visitor moves between its pages; the brand block and the footer come from the layout.
 */
export function SideNavigation({
  brand,
  footer,
}: {
  brand: React.ReactNode;
  footer: React.ReactNode;
}) {
  const pathname = usePathname();
  return (
    <SideNav label={navigation.label} brand={brand} footer={footer}>
      {visibleEntries().map(({ id, label, route, icon: Icon }) => (
        <NavLink
          key={id}
          variant="side"
          href={route}
          active={isCurrent(route, pathname)}
          icon={<Icon />}
        >
          {label}
        </NavLink>
      ))}
    </SideNav>
  );
}
