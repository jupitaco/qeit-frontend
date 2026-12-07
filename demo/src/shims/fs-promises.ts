import { files } from "./fs";

export const mkdir = async () => undefined;
export const writeFile = async (path: string, data: Uint8Array | string) => {
  files.set(path, typeof data === "string" ? new TextEncoder().encode(data) : data);
};
export const readFile = async (path: string) => {
  const file = files.get(path);
  if (!file) throw new Error(`No file at ${path} in the demo`);
  return file;
};
export const stat = async (path: string) => {
  const file = files.get(path);
  if (!file) throw new Error(`No file at ${path} in the demo`);
  return { size: file.length };
};
export const unlink = async (path: string) => {
  files.delete(path);
};
export default { mkdir, writeFile, readFile, stat, unlink };
