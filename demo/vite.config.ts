import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
// The two repositories, checked out side by side.
const frontend = here("../src");
const backend = here("../../qeit-backend");
const shim = (name: string) => here(`./src/shims/${name}`);

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: "@/lib/assets", replacement: here("./src/assets.ts") },
      { find: /^@\//, replacement: `${frontend}/` },
      { find: /^@qeit-backend\//, replacement: `${backend}/` },
      { find: "@qeit/db", replacement: `${backend}/packages/db/src/index.ts` },
      { find: "@qeit/core", replacement: `${backend}/packages/core/src/index.ts` },
      { find: "@qeit/library", replacement: `${backend}/packages/library/src/index.ts` },
      { find: "@qeit/scoring", replacement: `${backend}/packages/scoring/src/index.ts` },
      { find: "next/link", replacement: shim("next-link.tsx") },
      { find: "next/navigation", replacement: shim("next-navigation.ts") },
      { find: /^next-intl$/, replacement: shim("next-intl.tsx") },
      { find: "fastify-type-provider-zod", replacement: shim("fastify-type-provider-zod.ts") },
      { find: "drizzle-orm/node-postgres", replacement: shim("drizzle-node-postgres.ts") },
      { find: /^(node:)?crypto$/, replacement: shim("crypto.ts") },
      { find: /^(node:)?fs\/promises$/, replacement: shim("fs-promises.ts") },
      { find: /^(node:)?fs$/, replacement: shim("fs.ts") },
      { find: /^(node:)?path$/, replacement: shim("path.ts") },
      { find: /^(node:)?url$/, replacement: shim("url.ts") },
      { find: "@node-rs/argon2", replacement: shim("argon2.ts") },
      { find: /^pg$/, replacement: shim("pg.ts") },
      { find: "pg-boss", replacement: shim("empty.ts") },
    ],
    // One copy of each shared library, whichever repository's file imports it.
    dedupe: ["react", "react-dom", "drizzle-orm", "zod", "exceljs", "use-intl", "lucide-react"],
  },
  optimizeDeps: { exclude: ["@electric-sql/pglite"] },
  build: { target: "es2022", outDir: "dist", assetsInlineLimit: 0, chunkSizeWarningLimit: 4000, sourcemap: false },
  server: { fs: { allow: [here(".."), backend] } },
});
