"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Eye, FilePlus2, RefreshCw, ShieldCheck } from "lucide-react";
import { Badge, Button, Field, Input, Modal, Section, Select, Textarea } from "./ui";
import { ErrorBox, Loading, Notice, StatusBadge } from "./common";
import { call } from "@/lib/api";
import { useAssessment } from "@/lib/assessment-context";
import { formatDateTime, formatDecimal } from "@/lib/format";
import { useCall } from "@/lib/use-api";
import type { Correction } from "@/lib/types";

const pretty = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v));

/** The live score with its criterion-by-criterion trace (GET /score), for people who may see full results. */
export function LiveTrace() {
  const t = useTranslations("resultsMore");
  const locale = useLocale();
  const { assessment } = useAssessment();
  const score = useCall("getScore", { params: { id: assessment.id } });
  if (score.loading && !score.data) return <Loading />;
  if (score.error) return <ErrorBox error={score.error} onRetry={() => void score.reload()} />;
  const s = score.data!;
  const criteria = Object.entries(s.result.criteria);
  return (
    <Section title={t("liveTitle")} description={t("liveIntro")} action={<Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => void score.reload()}>{t("refresh")}</Button>}>
      <p className="text-sm">
        <Badge tone={s.official ? "success" : "amber"}>{s.officialLabel}</Badge>
        <span className="ml-2 text-muted">{t("computed", { date: formatDateTime(s.computedAt, locale), engine: s.result.engineVersion })}</span>
      </p>
      <p className="mt-2 break-all font-mono text-xs text-muted">{s.result.inputsHash}</p>
      {s.result.warnings.length > 0 && <Notice tone="warn">{s.result.warnings.join(" · ")}</Notice>}
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-medium">{t("criteriaTrace", { count: criteria.length })}</summary>
        <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label={t("liveTitle")}>
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="py-1 pr-3 font-medium">{t("criterion")}</th>
                <th className="py-1 pr-3 font-medium">{t("status")}</th>
                <th className="py-1 pr-3 font-medium">{t("qual")}</th>
                <th className="py-1 pr-3 font-medium">{t("quant")}</th>
                <th className="py-1 pr-3 font-medium">{t("cap")}</th>
                <th className="py-1 pr-3 font-medium">{t("final")}</th>
                <th className="py-1 font-medium">{t("notes")}</th>
              </tr>
            </thead>
            <tbody>
              {criteria.map(([id, c]) => (
                <tr key={id} className="border-t border-line/70 align-top">
                  <td className="py-1 pr-3 font-medium">{id}</td>
                  <td className="py-1 pr-3">{t(`criterionStatus.${c.status}`)}</td>
                  <td className="py-1 pr-3">{formatDecimal(c.qualLevel, locale)}</td>
                  <td className="py-1 pr-3">{formatDecimal(c.quantLevel, locale)}</td>
                  <td className="py-1 pr-3">{c.cap ? c.cap.level : "—"}</td>
                  <td className="py-1 pr-3 font-medium">{formatDecimal(c.finalLevel, locale)}</td>
                  <td className="py-1 text-xs text-muted">{c.notes.map((n) => n.code + (n.detail ? `: ${n.detail}` : "")).join(" · ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Section>
  );
}

/** Findings in library order, by dimension; each opens with its response, evidence and corrections. */
export function Findings() {
  const t = useTranslations("resultsMore");
  const locale = useLocale();
  const { assessment, library, lang } = useAssessment();
  const list = useCall("listFindings", { params: { id: assessment.id }, query: { lang } });
  const [code, setCode] = useState<string | null>(null);
  const finding = useCall("getFinding", code ? { params: { id: assessment.id, code }, query: { lang } } : null);
  if (list.loading && !list.data) return <Loading />;
  const items = list.data?.items ?? [];
  return (
    <Section title={t("findingsTitle")} description={t("findingsIntro")}>
      <ErrorBox error={list.error} />
      {items.length === 0 ? (
        <p className="text-sm text-muted">{t("findingsNone")}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {library.dimensions.map((d) => {
            const rows = items.filter((f) => f.dimensionCode === d.code);
            if (rows.length === 0) return null;
            return (
              <details key={d.code}>
                <summary className="cursor-pointer text-sm font-medium">{d.code} {d.name} <span className="text-muted">({rows.length})</span></summary>
                <ul className="mt-2 flex flex-col divide-y divide-line/70">
                  {rows.map((f) => (
                    <li key={f.code} className="flex items-start gap-2 py-2 text-sm">
                      <div className="min-w-0 flex-1">
                        <p><span className="font-medium">{f.code}</span> {f.statement}</p>
                        <p className="text-xs text-muted">
                          {f.response?.ratingLevel ? t("level", { level: f.response.ratingLevel }) : t("noLevel")}
                          {` · ${t("evidenceCount", { count: f.evidence.length })}`}
                          {f.corrections.length > 0 && ` · ${t("correctionCount", { count: f.corrections.length })}`}
                        </p>
                      </div>
                      <Button size="sm" variant="ghost" icon={Eye} onClick={() => setCode(f.code)}>{t("open")}</Button>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      )}
      <Modal open={code !== null} onClose={() => setCode(null)} title={code ?? ""} size="lg">
        {finding.loading || !finding.data ? (
          finding.error ? <ErrorBox error={finding.error} /> : <Loading />
        ) : (
          <div className="flex flex-col gap-3 text-sm">
            <p className="leading-6">{finding.data.statement}</p>
            {finding.data.principles.length > 0 && <p className="text-xs text-muted">{t("principles")}: {finding.data.principles.join(", ")}</p>}
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">{t("response")}</p>
              {finding.data.response ? (
                <p className="mt-1">
                  {finding.data.response.ratingLevel ? t("level", { level: finding.data.response.ratingLevel }) : t("noLevel")}
                  {finding.data.response.conclusion && <span className="block whitespace-pre-line text-muted">{finding.data.response.conclusion}</span>}
                </p>
              ) : (
                <p className="mt-1 text-muted">{t("noResponse")}</p>
              )}
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">{t("evidence")}</p>
              {finding.data.evidence.length === 0 ? <p className="mt-1 text-muted">—</p> : (
                <ul className="mt-1 list-disc pl-5">
                  {finding.data.evidence.map((e) => <li key={e.id}>{e.kind === "file" ? e.originalName : e.referenceText} <StatusBadge status={e.status} /></li>)}
                </ul>
              )}
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">{t("corrections")}</p>
              {finding.data.corrections.length === 0 ? <p className="mt-1 text-muted">—</p> : (
                <ul className="mt-1 flex flex-col gap-1">
                  {finding.data.corrections.map((c) => <li key={c.id}>{pretty(c.correction)} · {c.reason} <span className="text-muted">({c.madeBy.name}, {formatDateTime(c.at, locale)})</span></li>)}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </Section>
  );
}

/** Library gates decided by a person (condition "manual"): record failed or passed, with a note. */
export function ManualGates() {
  const t = useTranslations("resultsMore");
  const locale = useLocale();
  const { assessment, library, gateOutcomes, can, reload } = useAssessment();
  const gates = library.gates.filter((g) => g.condition.type === "manual");
  const [note, setNote] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  if (gates.length === 0) return null;
  const canWrite = can("response.write") && !["validated", "closed"].includes(assessment.status);
  const latest = (id: string) => gateOutcomes.filter((o) => o.gateId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const record = async (gateId: string, failed: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await call("recordGateOutcome", { params: { id: assessment.id }, body: { gateId, failed, note: note[gateId]?.trim() || null } });
      await reload();
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Section title={t("gatesTitle")} description={t("gatesIntro")}>
      <ErrorBox error={error} />
      <ul className="flex flex-col divide-y divide-line/70">
        {gates.map((g) => {
          const o = latest(g.id);
          return (
            <li key={g.id} className="flex flex-col gap-2 py-3 text-sm">
              <p className="font-medium">
                {g.label} <span className="text-muted">· {t("capAt", { level: g.capLevel })}</span>{" "}
                {o ? <Badge tone={o.failed ? "danger" : "success"}>{o.failed ? t("gateFailed") : t("gatePassed")}</Badge> : <Badge tone="neutral">{t("gateOpen")}</Badge>}
              </p>
              {g.description && <p className="text-muted">{g.description}</p>}
              {o && <p className="text-xs text-muted">{t("gateBy", { name: o.setBy.name, date: formatDateTime(o.createdAt, locale) })}{o.note && ` · ${o.note}`}</p>}
              {canWrite && (
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <Field label={t("gateNote")} htmlFor={`gate-${g.id}`} className="flex-1">
                    <Input id={`gate-${g.id}`} compact value={note[g.id] ?? ""} onChange={(e) => setNote((n) => ({ ...n, [g.id]: e.target.value }))} />
                  </Field>
                  <Button size="sm" variant="secondary" disabled={busy} onClick={() => void record(g.id, false)}>{t("markPassed")}</Button>
                  <Button size="sm" variant="danger" disabled={busy} onClick={() => void record(g.id, true)}>{t("markFailed")}</Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

/** Corrections after closure: recorded beside the official result, never over it. */
export function Corrections() {
  const t = useTranslations("resultsMore");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const { assessment, can } = useAssessment();
  const list = useCall("listCorrections", { params: { id: assessment.id } });
  const [open, setOpen] = useState(false);
  const [targetType, setTargetType] = useState<"finding" | "response" | "action" | "evidence">("finding");
  const [targetId, setTargetId] = useState("");
  const [field, setField] = useState("");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const canRecord = can("assessment.close") && assessment.status === "closed";
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await call("recordCorrection", { params: { id: assessment.id }, body: { targetType, targetId: targetId.trim(), correction: { [field.trim()]: value }, reason } });
      await list.reload();
      setOpen(false);
      setTargetId("");
      setField("");
      setValue("");
      setReason("");
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  const items: Correction[] = list.data?.items ?? [];
  if (!canRecord && items.length === 0 && !list.loading) return null;
  return (
    <Section title={t("correctionsTitle")} description={t("correctionsIntro")} action={canRecord ? <Button size="sm" variant="secondary" icon={FilePlus2} onClick={() => setOpen(true)}>{t("recordCorrection")}</Button> : undefined}>
      <ErrorBox error={list.error} />
      {items.length === 0 ? (
        <p className="text-sm text-muted">{t("correctionsNone")}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line/70">
          {items.map((c) => (
            <li key={c.id} className="py-2 text-sm">
              <p><span className="font-medium">{t(`target.${c.targetType}`)} {c.targetId}</span> · {pretty(c.correction)}</p>
              <p className="text-xs text-muted">{c.reason} · {c.madeBy.name} · {formatDateTime(c.createdAt, locale)}</p>
            </li>
          ))}
        </ul>
      )}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={t("recordCorrection")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{tApp("cancel")}</Button>
            <Button disabled={busy || !targetId.trim() || !field.trim() || reason.trim().length < 3} onClick={() => void save()}>{t("recordCorrection")}</Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <ErrorBox error={error} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("targetType")} htmlFor="corr-type">
              <Select id="corr-type" value={targetType} onChange={(e) => setTargetType(e.target.value as typeof targetType)}>
                {(["finding", "response", "action", "evidence"] as const).map((k) => <option key={k} value={k}>{t(`target.${k}`)}</option>)}
              </Select>
            </Field>
            <Field label={t("targetId")} htmlFor="corr-id" hint={t("targetIdHint")}>
              <Input id="corr-id" value={targetId} onChange={(e) => setTargetId(e.target.value)} />
            </Field>
            <Field label={t("field")} htmlFor="corr-field" hint={t("fieldHint")}>
              <Input id="corr-field" value={field} onChange={(e) => setField(e.target.value)} />
            </Field>
            <Field label={t("newValue")} htmlFor="corr-value">
              <Input id="corr-value" value={value} onChange={(e) => setValue(e.target.value)} />
            </Field>
          </div>
          <Field label={t("reason")} htmlFor="corr-reason">
            <Textarea id="corr-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        </div>
      </Modal>
    </Section>
  );
}

/** Stored score snapshots: open one, or recompute it to prove the result is reproducible (AC-QEIT-02). */
export function Snapshots() {
  const t = useTranslations("resultsMore");
  const locale = useLocale();
  const { assessment } = useAssessment();
  const list = useCall("listSnapshots", { params: { id: assessment.id } });
  const [sid, setSid] = useState<string | null>(null);
  const snap = useCall("getSnapshot", sid ? { params: { id: assessment.id, sid } } : null);
  const [proof, setProof] = useState<Record<string, { hash: boolean; result: boolean; engine: string }>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const reproduce = async (id: string) => {
    setBusy(id);
    setError(null);
    try {
      const r = await call("reproduceSnapshot", { params: { id: assessment.id, sid: id } });
      setProof((p) => ({ ...p, [id]: { hash: r.hashMatches, result: r.resultMatches, engine: `${r.storedEngineVersion} → ${r.currentEngineVersion}` } }));
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(null);
    }
  };
  const items = list.data?.items ?? [];
  return (
    <Section title={t("snapshotsTitle")} description={t("snapshotsIntro")}>
      <ErrorBox error={error ?? list.error} />
      {list.loading && !list.data ? <Loading /> : items.length === 0 ? (
        <p className="text-sm text-muted">{t("snapshotsNone")}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line/70">
          {items.map((s) => (
            <li key={s.id} className="flex flex-col gap-2 py-3 text-sm sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  <Badge tone={s.kind === "official" ? "success" : "neutral"}>{t(`snapshotKind.${s.kind}`)}</Badge> {formatDateTime(s.createdAt, locale)}
                  {s.createdBy && <span className="text-muted"> · {s.createdBy.name}</span>}
                </p>
                <p className="text-xs text-muted">
                  {s.refs.libraryVersion} · {s.refs.weightSet} · {s.refs.scoringConfig} · {t("engine", { version: s.engineVersion })}
                  {s.composite?.score && ` · ${t("composite", { score: formatDecimal(s.composite.score, locale), band: s.composite.band ?? "—" })}`}
                </p>
                <p className="break-all font-mono text-xs text-muted">{s.inputsHash}</p>
                {proof[s.id] && (
                  <p className="mt-1">
                    <Badge tone={proof[s.id].hash && proof[s.id].result ? "success" : "danger"} icon={ShieldCheck}>
                      {proof[s.id].hash && proof[s.id].result ? t("reproduced") : t("notReproduced")}
                    </Badge>
                    <span className="ml-2 text-xs text-muted">{t("proof", { hash: proof[s.id].hash ? "✓" : "✗", result: proof[s.id].result ? "✓" : "✗", engine: proof[s.id].engine })}</span>
                  </p>
                )}
              </div>
              <div className="flex shrink-0 gap-1">
                <Button size="sm" variant="ghost" icon={Eye} onClick={() => setSid(s.id)}>{t("open")}</Button>
                <Button size="sm" variant="secondary" icon={RefreshCw} disabled={busy !== null} onClick={() => void reproduce(s.id)}>{t("reproduce")}</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal open={sid !== null} onClose={() => setSid(null)} title={t("snapshotTitle")} size="lg">
        {snap.loading || !snap.data ? (
          snap.error ? <ErrorBox error={snap.error} /> : <Loading />
        ) : (
          <div className="flex flex-col gap-2 text-sm">
            <p>{t(`snapshotKind.${snap.data.kind}`)} · {formatDateTime(snap.data.createdAt, locale)}</p>
            <p className="break-all font-mono text-xs text-muted">{snap.data.inputsHash}</p>
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted"><tr><th className="py-1 pr-3 font-medium">{t("dimension")}</th><th className="py-1 pr-3 font-medium">{t("final")}</th><th className="py-1 font-medium">{t("band")}</th></tr></thead>
              <tbody>
                {Object.entries(snap.data.result.dimensions).map(([code, d]) => (
                  <tr key={code} className="border-t border-line/70"><td className="py-1 pr-3 font-medium">{code}</td><td className="py-1 pr-3">{d.label ?? formatDecimal(d.level, locale)}</td><td className="py-1">{d.band ?? "—"}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </Section>
  );
}
