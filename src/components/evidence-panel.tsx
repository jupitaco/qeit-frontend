"use client";
import { useRef, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bot, Download, FileText, Link2, Upload, XCircle } from "lucide-react";
import { Badge, Button, Checkbox, Field, Input, Section, Select, Textarea } from "./ui";
import { ErrorBox, StatusBadge } from "./common";
import { call, fileUrl } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { useCall } from "@/lib/use-api";
import { EVIDENCE_CLASSES, type EvidenceClass, type EvidenceMeta } from "@/lib/types";

/**
 * Evidence for one criterion: files and references (a sensitive source is recorded as a reference only), each with
 * its class and personal-data flag, and the AI's advisory reading status. Withdrawn evidence stops counting.
 */
export function EvidencePanel({ assessmentId, criterionId, evidence, canWrite, onChange }: { assessmentId: string; criterionId: string; evidence: EvidenceMeta[]; canWrite: boolean; onChange: () => Promise<void> }) {
  const t = useTranslations("evidence");
  const tc = useTranslations("classes");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const items = evidence.filter((e) => e.criterionId === criterionId);
  const [mode, setMode] = useState<null | "file" | "reference">(null);
  const [cls, setCls] = useState<EvidenceClass>("documented");
  const [personal, setPersonal] = useState(false);
  const [reference, setReference] = useState("");
  const [contributor, setContributor] = useState("");
  const [consent, setConsent] = useState("");
  const institutions = useCall("listInstitutions", mode ? {} : null);
  const consents = useCall("listConsents", mode ? { query: { assessmentId } } : null);
  const activeConsents = (consents.data?.items ?? []).filter((c) => c.active && (!contributor || c.ownerInstitution.id === contributor));
  const [withdrawing, setWithdrawing] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const reset = () => {
    setMode(null);
    setPersonal(false);
    setReference("");
    setContributor("");
    setConsent("");
    if (fileInput.current) fileInput.current.value = "";
  };
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await onChange();
      return true;
    } catch (e) {
      setError(e as Error);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const add = async (event: FormEvent) => {
    event.preventDefault();
    const ok = await run(async () => {
      if (mode === "reference") {
        await call("addEvidence", { params: { id: assessmentId }, body: { kind: "reference", criterionId, evidenceClass: cls, referenceText: reference, containsPersonalData: personal, contributorInstitutionId: contributor || null, consentId: consent || null } });
      } else {
        const file = fileInput.current?.files?.[0];
        if (!file) throw new Error(t("chooseFile"));
        const form = new FormData();
        form.append("criterionId", criterionId);
        form.append("evidenceClass", cls);
        form.append("containsPersonalData", String(personal));
        if (contributor) form.append("contributorInstitutionId", contributor);
        if (consent) form.append("consentId", consent);
        form.append("file", file);
        await call("addEvidence", { params: { id: assessmentId }, form });
      }
    });
    if (ok) reset();
  };
  return (
    <Section title={t("title")} description={t("intro")}>
      <div className="flex flex-col gap-3">
        <ErrorBox error={error} />
        {items.length === 0 && <p className="text-sm text-muted">{t("none")}</p>}
        <ul className="flex flex-col gap-2">
          {items.map((e) => (
            <li key={e.id} className={`rounded-lg border border-line p-3 text-sm ${e.status !== "active" ? "opacity-60" : ""}`}>
              <div className="flex items-start gap-2">
                {e.kind === "file" ? <FileText size={16} className="mt-0.5 shrink-0 text-muted" aria-hidden /> : <Link2 size={16} className="mt-0.5 shrink-0 text-muted" aria-hidden />}
                <div className="min-w-0 flex-1">
                  <p className="break-words font-medium">{e.kind === "file" ? e.originalName : e.referenceText}</p>
                  <p className="text-xs text-muted">
                    {tc(e.evidenceClass)} · {e.uploadedBy.name}{e.contributor && ` · ${t("contributedBy", { name: e.contributor.name })}`} · {formatDateTime(e.uploadedAt, locale)}
                    {e.provenance === "measured" && ` · ${t("measured")}`}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {e.status !== "active" && <StatusBadge status={e.status} />}
                    {e.containsPersonalData && <Badge tone="amber">{t("personal")}</Badge>}
                    {e.ai && <Badge tone="violet" icon={Bot}>{t(`ai.${e.ai.status}`)}</Badge>}
                  </div>
                  {e.withdrawnReason && <p className="mt-1 text-xs text-muted">{t("withdrawnBecause", { reason: e.withdrawnReason })}</p>}
                  {e.containsPersonalData && <p className="mt-1 text-xs text-muted">{e.retentionRule}</p>}
                </div>
                <div className="flex shrink-0 gap-1">
                  {e.kind === "file" && e.status === "active" && (
                    <a href={fileUrl("downloadEvidence", { params: { id: e.id } })} className="inline-flex h-[30px] items-center gap-1 rounded-lg border border-line-strong px-2 text-xs hover:bg-subtle">
                      <Download size={14} aria-hidden /> {tApp("download")}
                    </a>
                  )}
                  {canWrite && e.status === "active" && (
                    <Button size="sm" variant="ghost" icon={XCircle} onClick={() => setWithdrawing(e.id)}>{t("withdraw")}</Button>
                  )}
                </div>
              </div>
              {withdrawing === e.id && (
                <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
                  <Field label={t("withdrawReason")} htmlFor={`reason-${e.id}`} className="flex-1">
                    <Input id={`reason-${e.id}`} compact value={reason} onChange={(ev) => setReason(ev.target.value)} />
                  </Field>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busy || reason.trim().length < 3}
                    onClick={() =>
                      void run(() => call("withdrawEvidence", { params: { id: e.id }, body: { reason } })).then((ok) => {
                        if (ok) {
                          setWithdrawing(null);
                          setReason("");
                        }
                      })
                    }
                  >
                    {t("withdraw")}
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
        {canWrite &&
          (mode === null ? (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" icon={Upload} onClick={() => setMode("file")}>{t("addFile")}</Button>
              <Button size="sm" variant="secondary" icon={Link2} onClick={() => setMode("reference")}>{t("addReference")}</Button>
            </div>
          ) : (
            <form onSubmit={add} className="flex flex-col gap-3 rounded-lg border border-line bg-subtle p-3">
              {mode === "file" ? (
                <Field label={t("file")} htmlFor="evidence-file">
                  <input id="evidence-file" ref={fileInput} type="file" className="text-sm" accept=".pdf,.docx,.xlsx,.csv,.txt,.png,.jpg,.jpeg" />
                </Field>
              ) : (
                <Field label={t("reference")} htmlFor="evidence-ref" hint={t("referenceHint")}>
                  <Textarea id="evidence-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
                </Field>
              )}
              <Field label={t("class")} htmlFor="evidence-class" hint={t(`classHint.${cls}`)}>
                <Select id="evidence-class" compact value={cls} onChange={(e) => setCls(e.target.value as EvidenceClass)}>
                  {EVIDENCE_CLASSES.map((c) => (
                    <option key={c} value={c}>{tc(c)}</option>
                  ))}
                </Select>
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t("contributor")} htmlFor="evidence-contributor" hint={t("contributorHint")}>
                  <Select id="evidence-contributor" compact value={contributor} onChange={(e) => { setContributor(e.target.value); setConsent(""); }}>
                    <option value="">{t("contributorNone")}</option>
                    {(institutions.data?.items ?? []).filter((i) => i.active).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </Select>
                </Field>
                <Field label={t("consent")} htmlFor="evidence-consent" hint={activeConsents.length === 0 ? t("consentNone") : t("consentHint")}>
                  <Select id="evidence-consent" compact value={consent} disabled={activeConsents.length === 0} onChange={(e) => setConsent(e.target.value)}>
                    <option value="">—</option>
                    {activeConsents.map((c) => <option key={c.id} value={c.id}>{c.ownerInstitution.name}{c.reference ? ` · ${c.reference}` : ""}</option>)}
                  </Select>
                </Field>
              </div>
              <Checkbox checked={personal} onChange={setPersonal}>{t("personalCheck")}</Checkbox>
              <div className="flex gap-2">
                <Button type="submit" size="sm" disabled={busy || (mode === "reference" && reference.trim().length < 3)}>{t("add")}</Button>
                <Button size="sm" variant="ghost" onClick={reset}>{tApp("cancel")}</Button>
              </div>
            </form>
          ))}
      </div>
    </Section>
  );
}
