// Enter the sample market once, in a real browser, and save the database beside the demo so
// that visitors start at once instead of waiting for it to be entered.
import { createServer } from "node:http";
import { readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { join, extname } from "node:path";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";

const require = createRequire(new URL("../../package.json", import.meta.url));
const { chromium } = require("@playwright/test");
const dist = new URL("../dist/", import.meta.url).pathname;
const target = join(dist, "assets", "qeit-sample.txt");
if (existsSync(target)) rmSync(target);
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".txt": "text/plain", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff" };
const server = createServer((req, res) => {
  const path = join(dist, decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/$/, "/index.html"));
  if (!path.startsWith(dist) || !existsSync(path)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" }).end(readFileSync(path));
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/google-chrome" });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page:", e.message));
  const started = Date.now();
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForFunction(() => typeof window.__qeitSnapshot === "function", null, { timeout: 600_000 });
  console.log(`sample market entered in ${Math.round((Date.now() - started) / 1000)} s`);
  const base64 = await page.evaluate(() => window.__qeitSnapshot());
  const id = createHash("sha256").update(base64).digest("hex").slice(0, 12);
  writeFileSync(target, `${id}\n${base64}`);
  console.log(`snapshot ${id}: ${(base64.length / 1024 / 1024).toFixed(1)} MB`);
} finally {
  await browser.close();
  server.close();
}
