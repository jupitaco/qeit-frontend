import { PATHS } from "@/contracts/paths";
import type {
  RouteParams,
  RouteRequestBody,
  RouteResponse,
} from "@/contracts/registry";
import type { Routes } from "@/contracts/routes";
import type { z } from "zod";

/**
 * The client for the QEIT API (/api/v1). Every check happens on the server; this only carries requests. Requests and
 * responses are typed by the backend's contract (src/contracts, copied by scripts/sync-contracts.mjs).
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
    public requestId?: string,
  ) {
    super(message);
  }
}

export type RouteId = keyof Routes & keyof typeof PATHS;
type QueryOf<K extends RouteId> = Routes[K] extends { query: z.ZodType }
  ? Partial<z.input<Routes[K]["query"]>>
  : Record<string, string | number | boolean | undefined>;
export type CallInput<K extends RouteId> = {
  params?: Partial<RouteParams<Routes[K]>> & Record<string, string>;
  query?: QueryOf<K>;
  body?: RouteRequestBody<Routes[K]>;
  /** Multipart upload (evidence files, imports). */
  form?: FormData;
  signal?: AbortSignal;
};
export type Result<K extends RouteId> = RouteResponse<Routes[K]>;

/** `/assessments/:id` with `{ id }` → `/assessments/0190…`; the query string is built from defined values only. */
export function routePath<K extends RouteId>(
  id: K,
  input: Pick<CallInput<K>, "params" | "query"> = {},
): string {
  let path: string = PATHS[id][1];
  for (const [key, value] of Object.entries(input.params ?? {}))
    path = path.replace(`:${key}`, encodeURIComponent(String(value)));
  const query = Object.entries(
    (input.query ?? {}) as Record<string, unknown>,
  ).filter(([, v]) => v !== undefined && v !== null && v !== "");
  return query.length
    ? `${path}?${new URLSearchParams(query.map(([k, v]) => [k, String(v)])).toString()}`
    : path;
}

/** Calls one route of the contract by its operation id. */
export async function call<K extends RouteId>(
  id: K,
  input: CallInput<K> = {},
): Promise<Result<K>> {
  const [method] = PATHS[id];
  // A state-changing request without a body sends `{}`, so routes whose body fields are all optional accept it.
  const json = input.form
    ? undefined
    : input.body !== undefined
      ? JSON.stringify(input.body)
      : method === "POST" || method === "PUT" || method === "PATCH"
        ? "{}"
        : undefined;
  const response = await fetch(`/api/v1${routePath(id, input)}`, {
    method,
    credentials: "same-origin",
    headers:
      json !== undefined ? { "content-type": "application/json" } : undefined,
    body: input.form ?? json,
    signal: input.signal,
  });
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  // A session that has ended (signed out elsewhere, idle timeout) sends the person back to sign in.
  if (
    response.status === 401 &&
    !PATHS[id][1].startsWith("/auth/") &&
    typeof window !== "undefined"
  )
    window.dispatchEvent(new Event("qeit:signed-out"));
  if (!response.ok) {
    const error = (
      data as {
        error?: {
          code: string;
          message: string;
          details?: unknown;
          requestId?: string;
        };
      } | null
    )?.error;
    throw new ApiError(
      response.status,
      error?.code ?? "error",
      error?.message ?? response.statusText,
      error?.details,
      error?.requestId,
    );
  }
  return data as Result<K>;
}

/** A download link for a file route (evidence, exports, workbooks): the browser fetches it with the session cookie. */
export const fileUrl = <K extends RouteId>(
  id: K,
  input: Pick<CallInput<K>, "params" | "query"> = {},
) => `/api/v1${routePath(id, input)}`;

/** Every per-item problem the server listed (422 validation and rule errors carry them in `details`). */
export const problemsOf = (
  error: unknown,
): { criterionId?: string; code?: string; message: string }[] => {
  const details = error instanceof ApiError ? error.details : null;
  return Array.isArray(details)
    ? (
        details as { criterionId?: string; code?: string; message: string }[]
      ).filter((d) => d && typeof d.message === "string")
    : [];
};
