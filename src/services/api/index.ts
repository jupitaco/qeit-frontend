import { OptionsType, ResponseType } from "@/types/api";
import { env } from "../../../env";
import { bindBackendQeitSid, getSession, setBackendQeitSid } from "../session";

const DEFAULT_READ_TIMEOUT_MS = 20_000;
const DEFAULT_MUTATION_TIMEOUT_MS = 60_000;

type ContentType =
  | "application/json"
  | "application/x-www-form-urlencoded"
  | "multipart/form-data";

type RequestConfig = {
  auth?: boolean;
  contentType?: ContentType;
  idempotencyKey?: string;
  requestHeaders?: Record<string, string>;
  timeoutMs?: {
    duration?: number;
    message: string;
  };
};

export class Api {
  static get baseUrl(): string {
    return env.BASE_URL;
  }

  private static defaultTimeoutMs(method: OptionsType<unknown>["method"]) {
    return method === "GET"
      ? DEFAULT_READ_TIMEOUT_MS
      : DEFAULT_MUTATION_TIMEOUT_MS;
  }

  private static async getToken(): Promise<string | null> {
    const session = await getSession();

    console.log("session", session);

    return session?.userData.qeitSid ?? null;
  }

  private static async getHeaders({
    auth = false,
    contentType = "application/json",
  }: Pick<RequestConfig, "auth" | "contentType">): Promise<
    Record<string, string>
  > {
    const headers: Record<string, string> = {
      Accept: "application/json",
      Origin: env.APP_ORIGIN ?? "http://localhost:3000",
    };

    // Don't manually set Content-Type for FormData.
    // The browser needs to add the multipart boundary.
    if (contentType !== "multipart/form-data") {
      headers["Content-Type"] = contentType;
    }

    if (auth) {
      const qeitSid = await this.getToken();

      if (qeitSid) {
        headers.Cookie = qeitSid;
      }
    }

    return headers;
  }

  private static sanitizeRequestHeaders(
    requestHeaders?: Record<string, string>,
  ): Record<string, string> {
    return Object.fromEntries(
      Object.entries(requestHeaders ?? {}).filter(
        ([name]) =>
          !["authorization", "x-idempotency-key"].includes(name.toLowerCase()),
      ),
    );
  }

  private static getRequestBody<T>(
    options: OptionsType<T>,
    headers: Record<string, string>,
  ): BodyInit | undefined {
    if (!("body" in options) || options.body == null) {
      return undefined;
    }

    const { body } = options;

    if (body instanceof FormData) {
      delete headers["Content-Type"];
      return body;
    }

    if (headers["Content-Type"] === "application/x-www-form-urlencoded") {
      return new URLSearchParams(body as Record<string, string>).toString();
    }

    return JSON.stringify(body);
  }

  private static async handleResponse<R>(
    response: Response,
  ): Promise<ResponseType<R>> {
    const setCookieHeader = response.headers.get("set-cookie");

    const qeitSid = setCookieHeader
      ?.split(";")
      .find((cookie) => cookie.trim().startsWith("qeit_sid="));

    if (qeitSid) {
      await setBackendQeitSid(qeitSid);
    }

    if (response.ok) {
      // 204 = successful request with no response body.
      if (response.status === 204) {
        return {
          ok: true,
          status: response.status,
          body: undefined as R,
        };
      }

      const contentType = response.headers.get("content-type");

      // JSON response
      if (contentType?.includes("application/json")) {
        const result: ResponseType<R> = {
          ok: true,
          status: response.status,
          body: (await response.json()) as R,
        };

        if (qeitSid) {
          bindBackendQeitSid(result, qeitSid);
        }
        return result;
      }

      // Non-JSON successful response
      return {
        ok: true,
        status: response.status,
        body: (await response.text()) as R,
      };
    }

    let errorMessage =
      response.status === 502 ? "Bad Gateway" : "An error occurred";

    let errorDescription = "";

    try {
      const contentType = response.headers.get("content-type");

      if (contentType?.includes("application/json")) {
        const errorBody = await response.json();

        errorMessage =
          errorBody.error?.message ?? errorBody.message ?? errorMessage;
        errorDescription = errorBody.error?.code ?? errorBody.description ?? "";
      } else {
        errorDescription = await response.text();
      }
    } catch {
      errorDescription =
        "An unexpected error occurred while processing the response.";
    }

    return {
      ok: false,
      status: response.status,
      body: {
        code: response.status,
        message: errorMessage,
        description: errorDescription,
      },
    };
  }

