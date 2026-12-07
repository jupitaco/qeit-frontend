export const fileURLToPath = (url: string | URL) => String(url);
export const pathToFileURL = (path: string) => new URL(`file://${path}`);
export default { fileURLToPath, pathToFileURL };
