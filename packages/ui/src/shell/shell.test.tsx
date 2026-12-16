import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { AppShell } from "./app-shell";
import { Logo } from "./logo";
import { SideNav } from "./side-nav";
import { ThemeProvider } from "./theme-provider";
import { ThemeToggle } from "./theme-toggle";
import { NavLink } from "../primitives/link";

// next-themes reads the system preference; jsdom has no matchMedia.
beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const brand = {
  name: "Brand",
  tagline: "Tagline",
  src: "/logo-icon.png",
};

test("Logo renders the brand it is given, in its tone", () => {
  render(<Logo {...brand} tone="inverse" />);
  expect(screen.getByRole("img", { name: brand.name })).toBeTruthy();
  expect(screen.getByText(brand.name).className).toContain("text-white");
  expect(screen.getByText(brand.tagline).className).toContain(
    "text-on-navy-soft",
  );
});

test("Logo without text is the mark only", () => {
  render(<Logo {...brand} showText={false} />);
  expect(screen.queryByText(brand.tagline)).toBeNull();
});

test("ThemeToggle offers the light and dark override inside the provider", () => {
  render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>,
  );
  const group = screen.getByRole("group", { name: "Farbschema wählen" });
  expect(group.querySelectorAll("button")).toHaveLength(2);
  expect(screen.getByRole("button", { name: "Hell" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Dunkel" })).toBeTruthy();
});

test("The shell's navigation is one named landmark; the page sits in one main", () => {
  render(
    <AppShell
      navigation={
        <SideNav label="Hauptnavigation" footer="Abgeglichen 15:04">
          <NavLink variant="side" href="/admin/abrechnen">
            Abrechnen
          </NavLink>
        </SideNav>
      }
      aside={<aside aria-label="Details" />}
    >
      <h1>Abrechnen</h1>
    </AppShell>,
  );
  expect(screen.getAllByRole("navigation")).toHaveLength(1);
  expect(
    screen.getByRole("navigation", { name: "Hauptnavigation" }),
  ).toBeTruthy();
  expect(screen.getByRole("main").textContent).toBe("Abrechnen");
  expect(screen.getByRole("complementary", { name: "Details" })).toBeTruthy();
});
