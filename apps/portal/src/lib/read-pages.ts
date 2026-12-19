import "server-only";

import * as z from "zod/mini";

/** A read the API refused: the region shows its error state, as for an answer off the contract. */
export class ReadFailed extends Error {
  override name = "ReadFailed";
  /** The API's error `code`, when its body names one: a screen may answer a refusal it expects by it. */
  readonly code: string | undefined;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

/** One answer of the API client: the body or the error body, and the response it came with. */
type Answer = Promise<{ data?: unknown; error?: unknown; response: Response }>;

/** The API's `Page[...]`: its items and how many match across all pages. */
export const pageOf = <T extends z.core.SomeType>(item: T) =>
  z.object({ items: z.array(item), total: z.int() });

/** The body of a read, or a throw: an error answer (`ReadFailed`) or a body off the contract is never a default. */
export async function readOne<T>(
  operation: string,
  call: Answer,
  schema: z.ZodMiniType<T>,
): Promise<T> {
  const { data, error, response } = await call;
  if (!response.ok) {
    // The API's error `code` names the refusal in the log; its `detail` never does (Rules of the arc).
    const code = z.safeParse(z.object({ code: z.string() }), error);
    throw new ReadFailed(
      `${operation} answered ${response.status}${code.success ? ` ${code.data.code}` : ""}`,
      code.success ? code.data.code : undefined,
    );
  }
  return schema.parse(data);
}

/** A paged read stops after this many pages, whatever `total` says. */
const MAX_PAGES = 20;

/**
 * Every item of a paged list read, page after page from offset 0, until the items reach the API's `total` or a
 * page comes back empty; at most 20 pages. `fetchPage` asks for one page at the offset given, with the page size
 * it chooses. A refused page throws `ReadFailed`, a page off the contract a parse error.
 */
export async function readAllPages<T extends z.core.SomeType>(
  operation: string,
  fetchPage: (offset: number) => Answer,
  item: T,
): Promise<z.output<T>[]> {
  const schema = pageOf(item);
  const items: z.output<T>[] = [];
  for (let pages = 0; pages < MAX_PAGES; pages += 1) {
    const page = await readOne(operation, fetchPage(items.length), schema);
    items.push(...(page.items as z.output<T>[]));
    if (page.items.length === 0 || items.length >= page.total) break;
  }
  return items;
}
