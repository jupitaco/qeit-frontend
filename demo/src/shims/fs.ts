/**
 * A small in-memory file system for the browser demo: evidence files uploaded in the demo stay in
 * this page's memory. Reading the library or migrations from disk is never needed here.
 */
export const files = new Map<string, Uint8Array>();
export const existsSync = (path: string) => files.has(path);
export const readFileSync = (path: string) => {
  const file = files.get(path);
  if (!file) throw new Error(`No file at ${path} in the demo`);
  return file;
};
export const readdirSync = () => [] as string[];
export const mkdirSync = () => undefined;
export const writeFileSync = (path: string, data: Uint8Array | string) => {
  files.set(path, typeof data === "string" ? new TextEncoder().encode(data) : data);
};
export const createReadStream = (path: string) => readFileSync(path);
export const createWriteStream = () => {
  throw new Error("Streams are not available in the demo");
};
export default { existsSync, readFileSync, readdirSync, mkdirSync, writeFileSync, createReadStream, createWriteStream };
