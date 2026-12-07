export const join = (...parts: string[]) => parts.filter(Boolean).join("/").replace(/\/+/g, "/");
export const dirname = (path: string) => path.replace(/\/[^/]*$/, "") || "/";
export const basename = (path: string) => path.replace(/^.*\//, "");
export const extname = (path: string) => {
  const match = /\.[^./]*$/.exec(basename(path));
  return match ? match[0] : "";
};
export const resolve = join;
export const sep = "/";
export default { join, dirname, basename, extname, resolve, sep };
