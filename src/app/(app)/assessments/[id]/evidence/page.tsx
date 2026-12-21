"use client";
import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Bot, FileText, FolderOpen, Link2, Search } from "lucide-react";
import { Badge, EmptyState, Field, Input, Section, Select } from "@/components/ui";
import { StatusBadge } from "@/components/common";
import { Consents } from "@/components/consents";
import { EvidenceDetail } from "@/components/evidence-detail";
import { criterionName, useAssessment } from "@/lib/assessment-context";
import { formatDate } from "@/lib/format";
import { EVIDENCE_CLASSES } from "@/lib/types";

/** Every evidence item of the assessment in one place: search, filter, open one to see, edit or read the AI's notes. */
export default function EvidencePage() {
  const t = useTranslations("evidenceLib");
  const te = useTranslations("evidence");
  const tc = useTranslations("classes");
  const locale = useLocale();
  const { assessment, library, evidence, can, reload } = useAssessment();
  const [query, setQuery] = useState("");
  const [cls, setCls] = useState("");
  const [status, setStatus] = useState<"active" | "all">("active");
  const [selected, setSelected] = useState<string | null>(null);
  const names = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of library.dimensions) for (const c of d.criteria) map.set(c.id, `${c.id} ${criterionName(c)}`);
    return map;
  }, [library]);
  const q = query.trim().toLowerCase();
  const items = evidence.filter(
    (e) =>
      (status === "all" || e.status === "active") &&
      (!cls || e.evidenceClass === cls) &&
      (!q || [e.originalName, e.referenceText, e.criterionId, names.get(e.criterionId), e.uploadedBy.name].some((v) => v?.toLowerCase().includes(q))),
  );
  const canWrite = can("evidence.upload") && assessment.status !== "closed";
  const current = selected && evidence.some((e) => e.id === selected) ? selected : (items[0]?.id ?? null);
  return (
    <div className="flex flex-col gap-5">
      <Section title={t("title")} description={t("intro")}>
        <div className="grid gap-3 sm:grid-cols-[1fr_220px_180px]">
          <Field label={t("search")} htmlFor="ev-search">
            <Input id="ev-search" icon={Search} compact value={query} onChange={(e) => setQuery(e.target.value)} />
          </Field>
          <Field label={te("class")} htmlFor="ev-class">
            <Select id="ev-class" compact value={cls} onChange={(e) => setCls(e.target.value)}>
              <option value="">{t("allClasses")}</option>
              {EVIDENCE_CLASSES.map((c) => <option key={c} value={c}>{tc(c)}</option>)}
            </Select>
          </Field>
          <Field label={t("show")} htmlFor="ev-status">
            <Select id="ev-status" compact value={status} onChange={(e) => setStatus(e.target.value as "active" | "all")}>
              <option value="active">{t("showActive")}</option>
              <option value="all">{t("showAll")}</option>
            </Select>
          </Field>
        </div>
      </Section>
      {items.length === 0 ? (
        <EmptyState icon={FolderOpen} title={t("empty")} body={t("emptyBody")} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Section title={t("count", { count: items.length })} bodyClassName="p-0">
            <ul className="flex flex-col divide-y divide-line/70">
              {items.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(e.id)}
                    aria-current={current === e.id ? "true" : undefined}
                    className={`flex w-full items-start gap-2 px-4 py-3 text-left text-sm hover:bg-subtle ${current === e.id ? "bg-primary-soft" : ""}`}
                  >
                    {e.kind === "file" ? <FileText size={16} className="mt-0.5 shrink-0 text-muted" aria-hidden /> : <Link2 size={16} className="mt-0.5 shrink-0 text-muted" aria-hidden />}
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-medium">{e.kind === "file" ? e.originalName : e.referenceText}</span>
                      <span className="block truncate text-xs text-muted">{names.get(e.criterionId) ?? e.criterionId}</span>
                      <span className="block text-xs text-muted">{tc(e.evidenceClass)} · {formatDate(e.uploadedAt, locale)}</span>
                      <span className="mt-1 flex flex-wrap gap-1">
                        {e.status !== "active" && <StatusBadge status={e.status} />}
                        {e.containsPersonalData && <Badge tone="amber">{te("personal")}</Badge>}
                        {e.ai && <Badge tone="violet" icon={Bot}>{te(`ai.${e.ai.status}`)}</Badge>}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Section>
          <div>{current && <EvidenceDetail key={current} id={current} canWrite={canWrite} onChange={reload} />}</div>
        </div>
      )}
      <Consents assessmentId={assessment.id} isLead={assessment.myRoles.includes("assessment_lead")} />
    </div>
  );
}
