"use client";
import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, History, Plus, Save, Trash2, Undo2 } from "lucide-react";
import { Badge, Button, Checkbox, Field, Input, Section, Select, Textarea } from "@/components/ui";
import { ErrorBox, Loading, Notice, StatusBadge } from "@/components/common";
import { EvidencePanel } from "@/components/evidence-panel";
import { api, ApiError, CEILING, EVIDENCE_CLASSES, type Entry, type EvidenceClass, type Finding, type Segment, type Step } from "@/lib/api";
import { askedCriteria, useAssessment } from "@/lib/assessment-context";
import { formatDateTime, formatScore, mayHoldPersonalData, measureLevel, ruleLevel } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/session";

type Form = {
  steps: Step[]; measured: string; evidenceClass: EvidenceClass; notAssessable: boolean; gapNote: string; category: string;
  segments: Segment[]; findings: Finding[]; comment: string;
};
const EMPTY_STEPS: Step[] = [null, null, null, null];
const fromEntry = (e: Entry | undefined): Form => ({
  steps: e?.steps ?? EMPTY_STEPS,
  measured: e?.measured === null || e?.measured === undefined ? "" : String(e.measured),
  evidenceClass: e?.evidenceClass ?? "self-declared",
  notAssessable: e?.notAssessable ?? false,
  gapNote: e?.gapNote ?? "",
  category: e?.category ?? "",
  segments: e?.segments ?? [],
  findings: e?.findings ?? [],
  comment: e?.comment ?? "",
});

type Settings = Record<string, unknown> & { "scoring.categories": { key: string; name: string; level: number }[] };
type HistoryRow = { id: string; at: string; action: string; actor: string | null };

