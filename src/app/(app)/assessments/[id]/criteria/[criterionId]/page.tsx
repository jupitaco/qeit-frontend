"use client";
import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, ArrowRight, Check, History, Plus, Send, Target, Trash2 } from "lucide-react";
import { Badge, Button, Checkbox, Fact, Field, Input, PageHeader, Section, Select, Switch, Textarea } from "@/components/ui";
import { ErrorBox, Notice } from "@/components/common";
import { EvidencePanel } from "@/components/evidence-panel";
import { call } from "@/lib/api";
import { criteriaOf, criterionName, useAssessment } from "@/lib/assessment-context";
import { formatDateTime, formatDecimal, mayHoldPersonalData } from "@/lib/format";
import { ratingSummary } from "@/lib/statement";
import { useCall } from "@/lib/use-api";
import { useSession } from "@/lib/session";
import type { Category, IndicatorView, MetricValue, ResponseView, Segment } from "@/lib/types";

type Cut = { cut: string; key: string; value: string };
type Metric = { indicatorId: string; value: string; unit: string; period: string; cuts: Cut[]; missing: Record<string, string> };
type SegmentRow = { cut: string; key: string; level: string; share: string; material: boolean; basis: string };
type Form = {
  way: "level" | "category";
  ratingLevel: number | null;
  category: Category | null;
  loopClosed: boolean;
  notAssessable: boolean;
  note: string;
  confidence: string;
  conclusion: string;
  metrics: Metric[];
  segments: SegmentRow[];
};

const metricsFrom = (indicators: IndicatorView[], values: MetricValue[]): Metric[] =>
  indicators.map((ind) => {
    const v = values.find((m) => m.indicatorId === ind.id);
    return {
      indicatorId: ind.id,
      value: v?.value ?? "",
      unit: v?.unit || ind.unit,
      period: v?.period ?? "",
      cuts: (v?.cuts ?? []).map((c) => ({ ...c })),
      missing: Object.fromEntries((v?.missingCuts ?? []).map((m) => [m.cut, m.reason])),
    };
  });

const fromResponse = (r: ResponseView | undefined, indicators: IndicatorView[]): Form => ({
  way: r?.qualitativeCategory ? "category" : "level",
  ratingLevel: r?.ratingLevel ?? null,
  category: r?.qualitativeCategory ?? null,
  loopClosed: r?.improvementLoopClosed ?? false,
  notAssessable: r?.notAssessable ?? false,
  note: r?.notAssessableNote ?? "",
  confidence: r?.confidenceGrade ?? "",
  conclusion: r?.conclusion ?? "",
  metrics: metricsFrom(indicators, r?.metricValues ?? []),
  segments: (r?.segments ?? []).map((s) => ({ cut: s.cut, key: s.key, level: String(s.level), share: s.share ?? "", material: s.material, basis: s.basis ?? "" })),
});

const DECIMAL = /^-?\d+(\.\d+)?$/;

