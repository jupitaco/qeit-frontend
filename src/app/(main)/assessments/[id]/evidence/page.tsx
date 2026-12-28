"use client";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { FolderOpen, Search, ShieldCheck, Upload } from "lucide-react";
import { Badge, Button, ButtonLink, EmptyState, Field, Modal, PageHeader, Pagination, Select, Input } from "@/components/ui";
import { StatusBadge } from "@/components/common";
import { EvidenceDetail } from "@/components/evidence-detail";
import { EvidencePanel } from "@/components/evidence-panel";
import { criteriaOf, criterionName, useAssessment } from "@/lib/assessment-context";
import { EVIDENCE_CLASSES, type EvidenceMeta } from "@/lib/types";

const PAGE = 10;
const CLASS_TONE: Record<string, "neutral" | "primary" | "success" | "amber" | "danger" | "violet"> = {
  independently_verified: "success",
  operationally_evidenced: "primary",
  documented: "neutral",
  self_declared: "amber",
  not_assessable: "neutral",
};
const AI_TONE: Record<string, "neutral" | "primary" | "success" | "amber" | "danger" | "violet"> = {
  queued: "neutral",
  running: "neutral",
  done: "primary",
  accepted: "success",
  dismissed: "neutral",
  failed: "danger",
};

/** Evidence (Figma "Evidence library"): every item of the assessment, one open beside the list with its AI first reading. */
export default function EvidencePage() {
  const t = useTranslations("evidenceLib");
  const te = useTranslations("evidence");
  const tc = useTranslations("classes");
  const tp = useTranslations("pager");
  const { assessment, library, evidence, can, reload } = useAssessment();
  const [query, setQuery] = useState("");
  const [cls, setCls] = useState("");
  const [status, setStatus] = useState<"active" | "all">("active");
  const [selected, setSelected] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [uploading, setUploading] = useState(false);
  useEffect(() => setPage(1), [query, cls, status]);
  const all = useMemo(() => criteriaOf(library), [library]);
  const names = useMemo(() => new Map(all.map(({ criterion }) => [criterion.id, `${criterion.id} ${criterionName(criterion)}`])), [all]);
  const q = query.trim().toLowerCase();
  const items = evidence.filter(
    (e) =>
      (status === "all" || e.status === "active") &&
      (!cls || e.evidenceClass === cls) &&
      (!q || [e.originalName, e.referenceText, e.criterionId, names.get(e.criterionId), e.uploadedBy.name].some((v) => v?.toLowerCase().includes(q))),
  );
  const pageRows = items.slice((page - 1) * PAGE, page * PAGE);
  const canWrite = can("evidence.upload") && assessment.status !== "closed";
  const current = selected && evidence.some((e) => e.id === selected) ? selected : (pageRows[0]?.id ?? null);
  const activeCount = evidence.filter((e) => e.status === "active").length;
  const label = (e: EvidenceMeta) => (e.kind === "file" ? (e.originalName ?? "—") : (e.referenceText ?? "—"));
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title={t("title")}
        description={t("introCount", { count: activeCount })}
        actions={
          <>
            <ButtonLink href={`/assessments/${assessment.id}/consents`} variant="secondary" icon={ShieldCheck}>
              {t("consents")}
            </ButtonLink>
            {canWrite && (
              <Button icon={Upload} onClick={() => setUploading(true)}>
                {t("upload")}
              </Button>
            )}
          </>
        }
      />
      {evidence.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          heading="h2"
          title={t("empty")}
          body={t("emptyBody")}
          action={
            canWrite ? (
              <Button icon={Upload} onClick={() => setUploading(true)}>
                {t("upload")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
          <section className="min-w-0 overflow-hidden rounded-[var(--radius-control)] border border-line bg-white">
            <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
              <Input compact icon={Search} aria-label={t("search")} placeholder={t("searchPlaceholder")} value={query} onChange={(e) => setQuery(e.target.value)} className="sm:w-[240px]" />
              <Select compact aria-label={te("class")} value={cls} onChange={(e) => setCls(e.target.value)} className="sm:w-[180px]">
                <option value="">{t("allClasses")}</option>
                {EVIDENCE_CLASSES.map((c) => (
                  <option key={c} value={c}>{tc(c)}</option>
                ))}
              </Select>
              <Select compact aria-label={t("show")} value={status} onChange={(e) => setStatus(e.target.value as "active" | "all")} className="sm:w-[150px]">
                <option value="active">{t("showActive")}</option>
                <option value="all">{t("showAll")}</option>
              </Select>
            </div>
            {items.length === 0 ? (
              <p className="border-t border-line px-4 py-6 text-sm text-muted">{t("noMatch")}</p>
            ) : (
              <>
                <div className="overflow-x-auto" tabIndex={0}>
                  <table className="qt stack-mobile min-w-[640px]">
                    <thead>
                      <tr>
                        <th>{t("fileOrReference")}</th>
                        <th>{t("criterion")}</th>
                        <th>{te("class")}</th>
                        <th>{t("source")}</th>
                        <th>{t("aiReading")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((e) => (
                        <tr key={e.id} className={current === e.id ? "bg-[#f3f5fb]" : "hover:bg-[#fafbfc]"}>
                          <td data-label={t("fileOrReference")} className="max-w-[260px]">
                            <button type="button" onClick={() => setSelected(e.id)} aria-current={current === e.id ? "true" : undefined} className="block w-full truncate text-left text-ink hover:text-primary">
                              {label(e)}
                            </button>
                          </td>
                          <td data-label={t("criterion")} className="whitespace-nowrap font-mono text-xs font-medium">{e.criterionId}</td>
                          <td data-label={te("class")}>
                            {e.status !== "active" ? <StatusBadge status={e.status} /> : <Badge tone={CLASS_TONE[e.evidenceClass] ?? "neutral"}>{tc(e.evidenceClass)}</Badge>}
                          </td>
                          <td data-label={t("source")}>{t(`source_${e.provenance}`)}</td>
                          <td data-label={t("aiReading")}>
                            {e.containsPersonalData ? (
                              <Badge tone="danger">{te("personal")}</Badge>
                            ) : e.ai ? (
                              <Badge tone={AI_TONE[e.ai.status] ?? "neutral"}>{te(`ai.${e.ai.status}`)}</Badge>
                            ) : (
                              <Badge>{t("notRead")}</Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  page={page}
                  pageSize={PAGE}
                  total={items.length}
                  onPage={setPage}
                  labels={{ previous: tp("previous"), next: tp("next"), range: (from, to, total) => tp("range", { from, to, total }), page: (n) => tp("page", { n }) }}
                />
              </>
            )}
          </section>
          <div className="min-w-0">{current && <EvidenceDetail key={current} id={current} canWrite={canWrite} onChange={reload} />}</div>
        </div>
      )}
      <UploadDrawer open={uploading} onClose={() => setUploading(false)} />
    </div>
  );
}

/** Upload evidence (Figma "Upload evidence · drawer"): choose the criterion, then add a file or a reference to it. */
function UploadDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations("evidenceLib");
  const { assessment, library, evidence, reload } = useAssessment();
  const all = useMemo(() => criteriaOf(library), [library]);
  const [criterionId, setCriterionId] = useState("");
  const chosen = criterionId || all[0]?.criterion.id || "";
  return (
    <Modal open={open} onClose={onClose} drawer title={t("upload")} description={t("uploadIntro")}>
      <div className="flex flex-col gap-4">
        <Field label={t("criterion")} htmlFor="upload-criterion">
          <Select id="upload-criterion" value={chosen} onChange={(e) => setCriterionId(e.target.value)}>
            {all.map(({ criterion }) => (
              <option key={criterion.id} value={criterion.id}>
                {criterion.id} · {criterionName(criterion)}
              </option>
            ))}
          </Select>
        </Field>
        {chosen && <EvidencePanel key={chosen} assessmentId={assessment.id} criterionId={chosen} evidence={evidence.filter((e) => e.criterionId === chosen)} canWrite onChange={reload} />}
      </div>
    </Modal>
  );
}
