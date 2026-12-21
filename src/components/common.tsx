"use client";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Badge, Button } from "./ui";
import { problemsOf, type ApiError } from "@/lib/api";

const STATUS_TONES: Record<string, "neutral" | "primary" | "amber" | "success" | "danger" | "violet"> = {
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
  return <Badge tone={STATUS_TONES[status] ?? "neutral"}>{t.has(status) ? t(status) : status}</Badge>;
}

export function Loading() {
  const t = useTranslations("app");
  return (
    <p className="flex items-center gap-2 py-10 text-sm text-muted" role="status">
      <Loader2 size={16} className="animate-spin" /> {t("loading")}
    </p>
  );
}

export function ErrorBox({ error, onRetry }: { error: ApiError | Error | string | null; onRetry?: () => void }) {
  const t = useTranslations("app");
  if (!error) return null;
  const message = typeof error === "string" ? error : error.message;
  const problems = typeof error === "string" ? [] : problemsOf(error).filter((p) => p.message !== message);
  return (
    <div role="alert" className="flex items-start gap-3 rounded-[var(--radius-control)] border border-[#e5c3b9] bg-danger-soft p-3 text-sm text-[#8a3a28]">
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

export function Notice({ tone = "info", children, action }: { tone?: "info" | "warn" | "ok"; children: ReactNode; action?: ReactNode }) {
  const tones = { info: "border-line bg-primary-soft text-primary", warn: "border-[#f0d9a8] bg-[#fff6e3] text-[#7a4f08]", ok: "border-[#c9e2cf] bg-[#e6f2ea] text-[#24623a]" };
  return (
    <div className={`flex flex-col gap-3 rounded-[var(--radius-control)] border p-3 text-sm leading-6 sm:flex-row sm:items-center ${tones[tone]}`}>
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** A level 1 to 5 shown as a short bar and its name, so the number is never colour alone. */
export function LevelBar({ score, max = 5, label }: { score: number | null; max?: number; label?: string | null }) {
  const t = useTranslations("levels");
  if (score === null || Number.isNaN(score)) return <span className="text-sm text-muted">—</span>;
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className="h-1.5 w-16 overflow-hidden rounded-full bg-[#e8eaf0]">
        <span className="block h-full rounded-full bg-primary" style={{ width: `${(score / max) * 100}%` }} />
      </span>
      <span className="text-sm tabular-nums">{Number.isInteger(score) ? score : score.toFixed(2)}</span>
      <span className="text-xs text-muted">{label ?? t(String(Math.max(1, Math.min(5, Math.floor(score)))))}</span>
    </span>
  );
}
