/** A PDF import is the file's bytes: the Turbopack `bytes` rule of `next.config.ts`. */
declare module "*.pdf" {
  const bytes: Uint8Array<ArrayBuffer>;
  export default bytes;
}
