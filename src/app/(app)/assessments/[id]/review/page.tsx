"use client";
import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Check, CheckCheck, Undo2 } from "lucide-react";
import { Badge, Button, Checkbox, EmptyState, Field, Section, StatTile, Textarea } from "@/components/ui";
import { ErrorBox, Loading, Notice } from "@/components/common";
import { call } from "@/lib/api";
import { useAssessment } from "@/lib/assessment-context";
import { formatDateTime } from "@/lib/format";
import { useCall } from "@/lib/use-api";

/** Approve or reject many entries in one action, with one record each (AC-QEIT-07, 36). Maker-checker is enforced by the server. */
export default function ReviewPage() {
  const t = useTranslations("review");
  const te = useTranslations("entry");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const { assessment, library, can, reload } = useAssessment();
  const queue = useCall("getReviewQueue", { params: { id: assessment.id } });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [result, setResult] = useState<{ approved: number; rejected: number; refused: string[] } | null>(null);
  if (!can("review.decide")) return <ErrorBox error={tApp("noAccess")} />;
  if (queue.loading && !queue.data) return <Loading />;
  if (queue.error) return <ErrorBox error={queue.error} onRetry={queue.reload} />;
  const items = queue.data?.items ?? [];
  const decidable = items.filter((i) => i.canDecide);
  const toggle = (id: string, on: boolean) => setSelected((s) => {
    const next = new Set(s);
    if (on) next.add(id);
    else next.delete(id);
    return next;
  });
  const decide = async (action: "approve" | "reject") => {
    setBusy(true);
    setError(null);
    try {
      const res = await call("reviewBatch", { params: { id: assessment.id }, body: { items: [...selected].map((responseId) => ({ responseId, action, reason: action === "reject" ? reason : null })) } });
      setResult({
        approved: res.items.filter((i) => i.outcome === "approved").length,
        rejected: res.items.filter((i) => i.outcome === "rejected").length,
        refused: res.items.filter((i) => i.outcome === "refused").map((i) => i.reason ?? ""),
      });
      setSelected(new Set());
      setReason("");
      await Promise.all([queue.reload(), reload()]);
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  const answer = (i: (typeof items)[number]) =>
    i.notAssessable ? te("notAssessable") : i.ratingLevel ? te("levelN", { level: i.ratingLevel }) : i.qualitativeCategory ? `${library.qualitativeCategories.find((c) => c.key === i.qualitativeCategory)?.label ?? i.qualitativeCategory}${i.improvementLoopClosed ? ` · ${te("loopClosedShort")}` : ""}` : "—";
  return (
    <div className="flex flex-col gap-5">
      {queue.data && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile label={t("submitted")} value={queue.data.counts.submitted} />
          <StatTile label={t("approved")} value={queue.data.counts.approved} />
          <StatTile label={t("rejected")} value={queue.data.counts.rejected} />
          <StatTile label={t("draft")} value={queue.data.counts.draft} />
        </div>
      )}
      <ErrorBox error={error} />
      {result && (
        <Notice tone="ok">
          {t("done", { approved: result.approved, rejected: result.rejected })}
          {result.refused.length > 0 && <span className="block">{t("refused", { list: result.refused.join("; ") })}</span>}
        </Notice>
      )}
      {items.length === 0 ? (
        <EmptyState icon={CheckCheck} title={t("empty")} body={t("emptyBody")} />
      ) : (
        <Section
          title={t("title")}
          description={t("intro")}
          action={<Checkbox checked={selected.size === decidable.length && decidable.length > 0} onChange={(on) => setSelected(on ? new Set(decidable.map((i) => i.responseId)) : new Set())}>{t("selectAll")}</Checkbox>}
        >
          <ul className="flex flex-col divide-y divide-line/70">
            {items.map((i) => (
              <li key={i.responseId} className="flex items-start gap-3 py-3">
                <div className="pt-1">
                  <Checkbox checked={selected.has(i.responseId)} onChange={(on) => toggle(i.responseId, on)}>
                    <span className="sr-only">{i.criterionId}</span>
                  </Checkbox>
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <Link href={`/assessments/${assessment.id}/criteria/${i.criterionId}`} className="font-medium text-primary hover:underline">
                    {i.criterionId} {i.title ?? ""}
                  </Link>
                  <p className="text-muted">{i.statement}</p>
                  <p className="mt-1 text-xs text-muted">
                    {answer(i)} · {te("confidence")}: {i.confidenceGrade ?? "—"} · {te("evidenceCount", { count: i.evidenceCount })} · {i.enteredBy.name} · {formatDateTime(i.enteredAt, locale)}
                  </p>
                  {!i.canDecide && i.reasonIfNot && <Badge tone="amber" className="mt-1">{i.reasonIfNot}</Badge>}
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
            <Field label={t("reason")} htmlFor="reason" hint={t("reasonHint")}>
              <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button icon={Check} disabled={busy || selected.size === 0} onClick={() => void decide("approve")}>{t("approve", { count: selected.size })}</Button>
              <Button variant="danger" icon={Undo2} disabled={busy || selected.size === 0 || !reason.trim()} onClick={() => void decide("reject")}>{t("reject", { count: selected.size })}</Button>
            </div>
          </div>
        </Section>
      )}
    </div>
  );
}