export default function CriterionPage({ params }: { params: Promise<{ id: string; criterionId: string }> }) {
  const { criterionId } = use(params);
  const t = useTranslations("entry");
  const tc = useTranslations("classes");
  const ts = useTranslations("statement");
  const tApp = useTranslations("app");
  const tStatus = useTranslations("status");
  const locale = useLocale();
  const { me } = useSession();
  const { assessment, library, responses, evidence, result: score, can, reload } = useAssessment();
  const all = useMemo(() => criteriaOf(library), [library]);
  const index = all.findIndex((x) => x.criterion.id === criterionId);
  const hit = all[index];
  const response = responses.find((r) => r.criterionId === criterionId);
  const history = useCall("getResponseHistory", hit ? { params: { id: assessment.id, criterionId } } : null);
  const [form, setForm] = useState<Form>(() => fromResponse(response, hit?.criterion.indicators ?? []));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [conflict, setConflict] = useState<ResponseView | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  // Take the stored answer when another revision arrives, unless the person has started changing it. Keyed on the
  // revision, not on object identity, so a reload (after adding evidence, say) never overwrites what is being typed.
  const storedKey = `${criterionId}:${response?.id ?? "none"}:${response?.revision ?? 0}`;
  const [loadedKey, setLoadedKey] = useState(storedKey);
  if (storedKey !== loadedKey && !dirty && hit) {
    setLoadedKey(storedKey);
    setForm(fromResponse(response, hit.criterion.indicators));
  }
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  if (!hit) return <ErrorBox error={tApp("notFound")} />;
  const { criterion, dimension } = hit;
  const trace = score?.criteria[criterionId];
  const membership = me?.memberships.find((m) => m.assessmentId === assessment.id && m.role === "criterion_owner");
  const focus = assessment.interimFocus;
  const outsideFocus = Boolean(focus && !focus.criterionIds.includes(criterionId));
  const status = response?.status ?? "unanswered";
  const writableStatus = assessment.status === "in_progress" || (assessment.status === "in_review" && status === "rejected");
  const readOnlyReason = !writableStatus
    ? t("reasonStatus")
    : !can("response.write")
      ? t("reasonRole")
      : membership?.dimensionCodes && !membership.dimensionCodes.includes(dimension.code)
        ? t("reasonAssigned")
        : assessment.permissionRequired && !assessment.permission
          ? t("reasonPermission")
          : outsideFocus
            ? t("reasonFocus")
            : null;
  const editable = readOnlyReason === null;
  const disabled = !editable || busy;
  const prev = all[index - 1]?.criterion;
  const next = all[index + 1]?.criterion;
  const update = (patch: Partial<Form>) => {
    setForm((f) => ({ ...f, ...patch }));
    setDirty(true);
  };
  const setMetric = (i: number, patch: Partial<Metric>) => update({ metrics: form.metrics.map((m, j) => (j === i ? { ...m, ...patch } : m)) });
  const setSegment = (i: number, patch: Partial<SegmentRow>) => update({ segments: form.segments.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const categoryLabel = (key: string) => library.qualitativeCategories.find((c) => c.key === key)?.label ?? key;
  const cutsOffered = [...new Set(criterion.indicators.flatMap((i) => i.requiredCuts))];
  const segmentProblems = form.segments.map((s) => (!s.cut || !s.key || !s.level ? "incomplete" : s.material && !s.basis.trim() ? "basis" : s.share && !DECIMAL.test(s.share) ? "share" : null));
  const metricProblems = form.metrics.map((m) => (m.value && !DECIMAL.test(m.value.replace(",", ".")) ? "number" : null));
  const invalid = segmentProblems.some(Boolean) || metricProblems.some(Boolean) || (form.notAssessable && !form.note.trim());
  const personal = mayHoldPersonalData(form.note, form.conclusion, ...form.segments.map((s) => s.basis));

  const body = () => ({
    criterionId,
    expectedRevision: response?.revision ?? 0,
    ratingLevel: form.notAssessable || form.way !== "level" ? null : form.ratingLevel,
    qualitativeCategory: form.notAssessable || form.way !== "category" ? null : form.category,
    improvementLoopClosed: !form.notAssessable && form.way === "category" && form.category === "observed" && form.loopClosed,
    notAssessable: form.notAssessable,
    notAssessableNote: form.notAssessable ? form.note.trim() : null,
    confidenceGrade: (form.confidence || null) as "A" | "B" | "C" | "D" | null,
    conclusion: form.conclusion.trim() || null,
    metricValues: form.metrics
      .filter((m) => m.value.trim() !== "")
      .map((m) => {
        const ind = criterion.indicators.find((i) => i.id === m.indicatorId)!;
        const cuts = m.cuts.filter((c) => c.cut && c.key && DECIMAL.test(c.value.replace(",", "."))).map((c) => ({ ...c, value: c.value.replace(",", ".") }));
        // A required cut with no value is recorded as Not available (NA) unless a reason is typed (log #13).
        const missingCuts = ind.requiredCuts.filter((cut) => !cuts.some((c) => c.cut === cut)).map((cut) => ({ cut, reason: m.missing[cut]?.trim() || "NA" }));
        return { indicatorId: m.indicatorId, value: m.value.replace(",", "."), unit: m.unit, period: m.period || null, cuts, missingCuts };
      }),
    segments: form.segments.map((s) => ({ cut: s.cut, key: s.key, level: Number(s.level), share: s.share || null, material: s.material, basis: s.basis.trim() || null })) as Segment[],
    evidenceIds: evidence.filter((e) => e.criterionId === criterionId && e.status === "active").map((e) => e.id),
    clientSavedAt: new Date().toISOString(),
  });
  const save = async (thenSubmit: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const result = await call("saveResponses", { params: { id: assessment.id }, body: { items: [body()] } });
      const item = result.items[0]!;
      if (item.outcome === "conflict") {
        setConflict(item.response);
        return;
      }
      setConflict(null);
      setDirty(false);
      setSavedAt(new Date().toISOString());
      if (thenSubmit) await call("submitResponses", { params: { id: assessment.id }, body: { criterionIds: [criterionId] } });
      await Promise.all([reload(), history.reload()]);
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  const addToFocus = async () => {
    setBusy(true);
    try {
      await call("addInterimFocus", { params: { id: assessment.id }, body: { add: [criterionId] } });
      await reload();
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };

  const mine = Boolean(membership && (!membership.dimensionCodes || membership.dimensionCodes.includes(dimension.code)));
  const categoryValue = form.way === "category" ? (form.category ?? "") : "";
  const chosenCategory = library.qualitativeCategories.find((c) => c.key === categoryValue);
  const canSubmit = editable && !busy && !invalid && (dirty || status === "draft" || status === "rejected");
  const description = [
    response?.findingCode ?? null,
    mine ? t("assignedToYou") : null,
    response ? t("revisionStatus", { revision: response.revision, status: tStatus(status).toLowerCase() }) : tStatus("unanswered"),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={`${criterion.id} · ${criterionName(criterion)}`}
        description={description}
        actions={
          <>
            <a href="#history" className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[var(--radius-control)] border border-line-strong bg-white px-4 text-sm text-ink shadow-[var(--shadow-press)] hover:bg-subtle">
              <History size={16} aria-hidden /> {t("history")}
            </a>
            {editable && (
              <Button icon={Send} disabled={!canSubmit} onClick={() => void save(true)}>
                {t("submit")}
              </Button>
            )}
          </>
        }
      />

      {readOnlyReason && (
        <Notice action={outsideFocus && can("assessment.configure") && writableStatus ? <Button size="sm" variant="secondary" icon={Target} disabled={busy} onClick={() => void addToFocus()}>{t("addToFocus")}</Button> : undefined}>
          {t("readOnly", { reason: readOnlyReason })}
        </Notice>
      )}
      {focus?.reasons[criterionId] && <Notice>{t(`focusReason.${focus.reasons[criterionId]}`)}</Notice>}
      {response?.lastReview?.action === "reject" && (
        <Notice tone="warn" title={t("returnedTitle", { name: response.lastReview.reviewer.name })}>
          {response.lastReview.reason ?? "—"}
        </Notice>
      )}
      {editable && status === "approved" && <Notice tone="warn">{t("approvedEdit")}</Notice>}
      {conflict && (
        <Notice
          tone="warn"
          title={t("conflictTitle")}
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setForm(fromResponse(conflict, criterion.indicators));
                setDirty(false);
                setConflict(null);
                void reload();
              }}
            >
              {t("conflictLoad")}
            </Button>
          }
        >
          {t("conflict", { name: conflict.enteredBy.name, revision: conflict.revision })}
        </Notice>
      )}
      <ErrorBox error={error} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Section variant="form" title={t("rating")} description={t("ratingIntro")}>
            <div className="flex flex-col gap-3">
              {form.notAssessable ? (
                <Field label={t("notAssessableNote")} htmlFor="note" hint={t("notAssessableHint")}>
                  <Textarea id="note" disabled={disabled} value={form.note} onChange={(e) => update({ note: e.target.value })} />
                </Field>
              ) : (
                <fieldset className="flex flex-col gap-1.5">
                  <legend className="sr-only">{t("rubric")}</legend>
                  {([1, 2, 3, 4, 5] as const).map((level) => {
                    const chosen = form.way === "level" && form.ratingLevel === level;
                    return (
                      <label key={level} className={`flex cursor-pointer items-start gap-2.5 rounded-[var(--radius-control)] border px-3 py-2 ${chosen ? "border-primary bg-[#f3f5fb]" : "border-line bg-white hover:bg-subtle"}`}>
                        <input type="radio" name="level" disabled={disabled} checked={chosen} onChange={() => update({ way: "level", ratingLevel: level })} className="mt-[3px] h-4 w-4 shrink-0 accent-[#172861]" />
                        <span className="flex min-w-0 flex-col">
                          <span className="text-sm leading-5 text-ink">{level} · {library.levels.find((l) => l.level === level)?.label}</span>
                          <span className="text-xs leading-5 text-muted">{criterion.rubric[String(level) as "1"]}</span>
                        </span>
                      </label>
                    );
                  })}
                  {criterion.minimumLevel && <p className="text-xs text-muted">{t("minimumLevel", { level: criterion.minimumLevel })}</p>}
                </fieldset>
              )}
              <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                {!form.notAssessable ? (
                  <Field label={t("orCategory")} htmlFor="category" hint={chosenCategory ? (t.has(`categoryHint.${chosenCategory.key}`) ? t(`categoryHint.${chosenCategory.key}`) : undefined) : library.qualitativeCategories.map((c) => c.label).join(", ")}>
                    <Select id="category" disabled={disabled} value={categoryValue} onChange={(e) => (e.target.value ? update({ way: "category", category: e.target.value as Category }) : update({ way: "level" }))}>
                      <option value="">{t("noCategory")}</option>
                      {library.qualitativeCategories.map((c) => (
                        <option key={c.key} value={c.key}>{c.label}</option>
                      ))}
                    </Select>
                  </Field>
                ) : (
                  <span />
                )}
                <div className="pb-1">
                  <Switch checked={form.notAssessable} onChange={(v) => update({ notAssessable: v })} label={t("notAssessableSwitch")} />
                </div>
              </div>
              {!form.notAssessable && categoryValue === "observed" && (
                <div>
                  <Checkbox checked={form.loopClosed} onChange={(v) => update({ loopClosed: v })}>{t("loopClosed")}</Checkbox>
                  <p className="mt-1 text-xs text-muted">{t("loopClosedHint")}</p>
                </div>
              )}
            </div>
          </Section>

        {criterion.indicators.length > 0 && !form.notAssessable && (
          <Section variant="form" title={t("indicators")} description={t("indicatorsIntro")}>
            <div className="flex flex-col gap-5">
              {criterion.indicators.map((ind, i) => {
                const m = form.metrics[i]!;
                return (
                  <div key={ind.id} className="flex flex-col gap-3 rounded-lg border border-line p-3">
                    <div>
                      <p className="text-sm font-medium">{ind.id} · {ind.name}</p>
                      <p className="text-xs text-muted">
                        {t(`direction.${ind.direction}`)} · {t(`calibration.${ind.calibrationStatus}`)}
                        {ind.thresholds && ` · ${ind.thresholds.map((th) => `${th.level}: ${ind.direction === "higher_is_better" ? "≥" : "≤"} ${th.min ?? th.max}`).join(", ")}`}
                      </p>
                      {ind.referenceMetric && <p className="mt-1 text-xs text-muted">{t("reference", { text: ind.referenceMetric })}</p>}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Field label={t("value")} htmlFor={`v-${ind.id}`} hint={metricProblems[i] ? t("notNumber") : undefined}>
                        <Input id={`v-${ind.id}`} inputMode="decimal" disabled={disabled} prefix={undefined} value={m.value} onChange={(e) => setMetric(i, { value: e.target.value })} />
                      </Field>
                      <Field label={t("unit")} htmlFor={`u-${ind.id}`}>
                        <Input id={`u-${ind.id}`} value={m.unit} readOnly />
                      </Field>
                      <Field label={t("period")} htmlFor={`p-${ind.id}`}>
                        <Input id={`p-${ind.id}`} disabled={disabled} placeholder="2026-Q4" value={m.period} onChange={(e) => setMetric(i, { period: e.target.value })} />
                      </Field>
                    </div>
                    {ind.requiredCuts.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <p className="text-sm font-medium">{t("cuts")}</p>
                        <p className="text-xs text-muted">{t("cutsHint")}</p>
                        {ind.requiredCuts.map((cut) => {
                          const rows = m.cuts.map((c, j) => ({ c, j })).filter(({ c }) => c.cut === cut);
                          return (
                            <div key={cut} className="rounded-lg bg-subtle p-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm">{t.has(`cutNames.${cut}`) ? t(`cutNames.${cut}`) : cut}</span>
                                {rows.length === 0 && <Badge tone="neutral">{t("na")}</Badge>}
                              </div>
                              {rows.map(({ c, j }) => (
                                <div key={j} className="mt-2 grid grid-cols-[1fr_120px_auto] gap-2">
                                  <Input compact aria-label={t("cutKey")} placeholder={t("cutKey")} disabled={disabled} value={c.key} onChange={(e) => setMetric(i, { cuts: m.cuts.map((x, k) => (k === j ? { ...x, key: e.target.value } : x)) })} />
                                  <Input compact aria-label={t("value")} inputMode="decimal" disabled={disabled} value={c.value} onChange={(e) => setMetric(i, { cuts: m.cuts.map((x, k) => (k === j ? { ...x, value: e.target.value } : x)) })} />
                                  <Button size="sm" variant="ghost" icon={Trash2} disabled={disabled} aria-label={tApp("remove")} onClick={() => setMetric(i, { cuts: m.cuts.filter((_, k) => k !== j) })} />
                                </div>
                              ))}
                              {!disabled && (
                                <Button size="sm" variant="ghost" icon={Plus} className="mt-1" onClick={() => setMetric(i, { cuts: [...m.cuts, { cut, key: "", value: "" }] })}>
                                  {t("addCut")}
                                </Button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Section>
        )}

        {!form.notAssessable && (
          <Section variant="form" title={t("segments")} description={t("segmentsIntro")}>
            <div className="flex flex-col gap-3">
              {form.segments.map((s, i) => (
                <div key={i} className="flex flex-col gap-2 rounded-lg border border-line p-3">
                  <div className="grid gap-2 sm:grid-cols-[1fr_1fr_90px_90px_auto]">
                    <Select compact aria-label={t("segmentCut")} disabled={disabled} value={s.cut} onChange={(e) => setSegment(i, { cut: e.target.value })}>
                      <option value="">{t("segmentCut")}</option>
                      {[...new Set([...cutsOffered, "channel", "region", "participant_type", "value_tier", s.cut].filter(Boolean))].map((c) => (
                        <option key={c} value={c}>{t.has(`cutNames.${c}`) ? t(`cutNames.${c}`) : c}</option>
                      ))}
                    </Select>
                    <Input compact aria-label={t("segmentKey")} placeholder={t("segmentKey")} disabled={disabled} value={s.key} onChange={(e) => setSegment(i, { key: e.target.value })} />
                    <Select compact aria-label={t("segmentLevel")} disabled={disabled} value={s.level} onChange={(e) => setSegment(i, { level: e.target.value })}>
                      <option value="">{t("segmentLevel")}</option>
                      {[1, 2, 3, 4, 5].map((l) => <option key={l} value={l}>{l}</option>)}
                    </Select>
                    <Input compact aria-label={t("segmentShare")} placeholder={t("segmentShare")} inputMode="decimal" disabled={disabled} value={s.share} onChange={(e) => setSegment(i, { share: e.target.value })} />
                    <Button size="sm" variant="ghost" icon={Trash2} disabled={disabled} aria-label={tApp("remove")} onClick={() => update({ segments: form.segments.filter((_, j) => j !== i) })} />
                  </div>
                  <Checkbox checked={s.material} onChange={(v) => setSegment(i, { material: v })}>{t("material")}</Checkbox>
                  {s.material && (
                    <Field label={t("basis")} htmlFor={`basis-${i}`} hint={t("basisHint")}>
                      <Input id={`basis-${i}`} compact disabled={disabled} value={s.basis} onChange={(e) => setSegment(i, { basis: e.target.value })} />
                    </Field>
                  )}
                  {segmentProblems[i] && <p className="text-xs text-danger">{t(`segmentProblem.${segmentProblems[i]}`)}</p>}
                </div>
              ))}
              {!disabled && (
                <div>
                  <Button size="sm" variant="secondary" icon={Plus} onClick={() => update({ segments: [...form.segments, { cut: cutsOffered[0] ?? "", key: "", level: "", share: "", material: false, basis: "" }] })}>
                    {t("addSegment")}
                  </Button>
                </div>
              )}
            </div>
          </Section>
        )}

        <Section variant="form" title={t("confidenceTitle")}>
          <div className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-sm font-medium text-ink">{t("confidence")}</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(["A", "B", "C", "D"] as const).map((g) => (
                  <label key={g} className={`flex cursor-pointer items-start gap-2.5 rounded-[var(--radius-control)] border px-3 py-2 ${form.confidence === g ? "border-primary bg-[#f3f5fb]" : "border-line bg-white hover:bg-subtle"}`}>
                    <input type="radio" name="confidence" value={g} disabled={disabled} checked={form.confidence === g} onChange={() => update({ confidence: g })} className="mt-[3px] h-4 w-4 shrink-0 accent-[#172861]" />
                    <span className="flex flex-col">
                      <span className="text-sm leading-5 text-ink">{g}</span>
                      <span className="text-xs leading-4 text-muted">{t(`gradeWords.${g}`)}</span>
                    </span>
                  </label>
                ))}
              </div>
              <p className="text-xs leading-4 text-muted">{t("confidenceHint")}</p>
            </fieldset>
            <Field label={t("conclusion")} htmlFor="conclusion" hint={t("conclusionHint")}>
              <Textarea id="conclusion" disabled={disabled} value={form.conclusion} onChange={(e) => update({ conclusion: e.target.value })} />
            </Field>
            {personal && <p className="text-xs text-[#7a4f08]">{t("personalWarning")}</p>}
          </div>
        </Section>

        <EvidencePanel assessmentId={assessment.id} criterionId={criterionId} evidence={evidence} canWrite={editable || (can("evidence.upload") && writableStatus)} onChange={reload} />

        <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-2 rounded-[var(--radius-control)] border border-line bg-white px-4 py-3 shadow-[0_-4px_16px_rgba(20,28,56,0.04)]">
          <span className="mr-auto flex min-w-0 items-center gap-2 text-xs text-muted">
            {prev && (
              <Link href={`/assessments/${assessment.id}/criteria/${prev.id}`} aria-label={t("previousCriterion", { id: prev.id })} className="grid h-7 w-7 place-items-center rounded-md border border-line hover:bg-subtle">
                <ArrowLeft size={14} aria-hidden />
              </Link>
            )}
            {next && (
              <Link href={`/assessments/${assessment.id}/criteria/${next.id}`} aria-label={t("nextCriterion", { id: next.id })} className="grid h-7 w-7 place-items-center rounded-md border border-line hover:bg-subtle">
                <ArrowRight size={14} aria-hidden />
              </Link>
            )}
            <span className="truncate">
              {dirty ? t("unsaved") : savedAt ? t("savedAt", { at: formatDateTime(savedAt, locale) }) : response ? t("revisionStatus", { revision: response.revision, status: tStatus(status).toLowerCase() }) : ""}
            </span>
          </span>
          {editable && (
            <>
              <Button variant="secondary" disabled={busy || invalid || !dirty} onClick={() => void save(false)}>{busy ? tApp("saving") : t("saveDraft")}</Button>
              <Button icon={Send} disabled={!canSubmit} onClick={() => void save(true)}>{t("saveSubmit")}</Button>
            </>
          )}
        </div>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <Section title={t("asks")}>
            <div className="flex flex-col gap-3 text-sm leading-6">
              <p className="text-ink">{criterion.text}</p>
              {dimension.assessmentQuestion && <p className="text-muted">{dimension.assessmentQuestion}</p>}
              {criterion.requirementSteps.length > 0 && (
                <div>
                  <p className="font-medium text-ink">{t("steps")}</p>
                  <ol className="flex flex-col gap-0.5 text-xs leading-5 text-muted">
                    {criterion.requirementSteps.map((step) => <li key={step.index}>{step.index} {step.text}</li>)}
                  </ol>
                </div>
              )}
              {criterion.evidencePrompt && <Guide title={t("evidencePrompt")} text={criterion.evidencePrompt} />}
              {criterion.evidenceExamples.length > 0 && (
                <div>
                  <p className="font-medium text-ink">{t("examples")}</p>
                  <ul className="list-disc pl-5 text-xs leading-5 text-muted">
                    {criterion.evidenceExamples.map((ex) => (
                      <li key={ex.text}>{ex.text} ({tc(ex.evidenceClass)})</li>
                    ))}
                  </ul>
                </div>
              )}
              {criterion.principleStatement && <Guide title={t("principleStatement")} text={criterion.principleStatement} />}
              {criterion.bestPractices && <Guide title={t("bestPractices")} text={criterion.bestPractices} />}
              {criterion.recommendedStandards && <Guide title={t("standards")} text={criterion.recommendedStandards} />}
              {criterion.missingGuidance.length > 0 && <Notice>{t("guidancePending")}</Notice>}
              {(dimension.principleLabels.length > 0 || criterion.frameworkMappings.length > 0) && (
                <p className="text-xs text-muted">
                  {[t("dimension", { code: dimension.code }) + ` · ${dimension.name}`, ...dimension.principleLabels, ...criterion.frameworkMappings].join(" · ")}
                </p>
              )}
            </div>
          </Section>

          <Section title={t("liveTitle")} description={t("liveIntro")}>
            {trace ? (
              <div className="flex flex-col gap-2">
                <Fact label={t("yourLevel")} value={t(`trace.${trace.status}`, { level: formatDecimal(trace.finalLevel ?? null, locale) })} />
                {trace.qualLevel && <Fact label={t("qualLevel")} value={formatDecimal(trace.qualLevel, locale)} />}
                {trace.quantLevel && <Fact label={t("quantLevel")} value={formatDecimal(trace.quantLevel, locale)} />}
                {trace.cap && <Fact label={t("cap")} value={`${trace.cap.evidenceClass === "none" ? t("noEvidence") : tc(trace.cap.evidenceClass)} → ${t("levelN", { level: trace.cap.level })}`} />}
                {trace.finalLevel && <Fact label={t("finalLevel")} value={<span className="font-mono">{formatDecimal(trace.finalLevel, locale)}</span>} />}
                {trace.evidenceProvided !== undefined && <Fact label={t("evidenceProvided")} value={trace.evidenceProvided ? tApp("yes") : tApp("no")} />}
                {score?.dimensions[dimension.code] && <Fact label={t("dimension", { code: dimension.code })} value={ratingSummary(ts, locale, score.dimensions[dimension.code]!, "dimension")} />}
                {trace.notes.length > 0 && (
                  <ul className="list-disc pl-4 text-xs leading-5 text-muted">
                    {trace.notes.map((n, i) => (
                      <li key={i}>{t.has(`notes.${n.code}`) ? t(`notes.${n.code}`, { detail: n.detail ?? "" }) : n.code}</li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted">{t("noScore")}</p>
            )}
          </Section>

          <section id="history" className="scroll-mt-24">
            <Section title={t("history")}>
              {history.data?.revisions.length ? (
                <ol className="flex flex-col gap-3 text-sm">
                  {[...history.data.revisions].reverse().map((r, i) => (
                    <li key={r.id} className="flex gap-3">
                      <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${i === 0 ? "bg-iqas-amber" : "bg-primary text-white"}`} aria-hidden>
                        {i === 0 ? <span className="h-1.5 w-1.5 rounded-full bg-iqas-deep" /> : <Check size={12} strokeWidth={3} />}
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="text-ink">{t("revision", { revision: r.revision })} · {r.enteredBy.name}</span>
                        <span className="text-xs text-muted">
                          {formatDateTime(r.enteredAt, locale)} · {r.ratingLevel ? t("levelN", { level: r.ratingLevel }) : r.qualitativeCategory ? categoryLabel(r.qualitativeCategory) : r.notAssessable ? t("notAssessable") : "—"} · {tStatus(r.status).toLowerCase()} · {t(`source.${r.source}`)}
                        </span>
                      </span>
                    </li>
                  ))}
                  {history.data.reviews.map((rv) => (
                    <li key={`${rv.responseId}-${rv.at}`} className="border-l-2 border-primary pl-3 text-xs text-muted">
                      {t(`review.${rv.action}`, { revision: rv.revision, name: rv.reviewer.name })} {rv.reason && `· ${rv.reason}`}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted">{t("noHistory")}</p>
              )}
            </Section>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Guide({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <p className="font-medium text-ink">{title}</p>
      <p className="whitespace-pre-line text-xs leading-5 text-muted">{text}</p>
    </div>
  );
}
