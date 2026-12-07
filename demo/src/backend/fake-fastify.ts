/**
 * Just enough of Fastify to run QEIT's own route modules in the browser: routes with zod
 * schemas, the error handler, cookies and one-file uploads. Every rule, check and query in the
 * routes is the installed QEIT's own code.
 */
import type { ZodType } from "zod";

type Schema = { params?: ZodType; querystring?: ZodType; body?: ZodType };
type Route = { method: string; pattern: RegExp; keys: string[]; schema: Schema; handler: (request: any, reply: any) => unknown };
export type Upload = { form: FormData };

const compile = (path: string) => {
  const keys: string[] = [];
  const source = path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/:([A-Za-z]+)/g, (_m, key) => {
    keys.push(key);
    return "([^/]+)";
  });
  return { pattern: new RegExp(`^${source}$`), keys };
};

const validationError = (issues: { path: PropertyKey[]; message: string }[]) =>
  Object.assign(new Error("Validation failed"), {
    code: "FST_ERR_VALIDATION",
    statusCode: 400,
    validation: issues.map((issue) => ({ instancePath: `/${issue.path.map(String).join("/")}`, message: issue.message })),
  });

export class FakeApp {
  routes: Route[] = [];
  errorHandler: ((error: unknown, request: any, reply: any) => unknown) | null = null;
  prefix = "";

  private add(method: string, path: string, options: unknown, handler?: Route["handler"]) {
    if (typeof options === "function") {
      handler = options as Route["handler"];
      options = {};
    }
    const { pattern, keys } = compile(this.prefix + path);
    this.routes.push({ method, pattern, keys, schema: ((options as { schema?: Schema })?.schema ?? {}) as Schema, handler: handler! });
  }
  get(path: string, options: unknown, handler?: Route["handler"]) {
    this.add("GET", path, options, handler);
  }
  post(path: string, options: unknown, handler?: Route["handler"]) {
    this.add("POST", path, options, handler);
  }
  put(path: string, options: unknown, handler?: Route["handler"]) {
    this.add("PUT", path, options, handler);
  }
  patch(path: string, options: unknown, handler?: Route["handler"]) {
    this.add("PATCH", path, options, handler);
  }
  delete(path: string, options: unknown, handler?: Route["handler"]) {
    this.add("DELETE", path, options, handler);
  }
  setErrorHandler(handler: FakeApp["errorHandler"]) {
    this.errorHandler = handler;
  }
  async register(plugin: (app: FakeApp, options: object) => unknown) {
    await plugin(this, {});
  }
  addHook() {}
  decorateRequest() {}

  /** Answer one request, as the API would over HTTP. */
  async inject(input: { method: string; path: string; body?: unknown; form?: FormData; cookies: Record<string, string>; before?: (request: any) => Promise<void> }) {
    const [pathname, search = ""] = input.path.split("?");
    const route = this.routes.find((r) => r.method === input.method && r.pattern.test(pathname));
    const reply = {
      statusCode: 200,
      sent: false,
      payload: undefined as unknown,
      headers: {} as Record<string, string>,
      status(code: number) {
        reply.statusCode = code;
        return reply;
      },
      code(code: number) {
        return reply.status(code);
      },
      header(name: string, value: string) {
        reply.headers[name] = value;
        return reply;
      },
      type(value: string) {
        return reply.header("content-type", value);
      },
      send(payload?: unknown) {
        reply.sent = true;
        reply.payload = payload;
        return reply;
      },
      setCookie(name: string, value: string) {
        input.cookies[name] = value;
        return reply;
      },
      clearCookie(name: string) {
        delete input.cookies[name];
        return reply;
      },
    };
    if (!route) return { status: 404, data: { error: "not-found", message: `No route for ${input.method} ${pathname}` } };
    const match = route.pattern.exec(pathname)!;
    const request: any = {
      method: input.method,
      url: `/api/v1${input.path}`,
      params: Object.fromEntries(route.keys.map((key, i) => [key, decodeURIComponent(match[i + 1])])),
      query: Object.fromEntries(new URLSearchParams(search)),
      body: input.body === undefined ? undefined : JSON.parse(JSON.stringify(input.body)),
      headers: {},
      cookies: input.cookies,
      user: null,
      ip: "this browser",
      log: { error: (e: unknown) => console.error(e), info: () => {}, warn: () => {} },
      file: async (options?: { limits?: { fileSize?: number } }) => {
        const file = input.form?.get("file");
        if (!input.form || !(file instanceof File)) return undefined;
        const fields: Record<string, { value: string }> = {};
        for (const [key, value] of input.form.entries()) if (typeof value === "string") fields[key] = { value };
        const buffer = new Uint8Array(await file.arrayBuffer());
        const limit = options?.limits?.fileSize ?? Infinity;
        return { filename: file.name, mimetype: file.type, fields, toBuffer: async () => buffer.slice(0, Math.min(buffer.length, limit)), file: { truncated: buffer.length > limit } };
      },
    };
    try {
      // As in Fastify: the session is read first, then the request is validated.
      await input.before?.(request);
      for (const part of ["params", "querystring", "body"] as const) {
        const schema = route.schema[part];
        if (!schema) continue;
        const key = part === "querystring" ? "query" : part;
        const parsed = schema.safeParse(request[key] ?? (part === "body" ? undefined : {}));
        if (!parsed.success) throw validationError(parsed.error.issues);
        request[key] = parsed.data;
      }
      const result = await route.handler(request, reply);
      const payload = reply.sent ? reply.payload : result;
      return { status: reply.statusCode, data: serialise(payload) };
    } catch (error) {
      if (!this.errorHandler) throw error;
      await this.errorHandler(error, request, reply);
      return { status: reply.statusCode, data: serialise(reply.payload) };
    }
  }
}

/** What would cross the wire: JSON, with dates as text. Files are not sent back in the demo. */
const serialise = (payload: unknown) => {
  if (payload === undefined || payload === null) return null;
  if (payload instanceof Uint8Array || typeof payload === "string") return null;
  return JSON.parse(JSON.stringify(payload));
};
