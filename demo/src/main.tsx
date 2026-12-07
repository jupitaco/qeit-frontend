import "./polyfills";
import "./demo.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { startServer, DATABASE_NAME, type Server } from "./backend/server";
import { seedDemo } from "./backend/seed";
import { DemoApp } from "./routes";
import { navigate } from "./shims/router-store";

const status = document.getElementById("boot-status")!;
const STEPS: Record<string, string> = {
  engine: "Loading the database engine…",
  database: "Starting PostgreSQL in your browser…",
};
let server: Server | null = null;

const boot = async () => {
  document.getElementById("boot")!.hidden = false;
  document.getElementById("root")!.hidden = true;
  server = await startServer((step) => (status.textContent = STEPS[step] ?? step));
  const { rows } = await server.pg.query<{ n: number }>("select count(*)::int as n from users");
  if (rows[0].n === 0) {
    status.textContent = "Entering the sample market's answers…";
    await seedDemo(server, (done, total) => (status.textContent = `Entering the sample market's answers… ${Math.round((done / total) * 100)}%`));
  }
  window.__qeitTransport = server.request;
  // Used once at build time to save the entered sample market (scripts/snapshot.mjs).
  (window as { __qeitSnapshot?: () => Promise<string> }).__qeitSnapshot = async () => {
    const bytes = new Uint8Array(await (await server!.pg.dumpDataDir("gzip")).arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
  };
  navigate("/sign-in", true);
  document.getElementById("boot")!.hidden = true;
  document.getElementById("root")!.hidden = false;
};

/** Throw the sample market away and enter it again from the start. */
const reset = async () => {
  window.__qeitTransport = undefined;
  await server?.close().catch(() => undefined);
  try {
    indexedDB.deleteDatabase(`/pglite/${DATABASE_NAME}`);
  } catch {
    // Nothing was kept.
  }
  root.render(null);
  await boot().catch(fail);
  root.render(<StrictMode><DemoApp onReset={() => void reset()} /></StrictMode>);
};

const fail = (error: unknown) => {
  console.error(error);
  status.textContent = `The demo could not start in this browser: ${(error as Error)?.message ?? error}`;
};

const root = createRoot(document.getElementById("root")!);
boot()
  .then(() => root.render(<StrictMode><DemoApp onReset={() => void reset()} /></StrictMode>))
  .catch(fail);
