/** A thin client for the QEIT API. Every check happens on the server; this only carries requests. */
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public detail?: unknown) {
    super(message);
  }
}

type Options = { method?: string; body?: unknown; form?: FormData; signal?: AbortSignal };

export async function api<T = any>(path: string, options: Options = {}): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    method: options.method ?? (options.body || options.form ? "POST" : "GET"),
    credentials: "same-origin",
    headers: options.body !== undefined ? { "content-type": "application/json" } : undefined,
    body: options.form ?? (options.body !== undefined ? JSON.stringify(options.body) : undefined),
    signal: options.signal,
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  // A session that has ended (signed out elsewhere, idle timeout) sends the person back to sign in.
  if (response.status === 401 && !path.startsWith("/auth/") && typeof window !== "undefined") window.dispatchEvent(new Event("qeit:signed-out"));
  if (!response.ok) throw new ApiError(response.status, data?.error ?? "error", data?.message ?? response.statusText, data?.detail);
  return data as T;
}

export const fileUrl = (path: string) => `/api/v1${path}`;

export type Role = "admin" | "lead" | "owner" | "reviewer" | "authority" | "supervisor" | "executive" | "participant";
export type User = { id: string; email: string; name: string; role: Role; institutionId: string | null; language: string; status?: string };
export type EvidenceClass = "independently-verified" | "operationally-evidenced" | "documented" | "self-declared";
export const EVIDENCE_CLASSES: EvidenceClass[] = ["independently-verified", "operationally-evidenced", "documented", "self-declared"];
export const CEILING: Record<EvidenceClass, number> = { "independently-verified": 5, "operationally-evidenced": 5, documented: 3, "self-declared": 2 };
export type Step = { inPlace: boolean; evidence: string } | null;

export type Assessment = {
  id: string; title: string; libraryVersion: string; cycleType: "full" | "interim"; parentId: string | null; status: string; reviewMode: string;
  startDate: string; endDate: string; permissionRequired: boolean; permissionRef: string | null; permissionRecordedAt?: string | null; institutionId: string | null; submittedAt?: string | null; signoffBody: string; signoffNote: string | null;
  signedOffAt: string | null; closedAt: string | null; createdAt: string;
  progress: { asked: number; answered: number; awaitingReview: number; returned: number; approved: number };
};

export type Criterion = { retired?: boolean; id: string; title: string; prompt: string; metric: boolean; steps: string[]; examples: string[]; core: boolean; measure?: { name: string; unit: string; higherIsBetter: boolean; bands: number[]; reference: number | null; calibrated: boolean } };
export type Dimension = { code: string; name: string; domain: number; principle: number; ref: string; question: string; definition?: string; statements: string[]; oversight: string[]; weight: number; criteria: Criterion[] };
export type Library = { version: string; publishedOn: string; note: string; domains: { name: string; short: string; question: string }[] | null; anchors: string[]; scoring: { dimension: string; composite: string }; weights: number[] | null; dimensions: Dimension[] };

export type Entry = {
  id: string; criterionId: string; steps: Step[] | null; level: number | null; metricLevel: number | null; measured: number | null; notAssessable: boolean; gapNote: string;
  evidenceClass: EvidenceClass; category: string | null; segments: Segment[]; confidence: string | null; findings: Finding[]; comment: string; status: string; version: number;
  updatedByName: string | null; updatedAt: string; evidenceCount: number; scored: { combined: number; ceiling: number; score: number; capped: boolean; confidence: string } | null;
};
export type Segment = { name: string; kind: "channel" | "geography" | "gender" | "other"; level: number | null; material: boolean; missingReason?: string | null };
export type Finding = { statement: string; status: "met" | "partly-met" | "not-met"; note: string };
