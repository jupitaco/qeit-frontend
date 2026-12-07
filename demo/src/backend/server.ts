/**
 * QEIT's backend, running in the browser: PostgreSQL (PGlite, compiled to WebAssembly) with
 * QEIT's own migrations, and QEIT's own route modules answering the screens' requests.
 */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "@qeit-backend/packages/db/src/schema";
import { parseLibrary, compareVersions, type Library, type LibraryStore } from "@qeit/library";
import { audit } from "@qeit/core";
import { registerErrors } from "@qeit-backend/apps/api/src/lib/http";
import { resolveUser } from "@qeit-backend/apps/api/src/lib/auth";
import { systemRoutes } from "@qeit-backend/apps/api/src/routes/system";
import { authRoutes } from "@qeit-backend/apps/api/src/routes/auth";
import { assessmentRoutes } from "@qeit-backend/apps/api/src/routes/assessments";
import { entryRoutes } from "@qeit-backend/apps/api/src/routes/entries";
import { evidenceRoutes } from "@qeit-backend/apps/api/src/routes/evidence";
import { resultRoutes } from "@qeit-backend/apps/api/src/routes/results";
import library10 from "@qeit-backend/packages/library/data/library-1.0.json";
import library20 from "@qeit-backend/packages/library/data/library-2.0.json";
import { FakeApp } from "./fake-fastify";

const migrations = import.meta.glob("@qeit-backend/packages/db/migrations/*.sql", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

export type Server = {
  request: (input: { method: string; path: string; body?: unknown; form?: FormData }) => Promise<{ status: number; data: unknown }>;
  as: (cookies: Record<string, string>) => Server["request"];
  db: ReturnType<typeof drizzle>;
  pg: PGlite;
  persistent: boolean;
  close: () => Promise<void>;
};

const buildLibraries = (): LibraryStore => {
  const libraries = new Map<string, Library>();
  for (const [file, raw] of [["library-1.0.json", library10], ["library-2.0.json", library20]] as const) {
    const library = parseLibrary(raw, file);
    libraries.set(library.version, library);
  }
  const versions = [...libraries.keys()].sort(compareVersions);
  return {
    versions,
    latest: libraries.get(versions[versions.length - 1])!,
    has: (version) => libraries.has(version),
    get: (version) => {
      const library = libraries.get(version);
      if (!library) throw new Error(`Library version ${version} is not installed.`);
      return library;
    },
    translation: () => null,
  };
};

const fromBase64 = async (url: string) => {
  const text = await (await fetch(url)).text();
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
};

/** Where this browser keeps the demo between visits; named after the sample it started from. */
export let DATABASE_NAME = "qeit-demo";

const savedDatabaseExists = async (name: string) => {
  try {
    return (await indexedDB.databases()).some((db) => db.name === `/pglite/${name}`);
  } catch {
    return false;
  }
};

/**
 * The sample market, entered once when the demo was built (assets/qeit-sample.txt: an id line,
 * then the database as a base64 gzip tarball). Without it, the demo enters it on first load.
 */
const loadSnapshot = async () => {
  try {
    const response = await fetch("./assets/qeit-sample.txt");
    if (!response.ok) return null;
    const text = await response.text();
    const newline = text.indexOf("\n");
    const binary = atob(text.slice(newline + 1));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return { id: text.slice(0, newline).trim(), data: new Blob([bytes], { type: "application/x-gzip" }) };
  } catch {
    return null;
  }
};

export const startServer = async (progress: (step: string) => void): Promise<Server> => {
  progress("engine");
  const [pgliteWasmModule, initdbWasmModule, fsData] = await Promise.all([
    fetch("./assets/pglite.wasm").then((r) => r.arrayBuffer()).then((b) => WebAssembly.compile(b)),
    fetch("./assets/initdb.wasm").then((r) => r.arrayBuffer()).then((b) => WebAssembly.compile(b)),
    fromBase64("./assets/pglite-data.txt"),
  ]);
  const snapshot = await loadSnapshot();
  progress("database");
  if (snapshot) DATABASE_NAME = `qeit-demo-${snapshot.id}`;
  const open = (dataDir?: string, loadDataDir?: Blob) =>
    PGlite.create({ dataDir, loadDataDir, pgliteWasmModule, initdbWasmModule, fsBundle: new Blob([fsData]) });
  let pg: PGlite;
  let persistent = true;
  try {
    // Kept in this browser between visits, where the browser allows it.
    const saved = await savedDatabaseExists(DATABASE_NAME);
    pg = await open(`idb://${DATABASE_NAME}`, saved ? undefined : snapshot?.data);
  } catch {
    persistent = false;
    pg = await open(undefined, snapshot?.data);
  }
  await pg.exec("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await pg.query<{ name: string }>("select name from schema_migrations")).rows.map((r) => r.name));
  for (const [path, sql] of Object.entries(migrations).sort(([a], [b]) => a.localeCompare(b))) {
    const name = path.split("/").pop()!;
    if (done.has(name)) continue;
    await pg.transaction(async (tx) => {
      // gen_random_uuid() is built into PostgreSQL 13 and later; PGlite ships without pgcrypto.
      await tx.exec(sql.replace(/create extension if not exists pgcrypto;/i, ""));
      await tx.query("insert into schema_migrations (name) values ($1)", [name]);
    });
  }

  const db = drizzle(pg, { schema });
  const ctx = {
    config: {
      port: 0, host: "", databaseUrl: "", publicUrl: "", secureCookies: false, evidenceDir: "/evidence", exportDir: "/exports", importDir: "/imports",
      smtpConfigured: false, invitationDays: 7, sessionHours: 12,
    },
    pool: null,
    db,
    libraries: buildLibraries(),
    boss: null,
  } as never;

  const app = new FakeApp();
  registerErrors(app as never, async (request: any, status: number, code: string) => {
    const actor = request.user ? { id: request.user.id, label: `${request.user.name} (${request.user.role})` } : { id: null, label: `anonymous (${request.ip})` };
    await audit(db as never, actor, "access.refused", { type: "request" }, { method: request.method, path: request.url.split("?")[0], status, code });
  });
  for (const routes of [systemRoutes, authRoutes, assessmentRoutes, entryRoutes, evidenceRoutes, resultRoutes]) await app.register(routes(ctx) as never);

  // One queue: PGlite runs one query at a time, and the screens send requests side by side.
  let queue: Promise<unknown> = Promise.resolve();
  const as = (cookies: Record<string, string>) => (input: { method: string; path: string; body?: unknown; form?: FormData }) => {
    const run = queue.then(() => app.inject({ ...input, cookies, before: (request) => resolveUser(ctx, request) }));
    queue = run.catch(() => undefined);
    return run;
  };
  const browserCookies: Record<string, string> = {};
  return { request: as(browserCookies), as, db, pg, persistent, close: () => pg.close() };
};
