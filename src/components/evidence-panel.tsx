"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bot, Download, FileText, Link2, RefreshCw, Trash2, Upload } from "lucide-react";
import { Badge, Button, Checkbox, Field, Input, Section, Select, Textarea } from "./ui";
import { ErrorBox, StatusBadge } from "./common";
import { api, fileUrl, isDemo, EVIDENCE_CLASSES, type EvidenceClass } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useApi } from "@/lib/use-api";

type Evidence = {
  id: string; kind: "file" | "reference"; fileName: string | null; referenceText: string | null; sizeBytes: number | null; evidenceClass: EvidenceClass;
  documentKind: string | null; heldByOther: boolean; contributor: string | null; consentRef: string | null; personalDataFlag: boolean; uploadedAt: string;
  uploadedBy: string; uploadedByName: string | null; aiStatus: string;
  aiResult: { summary?: string; stepsSupported?: boolean[]; suggestedClass?: string | null; personalData?: boolean; caveats?: string; reusedFrom?: string; error?: string } | null;
};

/**
 * Evidence for one criterion: files and references, consent for evidence another participant
 * holds (FR-QEIT-16), and the AI's advisory reading of each file.
 */
export function EvidencePanel({ assessmentId, criterionId, canWrite, defaultClass, maxMb, aiEnabled }: { assessmentId: string; criterionId: string; canWrite: boolean; defaultClass: EvidenceClass; maxMb: number; aiEnabled: boolean }) {
  const t = useTranslations("entry");
  const tc = useTranslations("classes");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const list = useApi<{ evidence: Evidence[] }>(`/assessments/${assessmentId}/evidence?criterionId=${criterionId}`);
  const [mode, setMode] = useState<null | "file" | "reference">(null);
  const [cls, setCls] = useState<EvidenceClass>(defaultClass);
  const [heldByOther, setHeldByOther] = useState(false);
  const [contributor, setContributor] = useState("");
  const [consentRef, setConsentRef] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const pending = list.data?.evidence.some((e) => e.aiStatus === "queued" || e.aiStatus === "running");
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(() => void list.reload(), 5000);
    return () => clearInterval(timer);
  }, [pending, list.reload]);
  useEffect(() => setCls(defaultClass), [defaultClass]);
  const reset = () => {
    setMode(null);
    setHeldByOther(false);
    setContributor("");
    setConsentRef("");
    setReference("");
    if (fileInput.current) fileInput.current.value = "";
  };
  const add = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "reference") {
        await api(`/assessments/${assessmentId}/evidence/reference`, { body: { criterionId, evidenceClass: cls, heldByOther, contributor: contributor || null, consentRef: consentRef || null, referenceText: reference } });
      } else {
        const file = fileInput.current?.files?.[0];
        if (!file) throw new Error(tApp("required"));
        // The fields go before the file: the server reads them as the upload streams in.
        const form = new FormData();
        form.append("criterionId", criterionId);
        form.append("evidenceClass", cls);
        form.append("heldByOther", String(heldByOther));
        form.append("contributor", contributor);
        form.append("consentRef", consentRef);
        form.append("file", file);
        await api(`/assessments/${assessmentId}/evidence`, { form });
      }
      reset();
      await list.reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const remove = async (id: string) => {
    setError(null);
    try {
      await api(`/evidence/${id}`, { method: "DELETE" });
      await list.reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const rerun = async (id: string) => {
    try {
      await api(`/evidence/${id}/analyse`, { method: "POST", body: {} });
      await list.reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Section title={t("evidence")}>
      <div className="flex flex-col gap-3">
        <ErrorBox error={error || list.error} />
        {list.data?.evidence.length === 0 && <p className="text-sm text-muted">{t("noEvidence")}</p>}
        <ul className="flex flex-col gap-3">
          {list.data?.evidence.map((e) => (
            <li key={e.id} className="rounded-lg border border-line p-3">
              <div className="flex items-start gap-2">
                {e.kind === "file" ? <FileText size={16} className="mt-0.5 shrink-0 text-muted" aria-hidden /> : <Link2 size={16} className="mt-0.5 shrink-0 text-muted" aria-hidden />}
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-medium">{e.fileName ?? e.referenceText}</p>
                  <p className="text-xs text-muted">
                    {e.uploadedByName} · {formatDateTime(e.uploadedAt, locale)}
                    {e.heldByOther && <> · {t("heldByOther")}: {e.contributor} ({e.consentRef})</>}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge tone="primary">{tc(e.evidenceClass)}</Badge>
                    {e.personalDataFlag && <Badge tone="danger">{t("aiPersonal")}</Badge>}
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  {e.kind === "file" && !isDemo() && (
                    <a href={fileUrl(`/evidence/${e.id}/file`)} className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-subtle" aria-label={`${tApp("download")} ${e.fileName}`}>
                      <Download size={15} />
                    </a>
                  )}
                  {canWrite && (
                    <button onClick={() => void remove(e.id)} className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger" aria-label={`${tApp("remove")} ${e.fileName ?? e.referenceText}`}>
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
              {e.kind === "file" && e.aiStatus !== "off" && (
                <div className="mt-3 rounded-lg bg-subtle p-3 text-sm">
                  <p className="flex items-center gap-2 text-xs font-medium text-muted">
                    <Bot size={14} aria-hidden /> {t("ai")} <StatusBadge status={e.aiStatus} />
                    {canWrite && aiEnabled && ["done", "failed"].includes(e.aiStatus) && (
                      <button onClick={() => void rerun(e.id)} className="ml-auto flex items-center gap-1 text-primary hover:underline">
                        <RefreshCw size={12} aria-hidden /> {t("aiRerun")}
                      </button>
                    )}
                  </p>
                  {e.aiStatus === "done" && e.aiResult && (
                    <div className="mt-2 flex flex-col gap-1 leading-6">
                      <p>{e.aiResult.summary}</p>
                      {e.aiResult.stepsSupported && e.aiResult.stepsSupported.some(Boolean) && (
                        <p className="text-muted">{t("aiSupports", { list: e.aiResult.stepsSupported.map((v, i) => (v ? `${i + 2}` : null)).filter(Boolean).join(", ") })}</p>
                      )}
                      {e.aiResult.suggestedClass && <p className="text-muted">{t("aiSuggests", { cls: tc(e.aiResult.suggestedClass) })}</p>}
                      {e.aiResult.personalData && <p className="text-[#8a3a28]">{t("aiPersonal")}</p>}
                      {e.aiResult.caveats && <p className="text-xs text-muted">{e.aiResult.caveats}</p>}
                      {e.aiResult.reusedFrom && <p className="text-xs text-muted">{t("aiReused")}</p>}
                      <p className="text-xs text-muted">{t("aiAdvisory")}</p>
                    </div>
                  )}
                  {e.aiStatus === "failed" && e.aiResult?.error && <p className="mt-2 text-xs text-muted">{e.aiResult.error}</p>}
                </div>
              )}
            </li>
          ))}
        </ul>
        {canWrite && !mode && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" icon={Upload} onClick={() => setMode("file")}>{t("addFile")}</Button>
            <Button variant="secondary" size="sm" icon={Link2} onClick={() => setMode("reference")}>{t("addReference")}</Button>
          </div>
        )}
        {canWrite && mode && (
          <form onSubmit={add} className="flex flex-col gap-3 rounded-lg border border-line bg-subtle p-3">
            {mode === "file" ? (
              <Field label={t("addFile")} htmlFor="evidence-file" hint={t("fileHint", { mb: maxMb })}>
                <input id="evidence-file" ref={fileInput} type="file" required accept=".pdf,.docx,.xlsx,.pptx,.csv,.txt,.png,.jpg,.jpeg" className="text-sm" />
              </Field>
            ) : (
              <Field label={t("referenceText")} htmlFor="evidence-ref" hint={t("referenceHint")}>
                <Textarea id="evidence-ref" required minLength={3} value={reference} onChange={(e) => setReference(e.target.value)} className="min-h-16 bg-white" />
              </Field>
            )}
            <Field label={t("evidenceClass")} htmlFor="evidence-class">
              <Select id="evidence-class" compact value={cls} onChange={(e) => setCls(e.target.value as EvidenceClass)}>
                {EVIDENCE_CLASSES.map((c) => (
                  <option key={c} value={c}>{tc(c)}</option>
                ))}
              </Select>
            </Field>
            <Checkbox checked={heldByOther} onChange={setHeldByOther}>{t("heldByOther")}</Checkbox>
            {heldByOther && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t("contributor")} htmlFor="contributor">
                  <Input id="contributor" compact required value={contributor} onChange={(e) => setContributor(e.target.value)} />
                </Field>
                <Field label={t("consentRef")} htmlFor="consent" hint={t("consentHint")}>
                  <Input id="consent" compact required value={consentRef} onChange={(e) => setConsentRef(e.target.value)} />
                </Field>
              </div>
            )}
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={busy}>{busy ? tApp("saving") : tApp("save")}</Button>
              <Button size="sm" variant="ghost" onClick={reset}>{tApp("cancel")}</Button>
            </div>
          </form>
        )}
      </div>
    </Section>
  );
}