  private static handleError<R>(error: unknown): ResponseType<R> {
    return {
      ok: false,
      status: 500,
      body: {
        code: 500,
        message: "Unable to complete request. Please check your connection.",
        description: error instanceof Error ? error.message : "Failed to fetch",
      },
    };
  }

  private static handleTimeout<R>(
    timeoutMs: number,
    message?: string,
  ): ResponseType<R> {
    return {
      ok: false,
      status: 504,
      body: {
        code: 504,
        message: message
          ? `Request timed out. ${message}`
          : "Request timed out",
        description: `Request exceeded ${Math.round(
          timeoutMs / 1000,
        )}s timeout`,
      },
    };
  }

  private static handleMissingAuth<R>(): ResponseType<R> {
    return {
      ok: false,
      status: 401,
      body: {
        code: 401,
        message: "Session expired. Please log in again.",
        description: "No session token available for an authenticated request",
      },
    };
  }

  private static async executeFetch(
    url: string,
    method: string,
    headers: Record<string, string>,
    body: BodyInit | undefined,
    timeoutMs: number,
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      return await fetch(url, {
        method,
        headers,
        body,
        cache: "no-cache",
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeoutId);
    }
  }

  static async request<T, R>({
    baseUrl = this.baseUrl,
    options,
    auth = false,
    contentType = "application/json",
    timeoutMs,
    idempotencyKey,
    requestHeaders,
  }: {
    baseUrl?: string;
    options: OptionsType<T>;
  } & RequestConfig): Promise<ResponseType<R>> {
    const headers = {
      ...this.sanitizeRequestHeaders(requestHeaders),
      ...(await this.getHeaders({
        auth,
        contentType,
      })),
    };

    if (idempotencyKey) {
      headers["X-Idempotency-Key"] = idempotencyKey;
    }

    const body = this.getRequestBody(options, headers);

    console.log({ url: baseUrl + options.url });
    const requestUrl = baseUrl + options.url;

    const effectiveTimeoutMs =
      timeoutMs?.duration ?? this.defaultTimeoutMs(options.method);

    const controller = new AbortController();

    const timeoutId = setTimeout(() => controller.abort(), effectiveTimeoutMs);

    try {
      let response = await this.executeFetch(
        requestUrl,
        options.method,
        headers,
        body,
        effectiveTimeoutMs,
      );

      if (response.status === 401) {
        this.handleMissingAuth<R>();
      }

      return this.handleResponse<R>(response);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return this.handleTimeout<R>(effectiveTimeoutMs);
      }

      return this.handleError<R>(error);
    } finally {
      clearTimeout(timeoutId);
    }
  }

  static get<R>(url: string, config?: RequestConfig) {
    return this.request<void, R>({
      options: {
        method: "GET",
        url,
      },
      ...config,
    });
  }

  static post<T, R>(url: string, body?: T, config?: RequestConfig) {
    return this.request<T, R>({
      options: {
        method: "POST",
        url,
        body,
      },
      ...config,
    });
  }

  static put<T, R>(url: string, body: T, config?: RequestConfig) {
    return this.request<T, R>({
      options: {
        method: "PUT",
        url,
        body,
      },
      ...config,
    });
  }

  static patch<T, R>(url: string, body: T, config?: RequestConfig) {
    return this.request<T, R>({
      options: {
        method: "PATCH",
        url,
        body,
      },
      ...config,
    });
  }

  static delete<R>(url: string, config?: RequestConfig) {
    return this.request<void, R>({
      options: {
        method: "DELETE",
        url,
      },
      ...config,
    });
  }
}
