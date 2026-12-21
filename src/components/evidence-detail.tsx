"use client";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bot, Check, Download, PenLine, RotateCcw, X, XCircle } from "lucide-react";
import { Badge, Button, Checkbox, Field, Input, Modal, Section, Select } from "./ui";
import { ErrorBox, Loading, StatusBadge } from "./common";
import { call, fileUrl } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import { useCall } from "@/lib/use-api";
import { EVIDENCE_CLASSES, type AiSuggestion, type EvidenceClass } from "@/lib/types";

/**
 * One evidence item: its record, download, edit (class, personal-data flag, retention date), withdraw, and the AI's
 * advisory readings, which a person accepts field by field, dismisses or asks to run again. Levels never come from AI.
 */
export function EvidenceDetail({ id, canWrite, onChange }: { id: string; canWrite: boolean; onChange: () => Promise<void> }) {
  const t = useTranslations("evidenceLib");
  const te = useTranslations("evidence");
  const tc = useTranslations("classes");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const meta = useCall("getEvidence", { params: { id } });
  const readings = useCall("listAiSuggestions", { params: { id } });
  const [editing, setEditing] = useState(false);
  const [cls, setCls] = useState<EvidenceClass>("documented");
  const [personal, setPersonal] = useState(false);
  const [retention, setRetention] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const pending = (readings.data?.items ?? []).some((s) => s.status === "queued" || s.status === "running");
  const reloadReadings = readings.reload;
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(() => void reloadReadings(), 3000);
    return () => clearInterval(timer);
  }, [pending, reloadReadings]);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await Promise.all([meta.reload(), readings.reload(), onChange()]);
      return true;
    } catch (e) {
      setError(e as Error);
      return false;
    } finally {
      setBusy(false);
    }
  };
  if (meta.loading && !meta.data) return <Loading />;
  if (meta.error) return <ErrorBox error={meta.error} onRetry={() => void meta.reload()} />;
  const e = meta.data!;
  const active = e.status === "active";
  const openEdit = () => {
    setCls(e.evidenceClass);
    setPersonal(e.containsPersonalData);
    setRetention(e.retentionUntil ?? "");
    setEditing(true);
  };
  const rows: [string, string][] = [
    [t("criterion"), e.criterionId],
    [t("kind"), e.kind === "file" ? t("kindFile") : t("kindReference")],
    [te("class"), tc(e.evidenceClass)],
    [t("provenance"), e.provenance === "measured" ? te("measured") : t("declared")],
    [t("uploaded"), `${e.uploadedBy.name} · ${formatDateTime(e.uploadedAt, locale)}`],
    [te("contributor"), e.contributor?.name ?? "—"],
    [te("consent"), e.consentId ? t("consentLinked") : "—"],
    [t("personalData"), e.containsPersonalData ? tApp("yes") : tApp("no")],
    [t("retention"), e.retentionUntil ? formatDate(e.retentionUntil, locale) : e.retentionRule],
  ];
  if (e.kind === "file") {
    rows.push([t("fileType"), e.mime ?? "—"], [t("size"), e.sizeBytes === null ? "—" : t("bytes", { size: Math.max(1, Math.round(e.sizeBytes / 1024)) })], [t("hash"), e.sha256 ? `${e.sha256.slice(0, 16)}…` : "—"]);
  }
  return (
    <div className="flex flex-col gap-4">
      <ErrorBox error={error} />
      <Section
        title={e.kind === "file" ? e.originalName : e.referenceText}
        action={
          <div className="flex flex-wrap gap-1">
            {e.kind === "file" && active && (
              <a href={fileUrl("downloadEvidence", { params: { id: e.id } })} className="inline-flex h-[30px] items-center gap-1 rounded-lg border border-line-strong px-2 text-xs hover:bg-subtle">
                <Download size={14} aria-hidden /> {tApp("download")}
              </a>
            )}
            {canWrite && active && <Button size="sm" variant="secondary" icon={PenLine} onClick={openEdit}>{t("edit")}</Button>}
            {canWrite && active && <Button size="sm" variant="ghost" icon={XCircle} onClick={() => setWithdrawing(true)}>{te("withdraw")}</Button>}
          </div>
        }
      >
        <div className="mb-3 flex flex-wrap gap-1">
          <StatusBadge status={e.status} />
          {e.containsPersonalData && <Badge tone="amber">{te("personal")}</Badge>}
        </div>
        {e.withdrawnReason && <p className="mb-3 text-sm text-muted">{te("withdrawnBecause", { reason: e.withdrawnReason })}</p>}
        <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[minmax(0,180px)_1fr]">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd className="break-words">{v}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section
        title={t("aiTitle")}
        description={t("aiIntro")}
        action={canWrite && e.kind === "file" && active ? <Button size="sm" variant="secondary" icon={RotateCcw} disabled={busy || pending} onClick={() => void run(() => call("rerunAiSuggestion", { params: { id: e.id } }))}>{t("rerun")}</Button> : undefined}
      >
        {readings.loading && !readings.data ? (
          <Loading />
        ) : (readings.data?.items ?? []).length === 0 ? (
          <p className="text-sm text-muted">{e.kind === "reference" ? t("aiNoReference") : t("aiNone")}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {readings.data!.items.map((s) => <Reading key={s.id} s={s} current={e.evidenceClass} canDecide={canWrite && active} busy={busy} run={run} />)}
          </ul>
        )}
      </Section>

      <Modal
        open={editing}
        onClose={() => setEditing(false)}
        title={t("edit")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(false)}>{tApp("cancel")}</Button>
            <Button
              disabled={busy}
              onClick={() =>
                void run(() => call("updateEvidence", { params: { id: e.id }, body: { evidenceClass: cls, containsPersonalData: personal, retentionUntil: retention || null } })).then((ok) => ok && setEditing(false))
              }
            >
              {tApp("save")}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label={te("class")} htmlFor="ev-edit-class" hint={te(`classHint.${cls}`)}>
            <Select id="ev-edit-class" value={cls} onChange={(ev) => setCls(ev.target.value as EvidenceClass)}>
              {EVIDENCE_CLASSES.map((c) => <option key={c} value={c}>{tc(c)}</option>)}
            </Select>
          </Field>
          <Checkbox checked={personal} onChange={setPersonal}>{te("personalCheck")}</Checkbox>
          <Field label={t("retentionUntil")} htmlFor="ev-edit-retention" hint={t("retentionHint")}>
            <Input id="ev-edit-retention" type="date" value={retention} onChange={(ev) => setRetention(ev.target.value)} />
          </Field>
        </div>
      </Modal>

      <Modal
        open={withdrawing}
        onClose={() => setWithdrawing(false)}
        title={te("withdraw")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setWithdrawing(false)}>{tApp("cancel")}</Button>
            <Button variant="danger" disabled={busy || reason.trim().length < 3} onClick={() => void run(() => call("withdrawEvidence", { params: { id: e.id }, body: { reason } })).then((ok) => ok && setWithdrawing(false))}>{te("withdraw")}</Button>
          </>
        }
      >
        <Field label={te("withdrawReason")} htmlFor="ev-withdraw-reason">
          <Input id="ev-withdraw-reason" value={reason} onChange={(ev) => setReason(ev.target.value)} />
        </Field>
      </Modal>
    </div>
  );
}

