// Fails when an API route has no caller in the web app, so the screens and the API keep the same flows.
// A route counts as called when its id appears as a string ("listFindings") in src/ outside src/contracts.
// Exempt: the read API for API clients (bearer tokens, no screens) and the health probes for infrastructure.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(import.meta.url), "..", "..");
const src = join(root, "src");
const EXEMPT = new Set(["readAssessments", "readResults", "readActions", "healthLive", "healthReady"]);

const paths = readFileSync(join(src, "contracts", "paths.ts"), "utf8");
const ids = [...paths.matchAll(/^\s{2}(\w+): \[/gm)].map((m) => m[1]);
if (ids.length === 0) {
  console.error("check-route-coverage: no routes found in src/contracts/paths.ts");
  process.exit(1);
}

const files = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (full === join(src, "contracts")) continue;
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(name)) files.push(full);
  }
};
walk(src);
const code = files.map((f) => readFileSync(f, "utf8")).join("\n");

const missing = ids.filter((id) => !EXEMPT.has(id) && !new RegExp(`["'\`]${id}["'\`]`).test(code));
if (missing.length) {
  console.error(`${missing.length} API route(s) have no screen in the web app (${relative(root, src)}):\n  ${missing.join("\n  ")}`);
  process.exit(1);
}
console.log(`route coverage: ${ids.length - EXEMPT.size} of ${ids.length} routes used by the web app (${EXEMPT.size} exempt: read API and health)`);
