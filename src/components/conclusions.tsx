"use client";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { BadgeCheck, PenLine, Stamp } from "lucide-react";
import { Badge, Button, Fact, Field, Section, Textarea } from "./ui";
import { ErrorBox, Notice } from "./common";
import { call } from "@/lib/api";
import { useAssessment } from "@/lib/assessment-context";
import { formatDate } from "@/lib/format";

/** Root-cause hypotheses per domain and the ecosystem conclusion: written by the lead, approved by the review authority. */
export function Conclusions() {
  const t = useTranslations("conclusions");
  const tApp = useTranslations("app");
  const locale = useLocale();
  const { assessment, library, can, reload } = useAssessment();
  const c = assessment.conclusions;
  const [editing, setEditing] = useState(false);
  const [ecosystem, setEcosystem] = useState(c?.ecosystem ?? "");
  const [domains, setDomains] = useState<Record<string, string>>(c?.domains ?? {});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  useEffect(() => {
    if (!editing) {
      setEcosystem(c?.ecosystem ?? "");
      setDomains(c?.domains ?? {});
    }
  }, [c, editing]);
  const canWrite = can("conclusions.write") && assessment.status !== "closed" && assessment.status !== "draft";
  const canApprove = can("conclusions.approve") && ["in_review", "validated"].includes(assessment.status) && Boolean(c?.ecosystem) && !c?.approvedAt;
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setEditing(false);
      await reload();
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  };
  const status = c?.approvedAt ? (
    <Badge tone="success" icon={BadgeCheck}>{t("approvedBy", { name: c.approvedBy?.name ?? "—", date: formatDate(c.approvedAt, locale) })}</Badge>
  ) : c ? (
    <Badge tone="amber">{t("awaiting")}</Badge>
  ) : null;
  return (
    <Section
      title={t("title")}
      description={t("intro")}
      action={
        <div className="flex flex-wrap items-center gap-2">
          {status}
          {canWrite && !editing && <Button size="sm" variant="secondary" icon={PenLine} onClick={() => setEditing(true)}>{c ? t("edit") : t("write")}</Button>}
          {canApprove && <Button size="sm" icon={Stamp} disabled={busy} onClick={() => void run(() => call("approveConclusions", { params: { id: assessment.id } }))}>{t("approve")}</Button>}
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <ErrorBox error={error} />
        {editing ? (
          <>
            {c?.approvedAt && <Notice tone="warn">{t("clearsApproval")}</Notice>}
            <Field label={t("ecosystem")} htmlFor="ecosystem" hint={t("ecosystemHint")}>
              <Textarea id="ecosystem" rows={5} value={ecosystem} onChange={(e) => setEcosystem(e.target.value)} />
            </Field>
            {[...library.domains].sort((a, b) => a.order - b.order).map((d) => (
              <Field key={d.code} label={t("hypothesis", { domain: `${d.code} ${d.name}` })} htmlFor={`h-${d.code}`}>
                <Textarea id={`h-${d.code}`} rows={2} value={domains[d.code] ?? ""} onChange={(e) => setDomains((v) => ({ ...v, [d.code]: e.target.value }))} />
              </Field>
            ))}
            <div className="flex gap-2">
              <Button disabled={busy} onClick={() => void run(() => call("saveConclusions", { params: { id: assessment.id }, body: { ecosystem: ecosystem.trim() || null, domains } }))}>{tApp("save")}</Button>
              <Button variant="ghost" onClick={() => setEditing(false)}>{tApp("cancel")}</Button>
            </div>
          </>
        ) : c ? (
          <>
            <div>
              <p className="text-sm font-medium text-ink">{t("ecosystem")}</p>
              <p className="whitespace-pre-line text-sm leading-6 text-ink">{c.ecosystem ?? "—"}</p>
            </div>
            {Object.keys(c.domains).length > 0 && (
              <div className="flex flex-col gap-2">
                {[...library.domains].sort((a, b) => a.order - b.order).filter((d) => c.domains[d.code]).map((d) => (
                  <Fact key={d.code} label={t("hypothesis", { domain: d.name })} value={<span className="whitespace-pre-line font-normal">{c.domains[d.code]}</span>} />
                ))}
              </div>
            )}
            {c.updatedBy && <p className="text-xs text-muted">{t("writtenBy", { name: c.updatedBy.name, date: formatDate(c.updatedAt, locale) })}</p>}
          </>
        ) : (
          <p className="text-sm text-muted">{t("none")}</p>
        )}
      </div>
    </Section>
  );
}
