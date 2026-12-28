"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Check, CheckCheck, ChevronLeft, ChevronRight, FileText, Link2, Undo2 } from "lucide-react";
import { Badge, Button, ButtonLink, Checkbox, EmptyState, Fact, Field, PageHeader, Section, SegmentedTabs, Textarea } from "@/components/ui";
import { ErrorBox, Notice, PageSkeleton, StatusBadge } from "@/components/common";
import { call } from "@/lib/api";
import { criterionName, useAssessment } from "@/lib/assessment-context";
import { formatDate, formatDateTime, formatDecimal } from "@/lib/format";
import { useShellLeaf } from "@/lib/shell";
import { useCall } from "@/lib/use-api";
import type { ReviewQueueItem } from "@/lib/types";

type Tab = "waiting" | "returned" | "approved";

/** Review queue (Figma "Review queue" and "Review an entry"): maker-checker decisions, one by one or several at once (AC-QEIT-07, 36). */
export default function ReviewPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Review />
    </Suspense>
  );
}

function Review() {
  const t = useTranslations("review");
  const tApp = useTranslations("app");
  const { assessment, can, reload } = useAssessment();
  const params = useSearchParams();
  const queue = useCall("getReviewQueue", can("review.decide") ? { params: { id: assessment.id } } : null);
  const entry = params.get("entry");
  if (!can("review.decide")) return <ErrorBox error={tApp("noAccess")} />;
  if (queue.loading && !queue.data) return <PageSkeleton />;
  if (queue.error) return <ErrorBox error={queue.error} onRetry={queue.reload} />;
  const items = queue.data?.items ?? [];
  const index = entry ? items.findIndex((i) => i.responseId === entry) : -1;
  const refresh = async () => {
    await Promise.all([queue.reload(), reload()]);
  };
  if (entry && index >= 0) return <Entry items={items} index={index} onDecided={refresh} />;
  return <Queue items={items} counts={queue.data?.counts ?? null} onDecided={refresh} notFound={Boolean(entry)} label={t("title")} />;
}

