// Fails when `pnpm audit` reports a high or critical advisory that SECURITY-DECISIONS.md does not
// cover with a dated, named risk decision. Shared by qeit-frontend and qeit-backend.
import { execSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";

let report;
try {
  report = JSON.parse(execSync("pnpm audit --json --audit-level high", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
} catch (error) {
  // pnpm audit exits non-zero when it finds advisories; its JSON is still on stdout.
  report = JSON.parse(error.stdout || "{}");
}
const advisories = Object.values(report.advisories ?? {}).filter((a) => ["high", "critical"].includes(a.severity));
const decisions = existsSync("SECURITY-DECISIONS.md") ? readFileSync("SECURITY-DECISIONS.md", "utf8") : "";
// A decision is a table row naming the advisory, with a date (YYYY-MM-DD) and who decided.
const decided = (a) =>
  decisions.split("\n").some((line) => line.includes(String(a.github_advisory_id ?? a.id)) && /\d{4}-\d{2}-\d{2}/.test(line) && line.split("|").filter((c) => c.trim()).length >= 4);
const open = advisories.filter((a) => !decided(a));
for (const a of advisories) console.log(`${decided(a) ? "decided" : "OPEN   "} ${a.severity.padEnd(8)} ${a.github_advisory_id ?? a.id} ${a.module_name}: ${a.title}`);
if (open.length) {
  console.error(`\n${open.length} high or critical advisories have no risk decision. Fix them, or record a decision in SECURITY-DECISIONS.md.`);
  process.exit(1);
}
console.log(advisories.length ? "Every high or critical advisory has a recorded decision." : "No high or critical advisories.");