export default function CriterionPage({ params }: { params: Promise<{ id: string; criterionId: string }> }) {
  const { criterionId } = use(params);
  const t = useTranslations("entry");
  const tc = useTranslations("classes");
  const tl = useTranslations("levels");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const router = useRouter();
  const { user, can } = useSession();
  const { assessment, library, myDimensions, reload: reloadAssessment } = useAssessment();
  const entries = useApi<{ entries: Entry[] }>(`/assessments/${assessment.id}/entries`);
  const settings = useApi<{ settings: Settings }>("/settings");
  const history = useApi<{ history: HistoryRow[] }>(`/assessments/${assessment.id}/entries/${criterionId}/history`);
  const entry = entries.data?.entries.find((e) => e.criterionId === criterionId);
  const [form, setForm] = useState<Form>(fromEntry(undefined));
  const [version, setVersion] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [conflict, setConflict] = useState<{ current: Entry | null; name: string | null } | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  // Take the stored answer when it loads, unless the person has started changing it.
  useEffect(() => {
    if (!entries.data || dirty) return;
    setForm(fromEntry(entry));
    setVersion(entry?.version ?? 0);
  }, [entries.data, entry, dirty]);
  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const asked = useMemo(() => (library ? askedCriteria(library, assessment.cycleType) : []), [library, assessment.cycleType]);
  if (!library || (entries.loading && !entries.data) || !settings.data) return <Loading />;
  const index = asked.findIndex((c) => c.id === criterionId);
  const criterion = asked[index];
  if (!criterion) return <ErrorBox error={tApp("notFound")} />;
  const dimension = criterion.dimension;
  const s = settings.data.settings;
  const categories = s["scoring.categories"];
  const marketReports = (s["evidence.marketReports"] as string[] | undefined) ?? [];
  const mine = myDimensions ?? null;
  const readOnlyReason =
    assessment.status !== "in-progress" ? t("reasonClosed")
    : !can("entries.write") ? t("reasonRole")
    : user?.role === "owner" && mine && !mine.includes(dimension.code) ? t("reasonAssigned")
    : assessment.permissionRequired && !assessment.permissionRef ? t("reasonPermission")
    : null;
  const editable = readOnlyReason === null;
  const navigable = user?.role === "owner" && mine ? asked.filter((c) => mine.includes(c.dimension.code)) : asked;
  const navIndex = navigable.findIndex((c) => c.id === criterionId);
  const prev = navigable[navIndex - 1];
  const next = navigable[navIndex + 1];

  const update = (patch: Partial<Form>) => {
    setForm((f) => ({ ...f, ...patch }));
    setDirty(true);
  };
  const setStep = (i: number, value: Step) => {
    const steps = [...form.steps];
    steps[i] = value;
    // A step not in place ends the answer: later steps no longer apply.
    if (value && !value.inPlace) for (let j = i + 1; j < 4; j += 1) steps[j] = null;
    update({ steps });
  };

  const category = categories.find((c) => c.key === form.category) ?? null;
  const measured = form.measured.trim() === "" ? null : Number(form.measured);
  const answerLevel = category ? category.level : ruleLevel(form.steps);
  const metricLevel = criterion.metric ? measureLevel(criterion.measure, measured) : null;
  const combined = answerLevel === null ? null : metricLevel === null ? answerLevel : (answerLevel + metricLevel) / 2;
  const ceiling = CEILING[form.evidenceClass];
  const score = combined === null || form.notAssessable ? null : Math.min(combined, ceiling);
  const personal = mayHoldPersonalData(form.gapNote, form.comment, ...form.steps.map((st) => st?.evidence));

  const save = async (complete: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const body = {
        version,
        steps: form.notAssessable || form.category ? null : form.steps,
        measured: criterion.metric && !form.notAssessable ? measured : null,
        evidenceClass: form.evidenceClass,
        notAssessable: form.notAssessable,
        gapNote: form.gapNote,
        category: form.notAssessable ? null : form.category || null,
        segments: form.segments.filter((sg) => sg.name.trim()),
        findings: form.findings.filter((f) => f.statement),
        comment: form.comment,
        complete,
      };
      const { entry: saved } = await api<{ entry: Entry }>(`/assessments/${assessment.id}/entries/${criterionId}`, { method: "PUT", body });
      setVersion(saved.version);
      setDirty(false);
      setConflict(null);
      setSavedAt(new Date().toISOString());
      await Promise.all([entries.reload(), history.reload(), reloadAssessment()]);
      if (complete && next) router.push(`/assessments/${assessment.id}/criteria/${next.id}`);
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 409 && err.code === "conflict") {
        const detail = err.detail as { current: Entry | null; updatedByName: string | null };
        setConflict({ current: detail.current, name: detail.updatedByName });
      } else setError(err);
    } finally {
      setBusy(false);
    }
  };
  const review = async (decision: "approve" | "reject") => {
    setBusy(true);
    setError(null);
    try {
      await api(`/assessments/${assessment.id}/review`, { body: { criterionIds: [criterionId], decision, reason: decision === "reject" ? reason : undefined } });
      setReason("");
      await Promise.all([entries.reload(), history.reload(), reloadAssessment()]);
    } catch (e) {
      setError(e as ApiError);
    } finally {
      setBusy(false);
    }
  };
  const setConfidence = async (grade: string) => {
    try {
      await api(`/assessments/${assessment.id}/entries/${criterionId}/confidence`, { method: "PUT", body: { grade: grade || null } });
      await Promise.all([entries.reload(), history.reload()]);
    } catch (e) {
      setError(e as ApiError);
    }
  };
  const fieldsDisabled = !editable || busy;
  const finding = (statement: string) => form.findings.find((f) => f.statement === statement);
  const setFinding = (statement: string, patch: Partial<Finding> | null) => {
    const rest = form.findings.filter((f) => f.statement !== statement);
    update({ findings: patch === null ? rest : [...rest, { statement, status: "met", note: "", ...finding(statement), ...patch }] });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex items-center justify-between gap-2">
          <Link href={`/assessments/${assessment.id}`} className="flex items-center gap-1 text-sm text-primary hover:underline">
            <ArrowLeft size={14} aria-hidden /> {tApp("back")}
          </Link>
          <div className="flex gap-2">
            {prev && <Link href={`/assessments/${assessment.id}/criteria/${prev.id}`}><Button size="sm" variant="secondary" icon={ArrowLeft}>{prev.id}</Button></Link>}
            {next && <Link href={`/assessments/${assessment.id}/criteria/${next.id}`}><Button size="sm" variant="secondary" iconRight={ArrowRight}>{next.id}</Button></Link>}
          </div>
        </div>

        <header className="rounded-[var(--radius-control)] border border-line bg-white p-4">
          <p className="text-xs text-muted">
            {t("dimension", { code: dimension.code })} · {dimension.name} · {t("principle", { principle: dimension.principle })}
          </p>
          <h2 className="mt-1 flex flex-wrap items-center gap-2 text-xl">
            <span className="text-muted">{criterion.id}</span> {criterion.title} <StatusBadge status={entry?.status ?? "unanswered"} />
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">{dimension.question}</p>
          {dimension.definition && (
            <p className="mt-2 text-sm leading-6">
              <span className="font-medium">{t("definition")}: </span>
              {dimension.definition}
            </p>
          )}
          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <p className="font-medium">{t("whatCounts")}</p>
              <p className="leading-6 text-muted">{criterion.prompt}</p>
            </div>
            {criterion.examples.length > 0 && (
              <div>
                <p className="font-medium">{t("examples")}</p>
                <ul className="list-disc pl-5 leading-6 text-muted">
                  {criterion.examples.map((ex) => <li key={ex}>{ex}</li>)}
                </ul>
              </div>
            )}
          </div>
          {dimension.oversight.length > 0 && <p className="mt-3 text-xs text-muted">{t("oversight")}: {dimension.oversight.join(" · ")}</p>}
          {marketReports.length > 0 && (
            <div className="mt-3 text-xs text-muted">
              <p>{t("marketReports")}:</p>
              <ul className="list-disc pl-5">
                {marketReports.map((r) => <li key={r}>{r}</li>)}
              </ul>
            </div>
          )}
        </header>

        {readOnlyReason && <Notice>{t("readOnly", { reason: readOnlyReason })}</Notice>}
        {editable && entry?.status === "approved" && <Notice tone="warn">{t("approvedEdit")}</Notice>}
        {conflict && (
          <Notice
            tone="warn"
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setForm(fromEntry(conflict.current ?? undefined));
                  setVersion(conflict.current?.version ?? 0);
                  setDirty(false);
                  setConflict(null);
                  void entries.reload();
                }}
              >
                {t("conflictLoad")}
              </Button>
            }
          >
            {t("conflict", { name: conflict.name ?? "—" })}
          </Notice>
        )}
        <ErrorBox error={error} />

        <Section>
          <div className="flex flex-col gap-5">
            <Checkbox checked={form.notAssessable} onChange={(v) => editable && update({ notAssessable: v })}>{t("notAssessable")}</Checkbox>
            {form.notAssessable ? (
              <Field label={t("gapNote")} htmlFor="gapNote">
                <Textarea id="gapNote" disabled={fieldsDisabled} value={form.gapNote} onChange={(e) => update({ gapNote: e.target.value })} />
              </Field>
            ) : (
              <>
                <Field label={t("category")} htmlFor="category" hint={t("categoryHint", { level: categories[0]?.level ?? 1 })}>
                  <Select id="category" disabled={fieldsDisabled} value={form.category} onChange={(e) => update({ category: e.target.value })}>
                    <option value="">{t("noCategory")}</option>
                    {categories.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
                  </Select>
                </Field>
                {!form.category && (
                  <fieldset className="flex flex-col gap-3">
                    <legend className="text-base font-medium">{t("steps")}</legend>
                    <p className="text-sm text-muted">{t("stepsIntro")}</p>
                    {criterion.steps.map((text, i) => {
                      const reachable = form.steps.slice(0, i).every((st) => st?.inPlace && st.evidence.trim());
                      if (!reachable) return null;
                      const value = form.steps[i];
                      return (
                        <div key={i} className="rounded-lg border border-line p-3">
                          <p className="text-xs font-medium text-muted">{t("stepFor", { level: i + 2 })} · {tl(String(i + 2))}</p>
                          <p className="mt-1 text-sm leading-6">{text}</p>
                          <div className="mt-2 flex items-center gap-4 text-sm" role="radiogroup" aria-label={`${t("inPlace")} ${t("stepFor", { level: i + 2 })}`}>
                            <span className="text-muted">{t("inPlace")}</span>
                            {[true, false].map((v) => (
                              <label key={String(v)} className="flex items-center gap-1.5">
                                <input type="radio" name={`step-${i}`} disabled={fieldsDisabled} checked={value?.inPlace === v} onChange={() => setStep(i, { inPlace: v, evidence: value?.evidence ?? "" })} className="accent-[#172861]" />
                                {v ? tApp("yes") : tApp("no")}
                              </label>
                            ))}
                          </div>
                          {value?.inPlace && (
                            <Field label={t("evidenceFor")} htmlFor={`step-evidence-${i}`} className="mt-2">
                              <Input id={`step-evidence-${i}`} compact disabled={fieldsDisabled} placeholder={t("evidencePlaceholder")} value={value.evidence} onChange={(e) => setStep(i, { inPlace: true, evidence: e.target.value })} />
                            </Field>
                          )}
                        </div>
                      );
                    })}
                  </fieldset>
                )}
                {criterion.metric && criterion.measure && (
                  <Field
                    label={t("measured")}
                    htmlFor="measured"
                    hint={`${t("measuredHint", { name: criterion.measure.name, unit: criterion.measure.unit, bands: criterion.measure.bands.join(" · ") })} ${criterion.measure.higherIsBetter ? t("higherBetter") : t("lowerBetter")}.${criterion.measure.reference !== null ? ` ${t("reference", { value: criterion.measure.reference, unit: criterion.measure.unit })}.` : ""}${criterion.measure.calibrated ? "" : ` ${t("uncalibrated")}.`}`}
                  >
                    <Input id="measured" type="number" step="any" inputMode="decimal" disabled={fieldsDisabled} value={form.measured} onChange={(e) => update({ measured: e.target.value })} className="max-w-60" />
                  </Field>
                )}
              </>
            )}
            <Field label={t("evidenceClass")} htmlFor="evidenceClass" hint={`${tc(`about.${form.evidenceClass}`)} ${tc("ceiling", { level: `${ceiling} · ${tl(String(ceiling))}` })}`}>
              <Select id="evidenceClass" disabled={fieldsDisabled} value={form.evidenceClass} onChange={(e) => update({ evidenceClass: e.target.value as EvidenceClass })}>
                {EVIDENCE_CLASSES.map((c) => <option key={c} value={c}>{tc(c)}</option>)}
              </Select>
            </Field>
          </div>
        </Section>

        {!form.notAssessable && (
          <Section title={t("segments")} description={t("segmentsIntro")}>
            <div className="flex flex-col gap-2">
              {form.segments.map((sg, i) => (
                <div key={i} className="grid items-end gap-2 rounded-lg border border-line p-2 sm:grid-cols-[1fr_130px_150px_auto_auto]">
                  <Field label={t("segmentName")} htmlFor={`sg-name-${i}`}>
                    <Input id={`sg-name-${i}`} compact disabled={fieldsDisabled} value={sg.name} onChange={(e) => update({ segments: form.segments.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
                  </Field>
                  <Field label={t("segmentKind")} htmlFor={`sg-kind-${i}`}>
                    <Select id={`sg-kind-${i}`} compact disabled={fieldsDisabled} value={sg.kind} onChange={(e) => update({ segments: form.segments.map((x, j) => (j === i ? { ...x, kind: e.target.value as Segment["kind"] } : x)) })}>
                      {(["channel", "geography", "gender", "other"] as const).map((k) => <option key={k} value={k}>{t(`kinds.${k}`)}</option>)}
                    </Select>
                  </Field>
                  <Field label={t("segmentLevel")} htmlFor={`sg-level-${i}`}>
                    <Select id={`sg-level-${i}`} compact disabled={fieldsDisabled} value={sg.level ?? ""} onChange={(e) => update({ segments: form.segments.map((x, j) => (j === i ? { ...x, level: e.target.value ? Number(e.target.value) : null } : x)) })}>
                      <option value="">—</option>
                      {[1, 2, 3, 4, 5].map((l) => <option key={l} value={l}>{l} · {tl(String(l))}</option>)}
                    </Select>
                  </Field>
                  <div className="pb-2.5">
                    <Checkbox checked={sg.material} onChange={(v) => !fieldsDisabled && update({ segments: form.segments.map((x, j) => (j === i ? { ...x, material: v } : x)) })}>{t("material")}</Checkbox>
                  </div>
                  {editable && (
                    <button type="button" onClick={() => update({ segments: form.segments.filter((_, j) => j !== i) })} className="mb-1 grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger" aria-label={`${tApp("remove")} ${sg.name}`}>
                      <Trash2 size={15} />
                    </button>
                  )}
                  {sg.level === null && (
                    <Field label={t("missingReason")} htmlFor={`sg-missing-${i}`} className="sm:col-span-5">
                      <Input id={`sg-missing-${i}`} compact disabled={fieldsDisabled} value={sg.missingReason ?? ""} onChange={(e) => update({ segments: form.segments.map((x, j) => (j === i ? { ...x, missingReason: e.target.value } : x)) })} />
                    </Field>
                  )}
                </div>
              ))}
              {editable && form.segments.length < 30 && (
                <div>
                  <Button size="sm" variant="secondary" icon={Plus} onClick={() => update({ segments: [...form.segments, { name: "", kind: "channel", level: null, material: true, missingReason: null }] })}>
                    {t("addSegment")}
                  </Button>
                </div>
              )}
            </div>
          </Section>
        )}

        {dimension.statements.length > 0 && (
          <Section title={t("findings")}>
            <div className="flex flex-col gap-2">
              {dimension.statements.map((st, si) => {
                const f = finding(st);
                const fnd = `FND-${dimension.code}-${String(si + 1).padStart(2, "0")}`;
                return (
                  <div key={st} className="grid items-start gap-2 sm:grid-cols-[150px_200px_1fr]">
                    <p className="pt-1.5 text-sm tabular-nums">
                      <span className="font-medium">{fnd}</span>
                      <span className="block text-xs text-muted">{st}</span>
                    </p>
                    <Select compact aria-label={`${t("findings")} ${st}`} disabled={fieldsDisabled} value={f?.status ?? ""} onChange={(e) => setFinding(st, e.target.value ? { status: e.target.value as Finding["status"] } : null)}>
                      <option value="">{t("notAssessed")}</option>
                      {(["met", "partly-met", "not-met"] as const).map((k) => <option key={k} value={k}>{t(`findingStatus.${k}`)}</option>)}
                    </Select>
                    {f && <Input compact aria-label={`${t("comment")} ${st}`} disabled={fieldsDisabled} value={f.note} onChange={(e) => setFinding(st, { note: e.target.value })} />}
                  </div>
                );
              })}
            </div>
          </Section>
        )}

        <Section>
          <Field label={t("comment")} htmlFor="comment" hint={`${t("retention")}: ${String(s["retention.freeTextNote"])}`}>
            <Textarea id="comment" disabled={fieldsDisabled} value={form.comment} onChange={(e) => update({ comment: e.target.value })} />
          </Field>
          {personal && <p className="mt-2 text-sm text-[#8a3a28]" role="status">{t("personalDataWarning")}</p>}
        </Section>

        {editable && (
          <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-2 rounded-[var(--radius-control)] border border-line bg-white/95 p-3 backdrop-blur">
            <Button variant="secondary" icon={Save} disabled={busy} onClick={() => void save(false)}>{t("saveDraft")}</Button>
            <Button icon={CheckCircle2} disabled={busy || (form.notAssessable ? !form.gapNote.trim() : answerLevel === null)} onClick={() => void save(true)}>{t("markComplete")}</Button>
            <span className="text-xs text-muted" role="status">
              {busy ? tApp("saving") : savedAt && !dirty ? tApp("saved") : entry?.updatedByName ? t("lastSaved", { name: entry.updatedByName, when: formatDateTime(entry.updatedAt, locale) }) : ""}
            </span>
          </div>
        )}
      </div>

      <aside className="flex flex-col gap-5">
        <Section title={t("preview")}>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt className="text-muted">{t("fromAnswer")}</dt>
            <dd className="text-right tabular-nums">{form.notAssessable ? "—" : formatScore(answerLevel, locale)}</dd>
            {criterion.metric && (
              <>
                <dt className="text-muted">{t("fromMetric")}</dt>
                <dd className="text-right tabular-nums">{form.notAssessable ? "—" : formatScore(metricLevel, locale)}</dd>
                <dt className="text-muted">{t("combined")}</dt>
                <dd className="text-right tabular-nums">{form.notAssessable ? "—" : formatScore(combined, locale)}</dd>
              </>
            )}
            <dt className="text-muted">{t("cap")}</dt>
            <dd className="text-right tabular-nums">{ceiling}</dd>
            <dt className="font-medium">{t("finalScore")}</dt>
            <dd className="text-right text-lg font-semibold tabular-nums">{formatScore(score, locale)}</dd>
          </dl>
          {score !== null && combined !== null && combined > ceiling && <p className="mt-2 text-sm text-[#7a4f08]">{t("capped")}</p>}
          {entry?.scored && <p className="mt-2"><Badge>{t("confidence", { grade: entry.confidence ?? entry.scored.confidence })}</Badge></p>}
        </Section>

        {can("review.decide") && entry && ((can("review.confidence") && s["confidence.reviewerMayOverride"] === true) || (entry.status === "complete" && assessment.status === "in-progress")) && (
          <Section title={t("review")}>
            <div className="flex flex-col gap-3">
              {can("review.confidence") && s["confidence.reviewerMayOverride"] === true && (
                <Field label={t("confidenceOverride")} htmlFor="confidence">
                  <Select id="confidence" compact value={entry.confidence ?? ""} onChange={(e) => void setConfidence(e.target.value)} disabled={assessment.status === "closed"}>
                    <option value="">{t("confidenceDerived")} ({entry.scored?.confidence ?? "—"})</option>
                    {["A", "B", "C", "D"].map((g) => <option key={g} value={g}>{g}</option>)}
                  </Select>
                </Field>
              )}
              {entry.status === "complete" && assessment.status === "in-progress" && (
                <>
                  <Button icon={Check} disabled={busy} onClick={() => void review("approve")}>{t("approve")}</Button>
                  <Field label={t("returnReason")} htmlFor="returnReason">
                    <Textarea id="returnReason" className="min-h-16" value={reason} onChange={(e) => setReason(e.target.value)} />
                  </Field>
                  <Button variant="danger" icon={Undo2} disabled={busy || !reason.trim()} onClick={() => void review("reject")}>{t("return")}</Button>
                </>
              )}
            </div>
          </Section>
        )}

        <EvidencePanel
          assessmentId={assessment.id}
          criterionId={criterionId}
          canWrite={editable && can("evidence.write")}
          defaultClass={form.evidenceClass}
          maxMb={Number(s["uploads.maxMb"])}
          aiEnabled={s["ai.enabled"] === true}
        />

        <Section title={<span className="flex items-center gap-2"><History size={16} aria-hidden /> {t("history")}</span>}>
          {!history.data?.history.length ? (
            <p className="text-sm text-muted">{t("noHistory")}</p>
          ) : (
            <ol className="flex flex-col gap-2 text-sm">
              {history.data.history.map((h) => (
                <li key={h.id} className="flex flex-col">
                  <span>
                    <span className="font-medium">{h.actor ?? "QEIT"}</span> {t.has(`actions.${h.action}`) ? t(`actions.${h.action}` as never) : h.action}
                  </span>
                  <span className="text-xs text-muted">{formatDateTime(h.at, locale)}</span>
                </li>
              ))}
            </ol>
          )}
        </Section>
      </aside>
    </div>
  );
}
