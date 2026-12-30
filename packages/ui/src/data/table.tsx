import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "../utils/cn";

/**
 * A column's width, named by size: `xs` to `2xl` are fixed (4 rem to 8.5 rem),
 * `fill` takes what the fixed columns leave. A width includes the cell's
 * padding (1 rem, the first and last cell 1.5 rem), so a middle cell's
 * content is 3, 4, 5, 6, 7 and 7.5 rem wide, the first and last cell's 0.5 rem
 * less. The widths hold whatever the cells contain.
 */
type ColumnWidth = "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "fill";

const columnWidths: Record<ColumnWidth, string> = {
  xs: "w-16",
  sm: "w-20",
  md: "w-24",
  lg: "w-28",
  xl: "w-32",
  "2xl": "w-34",
  fill: "",
};

type TableProps = Omit<React.ComponentProps<"table">, "aria-label"> & {
  /** The table's name, for screen readers. */
  label: string;
  /**
   * One width per column, left to right; the header and every row follow it. A column that shows only at some
   * widths of the screen takes the classes that hide it, the same as on its header and its cells.
   */
  columns: (ColumnWidth | { width: ColumnWidth; className?: string })[];
};

/**
 * A semantic `<table>` with a fixed layout: the column widths come from
 * `columns`, never from the content, so a long recipient cannot widen its
 * column or push its neighbours. A cell that must stay on one line truncates
 * (`TableCell truncate`). Below its minimum width the table scrolls sideways
 * inside its own container.
 */
export function Table({
  label,
  columns,
  className,
  children,
  ...props
}: TableProps) {
  return (
    <div className="overflow-x-auto">
      <table
        className={cn(
          "w-full min-w-176 table-fixed border-collapse text-small",
          className,
        )}
        {...props}
      >
        <caption className="sr-only">{label}</caption>
        <colgroup>
          {columns.map((column, index) => {
            const { width, className } =
              typeof column === "string"
                ? { width: column, className: undefined }
                : column;
            return (
              <col key={index} className={cn(columnWidths[width], className)} />
            );
          })}
        </colgroup>
        {children}
      </table>
    </div>
  );
}

export function TableHead({
  className,
  ...props
}: React.ComponentProps<"thead">) {
  return (
    <thead
      className={cn("border-b-2 border-strong bg-surface-2", className)}
      {...props}
    />
  );
}

/** The rows, a hairline between each. */
export function TableBody({
  className,
  ...props
}: React.ComponentProps<"tbody">) {
  return <tbody className={cn("divide-y divide-line", className)} {...props} />;
}

type TableRowProps = React.ComponentProps<"tr"> & {
  /** The row the page is about (a selected invoice): marked `aria-current="true"`. */
  current?: boolean;
};

/** A row; the current one has a tinted ground and a bar on its first cell. */
export function TableRow({ current, className, ...props }: TableRowProps) {
  return (
    <tr
      aria-current={current ? "true" : undefined}
      className={cn(current && "bg-bg *:first:shadow-marker", className)}
      {...props}
    />
  );
}

const alignVariants = cva("", {
  variants: {
    align: { start: "text-left", center: "text-center", end: "text-right" },
  },
  defaultVariants: { align: "start" },
});

type Align = VariantProps<typeof alignVariants>;

/** A column header: small caps, scoped to its column. */
export function TableHeader({
  align,
  className,
  ...props
}: Omit<React.ComponentProps<"th">, "align"> & Align) {
  return (
    <th
      scope="col"
      className={cn(
        "px-2 py-2.5 text-caption font-bold tracking-wider uppercase first:pl-4 last:pr-4",
        alignVariants({ align }),
        className,
      )}
      {...props}
    />
  );
}

type TableCellProps = Omit<React.ComponentProps<"td">, "align"> &
  Align & {
    /**
     * Keep the content on one line and cut it with an ellipsis. Put the full
     * text in a `title` or elsewhere on the page; text that must stay whole
     * (a number) takes `numeric` instead.
     */
    truncate?: boolean;
    /** The cell's figures keep their width and stay on one line (a date, an amount). */
    numeric?: boolean;
  };

/** A cell; text wraps inside its column unless it truncates. */
export function TableCell({
  align,
  truncate,
  numeric,
  className,
  ...props
}: TableCellProps) {
  return (
    <td
      className={cn(
        "px-2 py-3 break-words first:pl-4 last:pr-4",
        alignVariants({ align }),
        truncate && "truncate",
        numeric && "tabular-nums whitespace-nowrap",
        className,
      )}
      {...props}
    />
  );
}
