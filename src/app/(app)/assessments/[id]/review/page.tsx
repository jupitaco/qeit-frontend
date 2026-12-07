"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Check, CheckCheck, Undo2 } from "lucide-react";
import { Badge, Button, Checkbox, EmptyState, Field, Section, Textarea } from "@/components/ui";
import { ErrorBox, Loading, Notice } from "@/components/common";
import { api, type Entry } from "@/lib/api";
import { askedCriteria, useAssessment } from "@/lib/assessment-context";
import { formatDateTime, formatScore } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/session";

type Review = { id: string; criterionId: string; decision: string; reason: string | null; at: string; reviewer: string };
type BatchResult = { actioned: string[]; skipped: { criterionId: string; reason: string }[] };
type ReviewEntry = Entry & { createdBy?: string; updatedBy?: string };

/** Approve or reject many entries in one step, with a record per entry (FR-QEIT-18, 19). */
export default function ReviewPage() {
  const t = useTranslations("review");
  const tc = useTranslations("classes");
  const te = useTranslations("entry");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const { user, can } = useSession();
  const { assessment, library, reload } = useAssessment();
  const entries = useApi<{ entries: ReviewEntry[] }>(`/assessments/${assessment.id}/entries`);
  const past = useApi<{ reviews: Review[] }>(`/assessments/${assessment.id}/reviews`);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BatchResult | null>(null);
  const titles = useMemo(
    () => Object.fromEntries((library ? askedCriteria(library, assessment.cycleType) : []).map((c) => [c.id, c.title])),
    [library, assessment.cycleType],
  );
  if (!can("review.decide")) return <ErrorBox error={tApp("noAccess")} />;
  if (entries.loading && !entries.data) return <Loading />;
  const waiting = (entries.data?.entries ?? [])
    .filter((e) => e.status === "complete")
    .sort((a, b) => a.criterionId.localeCompare(b.criterionId, undefined, { numeric: true }));
  const makerChecker = assessment.reviewMode === "maker-checker";
  const own = (e: ReviewEntry) => makerChecker && (e.updatedBy === user?.id || e.createdBy === user?.id);
  const selectable = waiting.filter((e) => !own(e));
  const toggle = (id: string, on: boolean) =>
    setSelected((s) => {
      const n = new Set(s);
      if (on) n.add(id);
      else n.delete(id);
      return n;
    });
  const decide = async (decision: "approve" | "reject") => {
    setBusy(true);
    setError(null);
    try {
      const r = await api<BatchResult>(`/assessments/${assessment.id}/review`, {
        body: { criterionIds: [...selected], decision, reason: decision === "reject" ? reason : undefined },
      });
      setResult(r);
      setSelected(new Set());
      setReason("");
      await Promise.all([entries.reload(), past.reload(), reload()]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const open = assessment.status === "in-progress";
  const skipLabel = (reasonKey: string) => (t.has(`skipReasons.${reasonKey}`) ? t(`skipReasons.${reasonKey}` as never) : reasonKey);
  return (
    <div className="flex flex-col gap-5">
      <Section title={t("title")} description={t("intro")}>
        <div className="flex flex-col gap-3">
          {makerChecker && <Notice>{t("makerChecker")}</Notice>}
          <ErrorBox error={error} />
          {result && (
            <Notice tone="ok">
              {t("result", { actioned: result.actioned.length, skipped: result.skipped.length })}
              {result.skipped.length > 0 && (
                <span className="block text-xs">{result.skipped.map((s) => `${s.criterionId}: ${skipLabel(s.reason)}`).join(" · ")}</span>
              )}
            </Notice>
          )}
          {waiting.length === 0 ? (
            <EmptyState icon={CheckCheck} title={t("empty")} body={t("intro")} />
          ) : (
            <>
              <div className="flex items-center justify-between">
                <Checkbox
                  checked={selectable.length > 0 && selected.size === selectable.length}
                  onChange={(v) => setSelected(v ? new Set(selectable.map((e) => e.criterionId)) : new Set())}
                >
                  {t("selectAll")}
                </Checkbox>
                <span className="text-sm text-muted" role="status">
                  {t("selected", { count: selected.size })}
                </span>
              </div>
              <ul className="divide-y divide-line/70 rounded-lg border border-line">
                {waiting.map((e) => (
                  <li key={e.criterionId} className="flex items-center gap-3 px-3 py-2">
                    {own(e) ? (
                      <span className="w-5" aria-hidden />
                    ) : (
                      <Checkbox checked={selected.has(e.criterionId)} onChange={(v) => toggle(e.criterionId, v)}>
                        <span className="sr-only">
                          {e.criterionId} {titles[e.criterionId]}
                        </span>
                      </Checkbox>
                    )}
                    <div className="min-w-0 flex-1">
                      <Link href={`/assessments/${assessment.id}/criteria/${e.criterionId}`} className="text-sm text-primary hover:underline">
                        <span className="tabular-nums text-muted">{e.criterionId}</span> {titles[e.criterionId]}
                      </Link>
                      <p className="text-xs text-muted">
                        {e.notAssessable ? te("notAssessable") : `${te("finalScore")} ${formatScore(e.scored?.score, locale)}`} · {tc(e.evidenceClass)} ·{" "}
                        {te("evidence")} {e.evidenceCount} · {e.updatedByName} · {formatDateTime(e.updatedAt, locale)}
                      </p>
                    </div>
                    {own(e) && <Badge tone="amber">{t("own")}</Badge>}
                  </li>
                ))}
              </ul>
              {open && (
                <div className="flex flex-col gap-3 rounded-lg bg-subtle p-3">
                  <div>
                    <Button icon={Check} disabled={busy || selected.size === 0} onClick={() => void decide("approve")}>
                      {t("approve")}
                    </Button>
                  </div>
                  <Field label={t("reason")} htmlFor="batchReason">
                    <Textarea id="batchReason" className="min-h-16 bg-white" value={reason} onChange={(e) => setReason(e.target.value)} />
                  </Field>
                  <div>
                    <Button variant="danger" icon={Undo2} disabled={busy || selected.size === 0 || !reason.trim()} onClick={() => void decide("reject")}>
                      {t("return")}
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </Section>
      <Section title={t("past")}>
        {!past.data?.reviews.length ? (
          <p className="text-sm text-muted">{t("noPast")}</p>
        ) : (
          <ul className="flex flex-col gap-1 text-sm">
            {past.data.reviews.slice(0, 200).map((r) => (
              <li key={r.id} className="flex flex-wrap gap-x-2">
                <span className="tabular-nums text-muted">{r.criterionId}</span>
                <span>{r.decision === "approve" ? te("approve") : te("return")}</span>
                <span className="text-muted">
                  · {r.reviewer} · {formatDateTime(r.at, locale)}
                </span>
                {r.reason && <span className="w-full text-xs text-muted">{r.reason}</span>}
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
