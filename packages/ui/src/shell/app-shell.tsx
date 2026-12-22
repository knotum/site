import { cn } from "../utils/cn";

type AppShellProps = {
  /** The navigation column: a `SideNav`. */
  navigation: React.ReactNode;
  /** A column beside the page, from 1024 px on: a detail panel. */
  aside?: React.ReactNode;
  /** The page; it renders inside the shell's one `<main>`. */
  children: React.ReactNode;
  className?: string;
};

/**
 * The admin's page frame: the navigation column (it keeps its place while the
 * page scrolls), the `<main>` and an optional aside. Designed for 1024 px and
 * wider; below that the navigation stacks above the page and the aside below
 * it. The caller names the aside (`aria-label`) and the navigation. `<main>` takes focus from code only, for when
 * the element that held it has left the page.
 */
export function AppShell({
  navigation,
  aside,
  children,
  className,
}: AppShellProps) {
  return (
    <div
      className={cn(
        "flex min-h-dvh flex-col bg-bg text-ink lg:flex-row",
        className,
      )}
    >
      <div className="lg:sticky lg:top-0 lg:h-dvh lg:w-58 lg:shrink-0 lg:overflow-y-auto">
        {navigation}
      </div>
      <main
        tabIndex={-1}
        className="flex min-w-0 flex-1 flex-col gap-5 px-4 pt-7 pb-12 outline-none lg:px-8"
      >
        {children}
      </main>
      {aside ? (
        <div className="flex min-w-0 flex-col px-4 pb-12 lg:w-85 lg:shrink-0 lg:pt-7 lg:pr-8 lg:pl-0">
          {aside}
        </div>
      ) : null}
    </div>
  );
}
