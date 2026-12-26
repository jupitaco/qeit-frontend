"use client";
import { problemsOf, type ApiError } from "@/lib/api";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Badge, Button, Callout } from "./ui";

const STATUS_TONES: Record<
  string,
  "neutral" | "primary" | "amber" | "success" | "danger" | "violet"
> = {
  draft: "neutral",
  in_progress: "primary",
  suspended: "amber",
  in_review: "violet",
  validated: "success",
  closed: "neutral",
  unanswered: "neutral",
  submitted: "violet",
  approved: "success",
  rejected: "danger",
  queued: "neutral",
  running: "amber",
  done: "success",
  failed: "danger",
  uploaded: "neutral",
  previewed: "neutral",
  conflicts: "amber",
  applied: "success",
  open: "primary",
  dropped: "neutral",
  invited: "amber",
  active: "success",
  disabled: "neutral",
  pending: "amber",
  used: "success",
  revoked: "neutral",
  expired: "neutral",
  withdrawn: "neutral",
  purged: "neutral",
};

export function StatusBadge({ status }: { status: string }) {
  const t = useTranslations("status");
  return (
    <Badge tone={STATUS_TONES[status] ?? "neutral"}>
      {t.has(status) ? t(status) : status}
    </Badge>
  );
}

export function Loading() {
  const t = useTranslations("app");
  return (
    <p
      className="flex items-center gap-2 py-10 text-sm text-muted"
      role="status"
    >
      <Loader2 size={16} className="animate-spin" /> {t("loading")}
    </p>
  );
}

/** Before the session is known: the canvas and a quiet spinner. */
export function PageLoading() {
  const t = useTranslations("app");
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-canvas"
      role="status"
    >
      <p className="flex items-center gap-2 text-sm text-muted">
        <Loader2 size={16} className="animate-spin" aria-hidden />{" "}
        {t("loading")}
      </p>
    </div>
  );
}

/** Page loading (System states): grey blocks where the page will be, and a spinner line under them. */
export function PageSkeleton({
  label,
  side = true,
}: {
  label?: string;
  side?: boolean;
}) {
  const t = useTranslations("app");
  const block = "rounded-[var(--radius-control)] bg-[#f1f2f5]";
  return (
    <div className="flex flex-col gap-4" role="status" aria-live="polite">
      <div className="flex flex-col gap-2">
        <span className={`${block} h-6 w-[40%] rounded-md`} />
        <span className={`${block} h-4 w-[60%] rounded-md`} />
      </div>
      <div
        className={`grid gap-4 ${side ? "lg:grid-cols-[minmax(0,1fr)_380px]" : ""}`}
      >
        <div className="flex flex-col gap-4">
          <span className={`${block} h-64`} />
          <span className={`${block} h-40`} />
        </div>
        {side && (
          <div className="hidden flex-col gap-4 lg:flex">
            <span className={`${block} h-48`} />
            <span className={`${block} h-36`} />
          </div>
        )}
      </div>
      <p className="flex items-center gap-2 text-xs text-muted">
        <Loader2 size={14} className="animate-spin" aria-hidden />{" "}
        {label ?? t("loading")}
      </p>
    </div>
  );
}

export function ErrorBox({
  error,
  onRetry,
}: {
  error: ApiError | Error | string | null;
  onRetry?: () => void;
}) {
  const t = useTranslations("app");
  if (!error) return null;
  const message = typeof error === "string" ? error : error.message;
  const problems =
    typeof error === "string"
      ? []
      : problemsOf(error).filter((p) => p.message !== message);
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-[var(--radius-control)] border border-[#e5c3b9] bg-danger-50 p-3 text-sm text-[#8a3a28]"
    >
      <AlertTriangle size={16} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p>{message}</p>
        {problems.length > 0 && (
          <ul className="mt-1 list-disc pl-5">
            {problems.slice(0, 8).map((p, i) => (
              <li key={i}>{p.message}</li>
            ))}
          </ul>
        )}
      </div>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          {t("retry")}
        </Button>
      )}
    </div>
  );
}

/** A callout in the kit's tones: info (primary), warn (amber) and ok (success). */
export function Notice({
  tone = "info",
  title,
  children,
  action,
}: {
  tone?: "info" | "warn" | "ok";
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Callout
      tone={tone === "warn" ? "amber" : tone === "ok" ? "success" : "info"}
      title={title}
      action={action}
    >
      {children}
    </Callout>
  );
}

/** A level 1 to 5 shown as a short bar and its name, so the number is never colour alone. */
export function LevelBar({
  score,
  max = 5,
  label,
}: {
  score: number | null;
  max?: number;
  label?: string | null;
}) {
  const t = useTranslations("levels");
  if (score === null || Number.isNaN(score))
    return <span className="text-sm text-muted">—</span>;
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden
        className="h-1.5 w-16 overflow-hidden rounded-full bg-[#e8eaf0]"
      >
        <span
          className="block h-full rounded-full bg-primary"
          style={{ width: `${(score / max) * 100}%` }}
        />
      </span>
      <span className="text-sm tabular-nums">
        {Number.isInteger(score) ? score : score.toFixed(2)}
      </span>
      <span className="text-xs text-muted">
        {label ?? t(String(Math.max(1, Math.min(5, Math.floor(score)))))}
      </span>
    </span>
  );
}

/** A level chip, "Level 3 · Established": Strong and Leading in success, Established in primary, Developing in amber, a critical gap in danger. */
export function LevelBadge({
  level,
  label,
}: {
  level: number | string | null;
  label?: string | null;
}) {
  const t = useTranslations("levels");
  const tc = useTranslations("common");
  const n = level === null ? null : Number(level);
  if (n === null || Number.isNaN(n))
    return <span className="text-sm text-muted">—</span>;
  const whole = Math.max(1, Math.min(5, Math.floor(n)));
  const tone =
    whole >= 4
      ? "success"
      : whole === 3
        ? "primary"
        : whole === 2
          ? "amber"
          : "danger";
  return (
    <Badge tone={tone}>
      {tc("level", { level: Number.isInteger(n) ? n : n.toFixed(1) })} ·{" "}
      {label ?? t(String(whole))}
    </Badge>
  );
}

/** The composite band chip: HIGH in success, MEDIUM in amber, LOW and NASCENT in danger. */
export function BandBadge({ band }: { band: string | null }) {
  if (!band) return null;
  const tone = /high/i.test(band)
    ? "success"
    : /medium/i.test(band)
      ? "amber"
      : "danger";
  return <Badge tone={tone}>{band}</Badge>;
}
