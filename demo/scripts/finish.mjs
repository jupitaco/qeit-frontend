// After the build: put PGlite's engine files where the demo loads them, in forms the artifact
// host serves (its data file as base64 text), and drop files the page never loads.
import { copyFileSync, readFileSync, writeFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
const pglite = new URL("../node_modules/@electric-sql/pglite/dist/", import.meta.url).pathname;
const assets = new URL("../dist/assets/", import.meta.url).pathname;
for (const name of readdirSync(assets)) {
  if (/\.(data|map)$/.test(name) || /^(pglite|initdb)-.*\.wasm$/.test(name)) rmSync(join(assets, name));
}
copyFileSync(join(pglite, "pglite.wasm"), join(assets, "pglite.wasm"));
copyFileSync(join(pglite, "initdb.wasm"), join(assets, "initdb.wasm"));
writeFileSync(join(assets, "pglite-data.txt"), readFileSync(join(pglite, "pglite.data")).toString("base64"));
const kinds = {};
for (const name of readdirSync(assets)) kinds[name.split(".").pop()] = (kinds[name.split(".").pop()] ?? 0) + 1;
console.log("demo assets:", kinds);