function Reading({ s, current, canDecide, busy, run }: { s: AiSuggestion; current: EvidenceClass; canDecide: boolean; busy: boolean; run: (fn: () => Promise<unknown>) => Promise<boolean> }) {
  const t = useTranslations("evidenceLib");
  const te = useTranslations("evidence");
  const tc = useTranslations("classes");
  const locale = useLocale();
  const [dismissing, setDismissing] = useState(false);
  const [reason, setReason] = useState("");
  const r = s.reading;
  const decidable = canDecide && s.status === "done" && r !== null;
  return (
    <li className="rounded-lg border border-line p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="violet" icon={Bot}>{te(`ai.${s.status}`)}</Badge>
        <span className="text-xs text-muted">{s.advisoryLabel}</span>
        <span className="text-xs text-muted">· {formatDateTime(s.createdAt, locale)}</span>
      </div>
      <p className="mt-1 text-xs text-muted">
        {t("model", { model: s.modelName, prompt: s.promptVersion })}
        {s.modelDigest && ` · ${s.modelDigest.slice(0, 19)}`}
        {s.durationMs !== null && ` · ${t("seconds", { seconds: Math.round(s.durationMs / 100) / 10 })}`}
      </p>
      {s.note && <p className="mt-2 text-muted">{s.note}</p>}
      {s.error && <p className="mt-2 text-danger">{s.error}</p>}
      {s.decidedBy && s.decidedAt && <p className="mt-1 text-xs text-muted">{t("decided", { name: s.decidedBy.name, date: formatDateTime(s.decidedAt, locale) })}</p>}
      {r && (
        <div className="mt-3 flex flex-col gap-3">
          <p className="leading-6">{r.summary}</p>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted">{t("steps")}</p>
            <ul className="mt-1 flex flex-col gap-1">
              {r.steps.map((step) => (
                <li key={step.index}>
                  {t("step", { index: step.index })}: <strong>{t(`supports.${step.supports}`)}</strong>
                  {step.pointer && <span className="text-muted"> · {step.pointer}</span>}
                  {step.note && <span className="text-muted"> · {step.note}</span>}
                </li>
              ))}
            </ul>
          </div>
          <p>
            {t("suggestedClass")}: <strong>{r.suggestedEvidenceClass === "unclear" ? t("unclear") : tc(r.suggestedEvidenceClass)}</strong>
            <span className="text-muted"> · {r.classReason}</span>
          </p>
          <p>
            {t("possiblePersonal")}: <strong>{r.possiblePersonalData ? t("yes") : t("no")}</strong>
            {r.personalDataNote && <span className="text-muted"> · {r.personalDataNote}</span>}
          </p>
          {r.extractedValues.length > 0 && (
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t("values")}>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">{t("values")}</p>
              <table className="mt-1 w-full text-left text-sm">
                <thead className="text-xs text-muted">
                  <tr><th className="py-1 pr-3 font-medium">{t("valueLabel")}</th><th className="py-1 pr-3 font-medium">{t("value")}</th><th className="py-1 pr-3 font-medium">{t("period")}</th><th className="py-1 font-medium">{t("indicator")}</th></tr>
                </thead>
                <tbody>
                  {r.extractedValues.map((v, i) => (
                    <tr key={i} className="border-t border-line/70">
                      <td className="py-1 pr-3">{v.label}</td>
                      <td className="py-1 pr-3">{v.value}{v.unit ? ` ${v.unit}` : ""}</td>
                      <td className="py-1 pr-3">{v.period ?? "—"}</td>
                      <td className="py-1">{v.indicatorId ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-xs text-muted">{t("confidence", { level: t(`conf.${r.readingConfidence}`), language: r.language.toUpperCase() })}</p>
          {decidable && (
            <div className="flex flex-wrap gap-2">
              {r.suggestedEvidenceClass !== "unclear" && r.suggestedEvidenceClass !== current && (
                <Button size="sm" icon={Check} disabled={busy} onClick={() => void run(() => call("acceptAiSuggestion", { params: { id: s.id }, body: { fields: ["evidenceClass"] } }))}>{t("acceptClass", { cls: tc(r.suggestedEvidenceClass) })}</Button>
              )}
              <Button size="sm" variant="secondary" icon={Check} disabled={busy} onClick={() => void run(() => call("acceptAiSuggestion", { params: { id: s.id }, body: { fields: ["containsPersonalData"] } }))}>{t("acceptPersonal")}</Button>
              <Button size="sm" variant="ghost" icon={X} disabled={busy} onClick={() => setDismissing(true)}>{t("dismiss")}</Button>
            </div>
          )}
          {dismissing && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <Field label={t("dismissReason")} htmlFor={`dismiss-${s.id}`} className="flex-1">
                <Input id={`dismiss-${s.id}`} compact value={reason} onChange={(ev) => setReason(ev.target.value)} />
              </Field>
              <Button size="sm" variant="danger" disabled={busy} onClick={() => void run(() => call("dismissAiSuggestion", { params: { id: s.id }, body: { reason: reason.trim() || null } })).then((ok) => ok && setDismissing(false))}>{t("dismiss")}</Button>
            </div>
          )}
        </div>
      )}
    </li>
  );
}