function Queue({ items, counts, onDecided, notFound }: { items: ReviewQueueItem[]; counts: { submitted: number; approved: number; rejected: number; draft: number } | null; onDecided: () => Promise<void>; notFound: boolean; label: string }) {
  const t = useTranslations("review");
  const tc = useTranslations("criteria");
  const locale = useLocale();
  const { assessment, library, responses } = useAssessment();
  const [tab, setTab] = useState<Tab>("waiting");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [result, setResult] = useState<{ approved: number; rejected: number; refused: string[] } | null>(null);
  const decidable = items.filter((i) => i.canDecide);
  const names = new Map(library.dimensions.flatMap((d) => d.criteria.map((c) => [c.id, criterionName(c)] as const)));
  const returned = responses.filter((r) => r.status === "rejected");
  const approved = responses.filter((r) => r.status === "approved");
  const label = (k: Tab) => `${t(`tabs.${k}`)} · ${k === "waiting" ? items.length : k === "returned" ? returned.length : approved.length}`;
  const toggle = (id: string, on: boolean) =>
    setSelected((s) => {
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
      await onDecided();
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  const base = `/assessments/${assessment.id}`;
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={t("title")} description={t("queueIntro", { count: items.length })} />
      {notFound && <Notice>{t("entryGone")}</Notice>}
      <ErrorBox error={error} />
      {result && (
        <Notice tone="ok">
          {t("done", { approved: result.approved, rejected: result.rejected })}
          {result.refused.length > 0 && <span className="block">{t("refused", { list: result.refused.join("; ") })}</span>}
        </Notice>
      )}
      <div className="max-w-full overflow-x-auto">
        <SegmentedTabs options={(["waiting", "returned", "approved"] as Tab[]).map(label)} value={label(tab)} onChange={(v) => setTab((["waiting", "returned", "approved"] as Tab[]).find((k) => label(k) === v)!)} label={t("title")} />
      </div>
      {tab === "waiting" ? (
        items.length === 0 ? (
          <EmptyState icon={CheckCheck} heading="h2" title={t("empty")} body={counts ? t("emptyCounts", { approved: counts.approved, rejected: counts.rejected }) : t("emptyBody")} />
        ) : (
          <section className="overflow-hidden rounded-[var(--radius-control)] border border-line bg-white">
            <div className="overflow-x-auto" tabIndex={0}>
              <table className="qt stack-mobile min-w-[820px]">
                <thead>
                  <tr>
                    <th className="w-10">
                      <Checkbox checked={selected.size === decidable.length && decidable.length > 0} onChange={(on) => setSelected(on ? new Set(decidable.map((i) => i.responseId)) : new Set())}>
                        <span className="sr-only">{t("selectAll")}</span>
                      </Checkbox>
                    </th>
                    <th>{tc("criterion")}</th>
                    <th>{tc("title")}</th>
                    <th>{tc("owner")}</th>
                    <th>{t("submittedAt")}</th>
                    <th>{tc("level")}</th>
                    <th>{tc("evidence")}</th>
                    <th>
                      <span className="sr-only">{t("open")}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((i) => (
                    <tr key={i.responseId}>
                      <td data-label="">
                        {i.canDecide && (
                          <Checkbox checked={selected.has(i.responseId)} onChange={(on) => toggle(i.responseId, on)}>
                            <span className="sr-only">{i.criterionId}</span>
                          </Checkbox>
                        )}
                      </td>
                      <td data-label={tc("criterion")} className="whitespace-nowrap font-mono text-xs font-medium">{i.criterionId}</td>
                      <td data-label={tc("title")} className="max-w-[320px] truncate">{i.title ?? names.get(i.criterionId) ?? ""}</td>
                      <td data-label={tc("owner")} className="whitespace-nowrap">{i.enteredBy.name}</td>
                      <td data-label={t("submittedAt")} className="whitespace-nowrap">{formatDate(i.enteredAt, locale)}</td>
                      <td data-label={tc("level")}>{i.notAssessable ? "—" : (i.ratingLevel ?? "—")}</td>
                      <td data-label={tc("evidence")}>{i.evidenceCount}</td>
                      <td data-label="" className="text-right">
                        {i.canDecide ? (
                          <ButtonLink href={`${base}/review?entry=${i.responseId}`} size="sm" variant="secondary">
                            {t("open")}
                          </ButtonLink>
                        ) : (
                          <span className="text-sm text-muted" title={i.reasonIfNot ?? undefined}>
                            {t("notYours")}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col gap-3 border-t border-line p-4">
              <p className="text-sm text-muted">{t("selected", { count: selected.size })}</p>
              <Field label={t("reason")} htmlFor="reason" hint={t("reasonHint")}>
                <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>
              <div className="flex flex-wrap gap-2">
                <Button icon={Check} disabled={busy || selected.size === 0} onClick={() => void decide("approve")}>
                  {t("approve", { count: selected.size })}
                </Button>
                <Button variant="danger" icon={Undo2} disabled={busy || selected.size === 0 || !reason.trim()} onClick={() => void decide("reject")}>
                  {t("reject", { count: selected.size })}
                </Button>
              </div>
            </div>
          </section>
        )
      ) : (
        <section className="overflow-hidden rounded-[var(--radius-control)] border border-line bg-white">
          {(tab === "returned" ? returned : approved).length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted">{t("noneHere")}</p>
          ) : (
            <div className="overflow-x-auto" tabIndex={0}>
              <table className="qt stack-mobile min-w-[720px]">
                <thead>
                  <tr>
                    <th>{tc("criterion")}</th>
                    <th>{tc("title")}</th>
                    <th>{tc("owner")}</th>
                    <th>{t("decidedBy")}</th>
                    <th>{tc("status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {(tab === "returned" ? returned : approved).map((r) => (
                    <tr key={r.id}>
                      <td data-label={tc("criterion")} className="whitespace-nowrap font-mono text-xs font-medium">
                        <Link href={`${base}/criteria/${r.criterionId}`} className="hover:underline">
                          {r.criterionId}
                        </Link>
                      </td>
                      <td data-label={tc("title")} className="max-w-[320px] truncate">{names.get(r.criterionId) ?? ""}</td>
                      <td data-label={tc("owner")} className="whitespace-nowrap">{r.enteredBy.name}</td>
                      <td data-label={t("decidedBy")} className="max-w-[280px] truncate">
                        {r.lastReview ? `${r.lastReview.reviewer.name}${r.lastReview.reason ? ` · ${r.lastReview.reason}` : ""}` : "—"}
                      </td>
                      <td data-label={tc("status")}>
                        <StatusBadge status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/** Review an entry: what the owner submitted, its evidence and history, and the decision. */
function Entry({ items, index, onDecided }: { items: ReviewQueueItem[]; index: number; onDecided: () => Promise<void> }) {
  const t = useTranslations("review");
  const te = useTranslations("entry");
  const tcl = useTranslations("classes");
  const locale = useLocale();
  const router = useRouter();
  const { assessment, library, responses, evidence, result: score } = useAssessment();
  const item = items[index]!;
  useShellLeaf(t("entryCrumb", { id: item.criterionId }));
  const response = responses.find((r) => r.id === item.responseId) ?? responses.find((r) => r.criterionId === item.criterionId);
  const history = useCall("getResponseHistory", { params: { id: assessment.id, criterionId: item.criterionId } });
  const [action, setAction] = useState<"approve" | "reject">("approve");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [tried, setTried] = useState(false);
  const base = `/assessments/${assessment.id}/review`;
  const prev = items[index - 1];
  const next = items[index + 1];
  const trace = score?.criteria[item.criterionId];
  const dimTrace = score?.dimensions[item.dimensionCode];
  const items4 = evidence.filter((e) => e.criterionId === item.criterionId && e.status === "active");
  const category = item.qualitativeCategory ? (library.qualitativeCategories.find((c) => c.key === item.qualitativeCategory)?.label ?? item.qualitativeCategory) : null;
  const decide = async () => {
    setTried(true);
    if (action === "reject" && !reason.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await call("reviewBatch", { params: { id: assessment.id }, body: { items: [{ responseId: item.responseId, action, reason: action === "reject" ? reason : null }] } });
      const refused = res.items.find((i) => i.outcome === "refused");
      if (refused) throw new Error(refused.reason ?? t("refusedOne"));
      await onDecided();
      router.push(next ? `${base}?entry=${next.responseId}` : base);
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={`${item.criterionId} · ${item.title ?? ""}`}
        description={t("entryIntro", { name: item.enteredBy.name, date: formatDate(item.enteredAt, locale), revision: item.revision, n: index + 1, total: items.length })}
        actions={
          <>
            {prev ? (
              <ButtonLink href={`${base}?entry=${prev.responseId}`} variant="secondary" icon={ChevronLeft}>
                {t("previous")}
              </ButtonLink>
            ) : (
              <Button variant="secondary" icon={ChevronLeft} disabled>
                {t("previous")}
              </Button>
            )}
            {next ? (
              <ButtonLink href={`${base}?entry=${next.responseId}`} variant="secondary" iconRight={ChevronRight}>
                {t("next")}
              </ButtonLink>
            ) : (
              <Button variant="secondary" iconRight={ChevronRight} disabled>
                {t("next")}
              </Button>
            )}
          </>
        }
      />
      <ErrorBox error={error} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Section title={t("entry")} description={t("entryWhat")}>
            <div className="flex flex-col gap-3">
              <div className="grid gap-2 sm:grid-cols-3">
                <Fact label={t("level")} value={item.notAssessable ? te("notAssessable") : item.ratingLevel ? `${item.ratingLevel} · ${library.levels.find((l) => l.level === item.ratingLevel)?.label ?? ""}` : "—"} />
                <Fact label={te("orCategory")} value={category ? `${category}${item.improvementLoopClosed ? ` · ${te("loopClosedShort")}` : ""}` : te("noCategory")} />
                <Fact label={te("confidence")} value={item.confidenceGrade ? `${item.confidenceGrade} · ${te(`gradeWords.${item.confidenceGrade}`)}` : "—"} />
              </div>
              <div>
                <p className="text-xs leading-4 text-muted">{te("conclusion")}</p>
                <p className="whitespace-pre-line text-sm leading-6 text-ink">{response?.conclusion || response?.notAssessableNote || "—"}</p>
              </div>
            </div>
          </Section>
          {response && response.metricValues.length > 0 && (
            <Section title={te("indicators")} bodyClassName="p-0">
              <div className="overflow-x-auto" tabIndex={0}>
                <table className="qt">
                  <thead>
                    <tr>
                      <th>{t("indicator")}</th>
                      <th>{t("value")}</th>
                      <th>{t("period")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {response.metricValues.map((m) => (
                      <tr key={m.indicatorId}>
                        <td className="font-mono text-xs">{m.indicatorId}</td>
                        <td className="font-mono text-xs">{m.value ?? "NA"} {m.unit ?? ""}</td>
                        <td>{m.period ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}
          <Section title={t("evidence")} description={t("evidenceIntro")} bodyClassName="p-0">
            {items4.length ? (
              <ul className="py-1.5">
                {items4.map((e) => (
                  <li key={e.id} className="flex items-center gap-3 px-4 py-2">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-subtle text-ink">{e.kind === "file" ? <FileText size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}</span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm leading-5 text-ink">{e.kind === "file" ? e.originalName : e.referenceText}</span>
                      <span className="truncate text-xs leading-4 text-muted">{tcl(e.evidenceClass)} · {e.uploadedBy.name}</span>
                    </span>
                    <Badge>{tcl(e.evidenceClass)}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-4 text-sm text-muted">{t("noEvidence")}</p>
            )}
          </Section>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Section variant="form" title={t("decision")} description={t("decisionIntro")}>
            <div className="flex flex-col gap-2">
              {(["approve", "reject"] as const).map((a) => (
                <label key={a} className={`flex cursor-pointer items-start gap-2.5 rounded-[var(--radius-control)] border px-3 py-2.5 ${action === a ? "border-primary bg-[#f3f5fb]" : "border-line bg-white hover:bg-subtle"}`}>
                  <input type="radio" name="decision" checked={action === a} onChange={() => setAction(a)} className="mt-[3px] h-4 w-4 shrink-0 accent-[#172861]" />
                  <span className="flex flex-col">
                    <span className="text-sm leading-5 text-ink">{t(`decide.${a}`)}</span>
                    <span className="text-xs leading-4 text-muted">{t(`decide.${a}Hint`)}</span>
                  </span>
                </label>
              ))}
              {action === "reject" && (
                <Field label={t("reason")} htmlFor="entry-reason" hint={tried && !reason.trim() ? t("reasonMissing") : t("reasonHint")}>
                  <Textarea id="entry-reason" value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={tried && !reason.trim()} />
                </Field>
              )}
              <Button block icon={action === "approve" ? Check : Undo2} variant={action === "approve" ? "primary" : "danger"} disabled={busy} onClick={() => void decide()}>
                {action === "approve" ? t("decide.approve") : t("decide.reject")}
              </Button>
            </div>
          </Section>
          <Section title={te("liveTitle")}>
            <div className="flex flex-col gap-2">
              <Fact label={t("afterCap")} value={trace ? te(`trace.${trace.status}`, { level: formatDecimal(trace.finalLevel ?? null, locale) }) : "—"} />
              {dimTrace && <Fact label={t("dimensionMedian", { code: item.dimensionCode })} value={formatDecimal(dimTrace.level ?? null, locale)} />}
            </div>
          </Section>
          <Section title={te("history")}>
            {history.data?.revisions.length ? (
              <ol className="flex flex-col gap-3 text-sm">
                {[...history.data.revisions].reverse().map((r, i) => (
                  <li key={r.id} className="flex gap-3">
                    <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${i === 0 ? "bg-iqas-amber" : "bg-primary text-white"}`} aria-hidden>
                      {i === 0 ? <span className="h-1.5 w-1.5 rounded-full bg-iqas-deep" /> : <Check size={12} strokeWidth={3} />}
                    </span>
                    <span className="flex flex-col">
                      <span className="text-ink">{te("revision", { revision: r.revision })} · {r.enteredBy.name}</span>
                      <span className="text-xs text-muted">{formatDateTime(r.enteredAt, locale)}</span>
                    </span>
                  </li>
                ))}
                {history.data.reviews.map((rv) => (
                  <li key={`${rv.responseId}-${rv.at}`} className="border-l-2 border-primary pl-3 text-xs text-muted">
                    {te(`review.${rv.action}`, { revision: rv.revision, name: rv.reviewer.name })} {rv.reason && `· “${rv.reason}”`}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted">{te("noHistory")}</p>
            )}
          </Section>
        </div>
      </div>
    </div>
  );
}
