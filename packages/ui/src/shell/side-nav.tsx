import { cn } from "../utils/cn";

type SideNavProps = Omit<React.ComponentProps<"nav">, "aria-label"> & {
  /** The landmark's name, for screen readers. */
  label: string;
  /** The brand block above the items. */
  brand?: React.ReactNode;
  /** Below the items, at the foot of the column (a sync line, logout). */
  footer?: React.ReactNode;
};

/**
 * The admin's side navigation: one named `<nav>` landmark on navy, with a brand
 * slot, the items (`NavLink variant="side"`) and a footer slot. The caller
 * marks the current item with `active`.
 */
export function SideNav({
  label,
  brand,
  footer,
  className,
  children,
  ...props
}: SideNavProps) {
  return (
    <nav
      aria-label={label}
      className={cn(
        "flex h-full flex-col gap-6 bg-navy px-3.5 py-5 text-on-navy",
        // Dark, navy and the page are nearly one colour: a line marks the edge.
        "dark:border-line dark:max-lg:border-b dark:lg:border-r",
        className,
      )}
      {...props}
    >
      {brand ? <div className="px-2">{brand}</div> : null}
      <div className="flex flex-col gap-0.5">{children}</div>
      {footer ? <div className="mt-auto px-2.5">{footer}</div> : null}
    </nav>
  );
}
