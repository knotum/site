/**
 * `pnpm --filter @knotum/api-client generate`: writes `src/schema.ts` from the
 * vendored `contract/openapi.json`. `sync` runs it after each sync.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { contractFile, generateSchema, schemaFile } from "./contract.ts";

export async function generate(): Promise<void> {
  const schema = await generateSchema(readFileSync(contractFile, "utf8"));
  writeFileSync(schemaFile, schema);
  console.log(`[api-client] wrote ${fileURLToPath(schemaFile)}`);
}

if (import.meta.main) await generate();
