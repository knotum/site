import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Clock,
  FileText,
  Mail,
  Users,
} from "lucide-react";

import { AppShell } from "./app-shell";
import { Logo } from "./logo";
import { SideNav } from "./side-nav";
import { Card } from "../primitives/card";
import { NavLink, TabNav } from "../primitives/link";
import { Heading } from "../typography/heading";
import { Text } from "../typography/text";

/** A neutral placeholder mark; the app passes its own logo from `public/`. */
const placeholderMark = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 42 41"><rect width="42" height="41" rx="10" fill="#e8674a"/><path d="M12 21l6 6 12-13" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
)}`;

const entries = [
  { href: "#heute", label: "Heute", icon: Clock, badge: "2" },
  { href: "#kalender", label: "Kalender", icon: CalendarDays },
  { href: "#schueler", label: "Schüler", icon: Users },
  { href: "#anmeldungen", label: "Anmeldungen", icon: Mail, badge: "1" },
  { href: "#abrechnen", label: "Abrechnen", icon: CheckSquare },
  { href: "#rechnungen", label: "Rechnungen", icon: FileText },
  { href: "#uebersicht", label: "Übersicht", icon: BarChart3 },
];

const tabs = [
  { label: "Alle", count: 9 },
  { label: "Offen", count: 6 },
  { label: "Überfällig", count: 2 },
  { label: "Bezahlt", count: 2 },
  { label: "Storniert", count: 1 },
];

function Navigation() {
  return (
    <SideNav
      label="Hauptnavigation"
      brand={
        <Logo
          name="Beispiel Admin"
          tagline="Nachhilfe Beispiel"
          src={placeholderMark}
          tone="inverse"
        />
      }
      footer={
        <span className="text-caption text-on-navy-muted">
          Abgeglichen 15:04
        </span>
      }
    >
      {entries.map(({ href, label, icon: Icon, badge }) => (
        <NavLink
          key={href}
          variant="side"
          href={href}
          active={label === "Rechnungen"}
          icon={<Icon />}
          badge={badge}
        >
          {label}
        </NavLink>
      ))}
    </SideNav>
  );
}

function Page() {
  return (
    <>
      <header className="flex flex-col gap-1.5">
        <Heading as="h1" size="h4">
          Rechnungen
        </Heading>
        <Text size="small" tone="muted">
          6 offen · 360,00 €
        </Text>
      </header>
      <TabNav label="Filter">
        {tabs.map(({ label, count }) => (
          <NavLink
            key={label}
            variant="tab"
            href={`#${label}`}
            active={label === "Alle"}
            count={count}
          >
            {label}
          </NavLink>
        ))}
      </TabNav>
      <Card>
        <Text size="small">Die Tabelle der Rechnungen.</Text>
      </Card>
    </>
  );
}

const meta = {
  title: "Shell/AppShell",
  component: AppShell,
  parameters: { layout: "fullscreen" },
  args: { navigation: <Navigation />, children: <Page /> },
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

/** At the mockups' 1440 px: navigation, page and a detail aside. */
export const Wide: Story = {
  globals: { viewport: { value: "admin1440", isRotated: false } },
  args: {
    aside: (
      <aside aria-label="Rechnungsdetails">
        <Card>
          <Heading as="h2" size="title">
            RE-1862
          </Heading>
        </Card>
      </aside>
    ),
  },
};

/** An iPad in landscape: the same three columns, narrower. */
export const Landscape: Story = {
  ...Wide,
  globals: { viewport: { value: "admin1180", isRotated: false } },
};

/** Below 1024 px the navigation stacks above the page and the aside below it. */
export const Stacked: Story = {
  ...Wide,
  globals: { viewport: { value: "admin800", isRotated: false } },
};

/** Without an aside the page takes the width. */
export const WithoutAside: Story = {
  globals: { viewport: { value: "admin1440", isRotated: false } },
};
