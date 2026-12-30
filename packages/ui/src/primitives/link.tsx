import NextLink from "next/link";
import { ArrowRight } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "../utils/cn";

/** An address outside the site: it opens in a new tab. */
const EXTERNAL = /^https?:/;
/** Not a route: a mail or phone link, or a jump within the page. */
const PLAIN = /^(mailto:|tel:|#)/;
/** A file on the site, such as `/agb.pdf`: the last path segment has an extension. */
const FILE = /^\/(?:[^/?#]+\/)*[^/?#]+\.[a-z0-9]+(?:[?#]|$)/i;

type SmartLinkProps = Omit<
  React.ComponentProps<"a">,
  "href" | "target" | "rel"
> & {
  href: string;
  /** `false` keeps the scroll position when a route opens (`next/link`); any other address ignores it. */
  scroll?: boolean;
};

/**
 * The one link rule. A route goes through next/link (client-side navigation);
 * an http(s) address opens in a new tab with `rel="noopener noreferrer"`; a
 * mailto:, tel: or #anchor link is a plain anchor; a file on the site
 * (`/agb.pdf`) is a plain anchor with `download`, as next/link would prefetch
 * it like a page and navigate to it client-side. Callers cannot set `target`
 * or `rel`.
 */
export function SmartLink({ href, scroll, ...props }: SmartLinkProps) {
  if (EXTERNAL.test(href))
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...props} />
    );
  if (PLAIN.test(href)) return <a href={href} {...props} />;
  if (FILE.test(href)) return <a href={href} download {...props} />;
  return <NextLink href={href} scroll={scroll} {...props} />;
}

const textLinkVariants = cva("", {
  variants: {
    variant: {
      /** Coral and underlined, in running text. */
      site: "font-medium text-coral underline transition-colors hover:text-coral-2 underline-offset-4",
      /** The same in legal text, with the tighter underline. */
      doc: "font-medium text-coral underline transition-colors hover:text-coral-2 underline-offset-[3px]",
      /** Underlined in the surrounding colour. */
      underline: "underline underline-offset-4",
      /** On navy: the footer's column links. */
      inverse:
        "w-fit text-small text-on-navy-soft transition-colors hover:text-white",
      /** On navy, quieter: the footer's legal and social links. */
      "inverse-muted": "text-on-navy-muted transition-colors hover:text-white",
    },
  },
  defaultVariants: { variant: "site" },
});

type TextLinkProps = SmartLinkProps & VariantProps<typeof textLinkVariants>;

/** A text link on the link rule. */
export function TextLink({ variant, className, ...props }: TextLinkProps) {
  return (
    <SmartLink
      className={cn(textLinkVariants({ variant }), className)}
      {...props}
    />
  );
}

/** A coral text link with a trailing arrow (decorative) on the link rule. */
export function ArrowLink({ className, children, ...props }: SmartLinkProps) {
  return (
    <SmartLink
      className={cn(
        "font-semibold text-coral underline underline-offset-[3px]",
        className,
      )}
      {...props}
    >
      {children} <ArrowRight className="inline size-4" aria-hidden />
    </SmartLink>
  );
}

const navLinkVariants = cva("", {
  variants: {
    variant: {
      /** A row of the mobile menu. */
      menu: "border-b border-line py-3 text-body",
      /** An indented row under a menu entry. */
      "menu-sub": "border-b border-line py-2.5 pl-4 text-small",
      /** An entry of a page's table of contents. */
      toc: "block rounded-lg px-2 py-1.5 transition-colors",
      /** A row of the admin's side navigation, on navy: icon, label, badge. */
      side: "flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-small transition-colors",
      /** A tab of the admin's filter bar: label and count. */
      tab: "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-small font-semibold transition-colors",
    },
    active: { true: "", false: "" },
  },
  compoundVariants: [
    {
      variant: ["menu", "menu-sub"],
      active: true,
      class: "font-semibold text-ink",
    },
    {
      variant: ["menu", "menu-sub"],
      active: false,
      class: "font-medium text-ink-soft",
    },
    {
      variant: "toc",
      active: true,
      class: "bg-surface-2 font-medium text-ink",
    },
    { variant: "toc", active: false, class: "text-ink-soft hover:text-ink" },
    {
      variant: "side",
      active: true,
      class: "bg-overlay-10 font-semibold text-white",
    },
    {
      variant: "side",
      active: false,
      class: "text-on-navy-soft hover:bg-overlay-6 hover:text-white",
    },
    { variant: "tab", active: true, class: "bg-selected text-ink" },
    { variant: "tab", active: false, class: "text-ink-soft hover:text-ink" },
  ],
  defaultVariants: { variant: "menu", active: false },
});

type NavLinkProps = SmartLinkProps &
  VariantProps<typeof navLinkVariants> & {
    /** `side`: the row's icon, decorative and sized by the link. */
    icon?: React.ReactNode;
    /** `side`: a count or mark after the label (an open-items badge). */
    badge?: React.ReactNode;
    /** `tab`: the number of items behind the tab. */
    count?: React.ReactNode;
  };

/**
 * A navigation link that shows whether it is active. For the website's
 * variants `aria-current` is the caller's: a link to the current section is
 * active, but only a link to the current page is `aria-current="page"`. The
 * admin's `side` and `tab` variants mark an active link `aria-current="page"`
 * themselves, unless the caller passes another value.
 */
export function NavLink({
  variant,
  active,
  icon,
  badge,
  count,
  className,
  children,
  ...props
}: NavLinkProps) {
  const current =
    active && (variant === "side" || variant === "tab") ? "page" : undefined;
  return (
    <SmartLink
      aria-current={current}
      className={cn(navLinkVariants({ variant, active }), className)}
      {...props}
    >
      {variant === "side" ? (
        <>
          {icon ? (
            <span aria-hidden className="flex shrink-0 *:size-4.5">
              {icon}
            </span>
          ) : null}
          <span className="min-w-0 flex-1">{children}</span>
          {badge ? (
            // The space keeps the accessible name "Label 2" (flex layout drops it).
            <>
              {" "}
              <span className="rounded-full bg-coral-gradient px-2 text-tag font-bold text-navy tabular-nums">
                {badge}
              </span>
            </>
          ) : null}
        </>
      ) : variant === "tab" ? (
        <>
          {children}
          {count !== undefined ? (
            <>
              {" "}
              <span
                className={cn(
                  "font-medium text-ink-soft tabular-nums",
                  // On the dark `selected` fill the soft ink falls below 4.5:1.
                  active && "dark:text-ink",
                )}
              >
                {count}
              </span>
            </>
          ) : null}
        </>
      ) : (
        children
      )}
    </SmartLink>
  );
}

/**
 * The bar around `tab` links: a named navigation landmark on a sand pill.
 * Each tab is a link, so a filter lives in the address.
 */
export function TabNav({
  label,
  className,
  ...props
}: Omit<React.ComponentProps<"nav">, "aria-label"> & { label: string }) {
  return (
    <nav
      aria-label={label}
      className={cn(
        "flex w-fit max-w-full flex-wrap gap-1.5 rounded-full bg-surface-2 p-1",
        className,
      )}
      {...props}
    />
  );
}
